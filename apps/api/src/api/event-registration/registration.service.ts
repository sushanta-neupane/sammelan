import crypto from "node:crypto";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { StatusCodes } from "http-status-codes";
import { ServiceResponse } from "@/common/models/serviceResponse";
import {
	db,
	eventPayments,
	eventRegistrationAnswers,
	eventRegistrations,
	eventSubEvents,
	eventTickets,
	registrationSubEvents,
	subEventPasses,
} from "@/db";
import { findUserById } from "../auth/auth.model";
import * as paymentModel from "../payment/payment.model";
import { buildEsewaFormPayload } from "../payment/payment.utils";
import {
	generateQrImage,
	generateQrToken,
	generateTicketCode,
	sendMeetingLinkEmail,
	sendTicketEmail,
} from "../ticket/ticket.utils";
import * as questionModel from "./question.model";
import type { InsertAnswer } from "./registration.model";
import * as registrationModel from "./registration.model";
import type { CreateRegistrationType } from "./registration.schema";

type RegistrationAnswerInput = NonNullable<
	CreateRegistrationType["answers"]
>[number];

type PaymentOption = NonNullable<CreateRegistrationType["paymentOption"]>;

type RegistrationPricing = {
	eventAmount: number;
	subEventAmount: number;
	totalAmount: number;
	includedSubEvents: Array<typeof eventSubEvents.$inferSelect>;
	selectedPaidSubEvents: Array<typeof eventSubEvents.$inferSelect>;
};

type FinalizableEvent = NonNullable<
	Awaited<ReturnType<typeof registrationModel.findEventById>>
>;

const getRegistrationWindowError = (event: FinalizableEvent) => {
	const now = new Date();
	const startsAt = event.registrationStartsAt;
	const endsAt = event.registrationEndsAt;

	if (startsAt && now < startsAt) {
		return "Registration is not open yet.";
	}

	if (endsAt && now > endsAt) {
		return "Registration is no longer available for this event.";
	}

	return null;
};

export const isOnlineEvent = (event: {
	meta?: FinalizableEvent["meta"];
}): boolean => event.meta?.eventType === "online";

const buildEsewaTransactionUuid = (registrationId: string) => {
	const compactRegistrationId = registrationId.replace(/-/g, "").slice(0, 12);
	const timestampPart = Date.now().toString().slice(-8);
	const randomPart = crypto.randomBytes(3).toString("hex");

	return `EV${compactRegistrationId}${timestampPart}${randomPart}`;
};

const _getIncludedSubEvents = async (
	tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
	eventId: string,
) => {
	return tx
		.select({
			subEvent: eventSubEvents,
			assignedCount:
				sql<number>`coalesce(sum(${registrationSubEvents.quantity}), 0)`.mapWith(
					Number,
				),
		})
		.from(eventSubEvents)
		.leftJoin(
			registrationSubEvents,
			eq(eventSubEvents.id, registrationSubEvents.subEventId),
		)
		.where(
			and(
				eq(eventSubEvents.eventId, eventId),
				eq(eventSubEvents.isActive, true),
				eq(eventSubEvents.price, 0),
				ne(registrationSubEvents.status, "cancelled"),
			),
		)
		.groupBy(eventSubEvents.id);
};

const generateUniqueSubEventCode = async (
	tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
) => {
	for (let attempt = 0; attempt < 10; attempt += 1) {
		const code = generateTicketCode("ADD");
		const [existingPass] = await tx
			.select({ id: subEventPasses.id })
			.from(subEventPasses)
			.where(eq(subEventPasses.code, code))
			.limit(1);

		if (!existingPass) {
			return code;
		}
	}

	throw new Error("Failed to generate a unique sub-event pass code");
};

const validateAnswers = async (
	eventId: string,
	answers?: CreateRegistrationType["answers"],
) => {
	const questions = await questionModel.findQuestionsByEvent(eventId);
	const answersByQuestionId = new Map(
		(answers ?? []).map((answer) => [answer.questionId, answer]),
	);

	const hasAnswerValue = (
		answer: RegistrationAnswerInput | undefined,
	): boolean => {
		if (!answer) return false;

		const hasTextAnswer =
			typeof answer.answerText === "string" &&
			answer.answerText.trim().length > 0;

		const answerJson = answer.answerJson;
		const hasJsonAnswer = Array.isArray(answerJson)
			? answerJson.length > 0
			: answerJson !== null && answerJson !== undefined;

		return hasTextAnswer || hasJsonAnswer;
	};

	const missingRequiredQuestions = questions.filter(
		(question) =>
			question.isRequired &&
			!hasAnswerValue(answersByQuestionId.get(question.id)),
	);

	return {
		questions,
		missingRequiredQuestions,
	};
};

const insertAnswers = async (
	tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
	registrationId: string,
	questions: Awaited<ReturnType<typeof questionModel.findQuestionsByEvent>>,
	answers?: CreateRegistrationType["answers"],
) => {
	if (!answers || answers.length === 0) {
		return;
	}

	const validQuestionIds = new Set(questions.map((q) => q.id));

	const answersToInsert = answers
		.filter((answer) => validQuestionIds.has(answer.questionId))
		.map((answer) => ({
			registrationId,
			questionId: answer.questionId,
			answerText: answer.answerText ?? null,
			answerJson: answer.answerJson as InsertAnswer["answerJson"],
			createdAt: new Date(),
		}));

	if (answersToInsert.length > 0) {
		await tx.insert(eventRegistrationAnswers).values(answersToInsert);
	}
};

const buildRegistrationPricing = async (
	tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
	event: NonNullable<
		Awaited<ReturnType<typeof registrationModel.findEventById>>
	>,
	selectedSubEventIds?: string[],
): Promise<RegistrationPricing> => {
	const activeSubEvents = await tx
		.select()
		.from(eventSubEvents)
		.where(
			and(
				eq(eventSubEvents.eventId, event.id),
				eq(eventSubEvents.isActive, true),
			),
		);

	const selectedSet = new Set(selectedSubEventIds ?? []);
	const selectedPaidSubEvents = activeSubEvents.filter(
		(subEvent) => selectedSet.has(subEvent.id) && (subEvent.price ?? 0) > 0,
	);

	const validPaidSelections = new Set(
		selectedPaidSubEvents.map((item) => item.id),
	);
	const invalidSelections = [...selectedSet].filter(
		(id) => !validPaidSelections.has(id),
	);

	if (invalidSelections.length > 0) {
		throw new Error("Some selected paid sub-events are invalid or unavailable");
	}

	const includedSubEvents = activeSubEvents.filter(
		(subEvent) => (subEvent.price ?? 0) === 0,
	);

	const eventAmount = event.isPaid ? event.price : 0;
	const subEventAmount = selectedPaidSubEvents.reduce(
		(sum, subEvent) => sum + (subEvent.price ?? 0),
		0,
	);

	return {
		eventAmount,
		subEventAmount,
		totalAmount: eventAmount + subEventAmount,
		includedSubEvents,
		selectedPaidSubEvents,
	};
};

const reserveSubEventSelections = async (
	tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
	registrationId: string,
	subEvents: Array<typeof eventSubEvents.$inferSelect>,
) => {
	if (subEvents.length === 0) {
		return;
	}

	await tx.insert(registrationSubEvents).values(
		subEvents.map((subEvent) => ({
			registrationId,
			subEventId: subEvent.id,
			quantity: 1,
			status: "selected" as const,
			assignedAt: new Date(),
		})),
	);
};

export const finalizeRegistrationResourcesTx = async (
	tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
	params: {
		registrationId: string;
		eventId: string;
		userId: number;
		isOnline?: boolean;
	},
) => {
	const [existingRegistration] = await tx
		.select()
		.from(eventRegistrations)
		.where(eq(eventRegistrations.id, params.registrationId))
		.limit(1);

	if (!existingRegistration) {
		throw new Error("Registration not found");
	}

	// Online events don't get QR tickets, sub-event passes, or check-in. They
	// only get a confirmed registration; the meeting link is delivered by email
	// from finalizeRegistrationAndNotify.
	if (params.isOnline) {
		const wasAlreadyConfirmed = existingRegistration.status === "confirmed";

		const [updatedRegistration] = await tx
			.update(eventRegistrations)
			.set({
				status: "confirmed",
				updatedAt: new Date(),
			})
			.where(eq(eventRegistrations.id, params.registrationId))
			.returning();

		return {
			registration: updatedRegistration,
			qrToken: null as string | null,
			ticketWasCreated: false,
			meetingLinkShouldSend: !wasAlreadyConfirmed,
			isOnline: true as const,
		};
	}

	const [existingTicket] = await tx
		.select()
		.from(eventTickets)
		.where(eq(eventTickets.registrationId, params.registrationId))
		.limit(1);

	const qrToken =
		existingTicket?.qrToken ??
		generateQrToken({
			registrationId: params.registrationId,
			eventId: params.eventId,
			userId: params.userId,
		});

	if (!existingTicket) {
		await tx.insert(eventTickets).values({
			registrationId: params.registrationId,
			eventId: params.eventId,
			ticketCode: generateTicketCode(),
			qrToken,
			status: "active",
			checkInStatus: "not_checked_in",
		});
	}

	const selectedSubEventRows = await tx
		.select({
			item: registrationSubEvents,
			pass: subEventPasses,
		})
		.from(registrationSubEvents)
		.leftJoin(
			subEventPasses,
			eq(registrationSubEvents.id, subEventPasses.registrationSubEventId),
		)
		.where(
			and(
				eq(registrationSubEvents.registrationId, params.registrationId),
				ne(registrationSubEvents.status, "cancelled"),
			),
		);

	for (const row of selectedSubEventRows) {
		if (!row.pass) {
			const passId = crypto.randomUUID();
			const passCode = await generateUniqueSubEventCode(tx);
			const passQrToken = generateQrToken({
				type: "sub_event_pass",
				passId,
				registrationId: params.registrationId,
				eventId: params.eventId,
				subEventId: row.item.subEventId,
			});

			await tx.insert(subEventPasses).values({
				id: passId,
				registrationSubEventId: row.item.id,
				registrationId: params.registrationId,
				eventId: params.eventId,
				subEventId: row.item.subEventId,
				code: passCode,
				qrToken: passQrToken,
				status: "active",
			});
		}

		if (row.item.status !== "confirmed") {
			await tx
				.update(registrationSubEvents)
				.set({
					status: "confirmed",
					updatedAt: new Date(),
				})
				.where(eq(registrationSubEvents.id, row.item.id));
		}
	}

	const [updatedRegistration] = await tx
		.update(eventRegistrations)
		.set({
			status: "confirmed",
			qrCode: qrToken,
			updatedAt: new Date(),
		})
		.where(eq(eventRegistrations.id, params.registrationId))
		.returning();

	return {
		registration: updatedRegistration,
		qrToken,
		ticketWasCreated: !existingTicket,
		meetingLinkShouldSend: false,
		isOnline: false as const,
	};
};

export const finalizeRegistrationAndNotify = async (params: {
	registrationId: string;
	eventId: string;
	userId: number;
	event: FinalizableEvent;
}) => {
	const online = isOnlineEvent(params.event);

	const result = await db.transaction(async (tx) =>
		finalizeRegistrationResourcesTx(tx, {
			registrationId: params.registrationId,
			eventId: params.eventId,
			userId: params.userId,
			isOnline: online,
		}),
	);

	// Email delivery is best-effort: a mail failure must not roll back the
	// registration or hide the meeting link / QR (both are shown elsewhere).
	if (online) {
		if (result.meetingLinkShouldSend) {
			try {
				const user = await findUserById(params.userId);
				const meta = params.event.meta ?? {};
				const meetingUrl = meta.meetingUrl;

				if (user?.email && meetingUrl) {
					await sendMeetingLinkEmail({
						to: user.email,
						eventTitle: params.event.title,
						startAt: params.event.startAt,
						endAt: params.event.endAt ?? null,
						meetingUrl,
						platform: meta.platform ?? null,
						meetingPasscode: meta.meetingPasscode ?? null,
						meetingNotes: meta.meetingNotes ?? null,
					});
				} else if (!meetingUrl) {
					console.warn(
						"[registration] online event has no meetingUrl; skipping link email",
						{
							registrationId: params.registrationId,
							eventId: params.eventId,
						},
					);
				}
			} catch (error) {
				console.error("[registration] failed to send meeting link email", {
					registrationId: params.registrationId,
					eventId: params.eventId,
					error: error instanceof Error ? error.message : error,
				});
			}
		}

		return result.registration;
	}

	if (result.ticketWasCreated && result.qrToken) {
		try {
			const user = await findUserById(params.userId);

			if (user?.email) {
				const qrImage = await generateQrImage(result.qrToken);
				await sendTicketEmail(user.email, params.event.title, qrImage);
			}
		} catch (error) {
			console.error("[registration] failed to send ticket email", {
				registrationId: params.registrationId,
				eventId: params.eventId,
				error: error instanceof Error ? error.message : error,
			});
		}
	}

	return result.registration;
};

export const registerForEventService = async (
	userId: number,
	eventId: string,
	answers?: CreateRegistrationType["answers"],
	selectedSubEventIds?: string[],
	paymentOption?: PaymentOption,
) => {
	try {
		console.log("[registration] start registerForEventService", {
			userId,
			eventId,
			answerCount: answers?.length ?? 0,
			selectedSubEventIds: selectedSubEventIds ?? [],
			paymentOption: paymentOption ?? null,
		});

		const event = await registrationModel.findEventById(eventId);

		console.log("[registration] event lookup result", {
			eventId,
			found: Boolean(event),
			title: event?.title ?? null,
			isPaid: event?.isPaid ?? null,
			price: event?.price ?? null,
			maxAttendees: event?.maxAttendees ?? null,
		});

		if (!event) {
			console.log("[registration] stopping because event was not found", {
				eventId,
			});

			return ServiceResponse().failure(
				"Event not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const eventIsOnline = isOnlineEvent(event);
		const registrationWindowError = getRegistrationWindowError(event);

		if (registrationWindowError) {
			console.log(
				"[registration] stopping because registration window is closed",
				{
					eventId,
					registrationStartsAt: event.registrationStartsAt,
					registrationEndsAt: event.registrationEndsAt,
					message: registrationWindowError,
				},
			);

			return ServiceResponse().failure(
				registrationWindowError,
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		if (eventIsOnline && paymentOption === "pay_at_event") {
			console.log("[registration] rejecting pay_at_event for online event", {
				eventId,
				paymentOption,
			});

			return ServiceResponse().failure(
				"Pay-at-event is not available for online events.",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		// Online events have no sub-events at all; silently drop any selections so
		// a stale client cannot smuggle in offline-only add-ons.
		const effectiveSubEventIds = eventIsOnline ? [] : selectedSubEventIds;

		if (eventIsOnline && event.isPaid && !event.meta?.meetingUrl) {
			console.warn(
				"[registration] paid online event is missing a meeting URL",
				{ eventId },
			);
		}

		const existing = await registrationModel.findRegistrationByUserAndEvent(
			userId,
			eventId,
		);

		console.log("[registration] existing registration lookup", {
			userId,
			eventId,
			found: Boolean(existing),
			registrationId: existing?.id ?? null,
			registrationStatus: existing?.status ?? null,
		});

		if (existing) {
			const latestPayment = await paymentModel.findLatestPaymentByRegistration(
				existing.id,
			);
			const canContinuePendingPayment =
				Boolean(latestPayment) &&
				(existing.status === "pending" ||
					(existing.status === "confirmed" &&
						latestPayment?.method === "pay_at_event" &&
						latestPayment.status === "pending"));

			console.log("[registration] latest payment for existing registration", {
				registrationId: existing.id,
				found: Boolean(latestPayment),
				paymentId: latestPayment?.id ?? null,
				method: latestPayment?.method ?? null,
				status: latestPayment?.status ?? null,
				amount: latestPayment?.amount ?? null,
				transactionUuid: latestPayment?.transactionUuid ?? null,
			});

			if (canContinuePendingPayment && latestPayment) {
				if (paymentOption === "pay_at_event") {
					const registration =
						latestPayment.method === "pay_at_event"
							? await finalizeRegistrationAndNotify({
									registrationId: existing.id,
									eventId,
									userId,
									event,
								})
							: existing;

					console.log(
						"[registration] returning existing pay_at_event pending payment",
						{
							registrationId: existing.id,
							paymentId: latestPayment.id,
						},
					);

					return ServiceResponse().success(
						"Registration is already pending payment at the event.",
						{
							registration,
							payment: latestPayment,
							nextAction: "pending_payment",
						},
						StatusCodes.OK,
					);
				}

				if (paymentOption === "esewa") {
					console.log(
						"[registration] creating fresh eSewa payment for existing registration",
						{
							registrationId: existing.id,
							previousPaymentId: latestPayment.id,
							previousPaymentStatus: latestPayment.status,
							previousTransactionUuid: latestPayment.transactionUuid,
						},
					);

					const payment = await db.transaction(async (tx) => {
						if (latestPayment.status !== "completed") {
							console.log(
								"[registration] cancelling previous payment before retry",
								{
									previousPaymentId: latestPayment.id,
									previousPaymentStatus: latestPayment.status,
								},
							);

							await tx
								.update(eventPayments)
								.set({
									status: "cancelled",
									updatedAt: new Date(),
								})
								.where(eq(eventPayments.id, latestPayment.id));
						}

						const [nextPayment] = await tx
							.insert(eventPayments)
							.values({
								eventId,
								registrationId: existing.id,
								userId,
								method: "esewa",
								status: "initiated",
								amount: latestPayment.amount,
								transactionUuid: buildEsewaTransactionUuid(existing.id),
								meta: latestPayment.meta ?? null,
							})
							.returning();

						console.log("[registration] created retry eSewa payment", {
							paymentId: nextPayment.id,
							registrationId: nextPayment.registrationId,
							amount: nextPayment.amount,
							status: nextPayment.status,
							transactionUuid: nextPayment.transactionUuid,
						});

						return nextPayment;
					});

					console.log("[registration] returning eSewa retry response", {
						registrationId: existing.id,
						paymentId: payment.id,
						transactionUuid: payment.transactionUuid,
						amount: payment.amount,
					});

					return ServiceResponse().success(
						"Redirect to eSewa to complete payment.",
						{
							registration: existing,
							payment,
							paymentForm: buildEsewaFormPayload({
								paymentId: payment.id,
								transactionUuid: payment.transactionUuid,
								totalAmount: payment.amount,
							}),
							nextAction: "redirect_esewa",
						},
						StatusCodes.OK,
					);
				}
			}

			console.log(
				"[registration] stopping because user is already registered",
				{
					registrationId: existing.id,
					registrationStatus: existing.status,
					paymentOption: paymentOption ?? null,
				},
			);

			return ServiceResponse().failure(
				"Already registered",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		const { questions, missingRequiredQuestions } = await validateAnswers(
			eventId,
			answers,
		);

		console.log("[registration] answer validation result", {
			eventId,
			questionCount: questions.length,
			missingRequiredQuestionIds: missingRequiredQuestions.map(
				(question) => question.id,
			),
		});

		if (missingRequiredQuestions.length > 0) {
			console.log(
				"[registration] stopping because required answers are missing",
				{
					eventId,
					missingRequiredQuestionIds: missingRequiredQuestions.map(
						(question) => question.id,
					),
				},
			);

			return ServiceResponse().failure(
				"Please fill all required registration fields.",
				{
					missingQuestionIds: missingRequiredQuestions.map(
						(question) => question.id,
					),
				},
				StatusCodes.BAD_REQUEST,
			);
		}

		const prepared = await db.transaction(async (tx) => {
			console.log("[registration] db transaction started", {
				eventId,
				userId,
			});

			if (typeof event.maxAttendees === "number") {
				const [capacitySnapshot] = await tx
					.select({
						total:
							sql<number>`cast(count(${eventRegistrations.id}) as integer)`.mapWith(
								Number,
							),
					})
					.from(eventRegistrations)
					.where(
						and(
							eq(eventRegistrations.eventId, eventId),
							ne(eventRegistrations.status, "cancelled"),
						),
					);

				const currentRegistrations = capacitySnapshot?.total ?? 0;

				console.log("[registration] capacity snapshot", {
					eventId,
					currentRegistrations,
					maxAttendees: event.maxAttendees,
				});

				if (currentRegistrations >= event.maxAttendees) {
					console.log("[registration] stopping because event is full", {
						eventId,
						currentRegistrations,
						maxAttendees: event.maxAttendees,
					});

					throw new Error("This event is already full");
				}
			}

			const pricing = await buildRegistrationPricing(
				tx,
				event,
				effectiveSubEventIds,
			);

			console.log("[registration] pricing calculated", {
				eventId,
				eventAmount: pricing.eventAmount,
				subEventAmount: pricing.subEventAmount,
				totalAmount: pricing.totalAmount,
				includedSubEventIds: pricing.includedSubEvents.map((item) => item.id),
				selectedPaidSubEventIds: pricing.selectedPaidSubEvents.map(
					(item) => item.id,
				),
				paymentOption: paymentOption ?? null,
			});

			if (pricing.totalAmount > 0 && !paymentOption) {
				console.log(
					"[registration] stopping because paid registration has no payment option",
					{
						eventId,
						totalAmount: pricing.totalAmount,
					},
				);

				throw new Error(
					"Select a payment option to continue with paid registrations",
				);
			}

			const [registration] = await tx
				.insert(eventRegistrations)
				.values({
					eventId,
					userId,
					status:
						pricing.totalAmount === 0 || paymentOption === "pay_at_event"
							? "confirmed"
							: "pending",
					registeredAt: new Date(),
				})
				.returning();

			console.log("[registration] registration inserted", {
				registrationId: registration.id,
				eventId: registration.eventId,
				userId: registration.userId,
				status: registration.status,
			});

			await insertAnswers(tx, registration.id, questions, answers);
			console.log("[registration] answers inserted", {
				registrationId: registration.id,
				answerCount: answers?.length ?? 0,
			});

			await reserveSubEventSelections(tx, registration.id, [
				...pricing.includedSubEvents,
				...pricing.selectedPaidSubEvents,
			]);
			console.log("[registration] sub-event selections reserved", {
				registrationId: registration.id,
				totalReserved:
					pricing.includedSubEvents.length +
					pricing.selectedPaidSubEvents.length,
			});

			if (pricing.totalAmount === 0) {
				console.log("[registration] free registration prepared", {
					registrationId: registration.id,
				});

				return {
					event,
					registration,
					pricing,
				};
			}

			const transactionUuid = buildEsewaTransactionUuid(registration.id);
			const [payment] = await tx
				.insert(eventPayments)
				.values({
					eventId,
					registrationId: registration.id,
					userId,
					method: paymentOption!,
					status: paymentOption === "esewa" ? "initiated" : "pending",
					amount: pricing.totalAmount,
					transactionUuid,
					meta: {
						eventAmount: pricing.eventAmount,
						subEventAmount: pricing.subEventAmount,
						selectedSubEventIds: pricing.selectedPaidSubEvents.map(
							(subEvent) => subEvent.id,
						),
					},
				})
				.returning();

			console.log("[registration] payment inserted", {
				paymentId: payment.id,
				registrationId: payment.registrationId,
				method: payment.method,
				status: payment.status,
				amount: payment.amount,
				transactionUuid: payment.transactionUuid,
			});

			return {
				event,
				registration,
				payment,
				pricing,
			};
		});

		console.log("[registration] db transaction completed", {
			registrationId: prepared.registration.id,
			hasPayment: Boolean(prepared.payment),
			totalAmount: prepared.pricing.totalAmount,
		});

		if (prepared.pricing.totalAmount === 0) {
			console.log("[registration] finalizing free registration", {
				registrationId: prepared.registration.id,
				eventId,
				userId,
			});

			const finalizedRegistration = await finalizeRegistrationAndNotify({
				registrationId: prepared.registration.id,
				eventId,
				userId,
				event: prepared.event,
			});

			return ServiceResponse().success(
				"Registered successfully",
				{
					registration: finalizedRegistration,
					nextAction: "registered",
				},
				StatusCodes.CREATED,
			);
		}

		if (!prepared.payment) {
			console.error(
				"[registration] prepared paid registration without payment",
				{
					registrationId: prepared.registration.id,
					pricing: prepared.pricing,
				},
			);

			throw new Error("Payment could not be initialized");
		}

		if (prepared.payment.method === "pay_at_event") {
			console.log("[registration] returning pay_at_event pending response", {
				registrationId: prepared.registration.id,
				paymentId: prepared.payment.id,
				amount: prepared.payment.amount,
			});

			const finalizedRegistration = await finalizeRegistrationAndNotify({
				registrationId: prepared.registration.id,
				eventId,
				userId,
				event: prepared.event,
			});

			return ServiceResponse().success(
				"Registration saved. Payment is pending and can be collected at the event.",
				{
					registration: finalizedRegistration,
					payment: prepared.payment,
					nextAction: "pending_payment",
				},
				StatusCodes.CREATED,
			);
		}

		console.log("[registration] returning eSewa redirect response", {
			registrationId: prepared.registration.id,
			paymentId: prepared.payment.id,
			transactionUuid: prepared.payment.transactionUuid,
			amount: prepared.payment.amount,
		});

		return ServiceResponse().success(
			"Redirect to eSewa to complete payment.",
			{
				registration: prepared.registration,
				payment: prepared.payment,
				paymentForm: buildEsewaFormPayload({
					paymentId: prepared.payment.id,
					transactionUuid: prepared.payment.transactionUuid,
					totalAmount: prepared.payment.amount,
				}),
				nextAction: "redirect_esewa",
			},
			StatusCodes.CREATED,
		);
	} catch (err: unknown) {
		const message =
			err instanceof Error ? err.message : "Internal Server Error";

		console.error("[registration] registerForEventService failed", {
			userId,
			eventId,
			paymentOption: paymentOption ?? null,
			error: message,
			stack: err instanceof Error ? err.stack : undefined,
		});

		return ServiceResponse().failure(
			message,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const getMyRegistrationsService = async (userId: number) => {
	try {
		const registrations =
			await registrationModel.findRegistrationsByUser(userId);

		return ServiceResponse().success(
			"Registrations fetched successfully",
			registrations,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const message =
			err instanceof Error ? err.message : "Internal Server Error";

		return ServiceResponse().failure(
			message,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const getRegistrationsByEventService = async (
	eventId: string,
	organizerId: number,
) => {
	try {
		const event = await registrationModel.findEventById(eventId);

		if (!event) {
			return ServiceResponse().failure(
				"Event not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		if (event.organizerId !== organizerId) {
			return ServiceResponse().failure(
				"Unauthorized",
				null,
				StatusCodes.FORBIDDEN,
			);
		}

		const registrations =
			await registrationModel.findRegistrationsByEvent(eventId);

		return ServiceResponse().success(
			"Registrations fetched successfully",
			registrations,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const message =
			err instanceof Error ? err.message : "Internal Server Error";

		return ServiceResponse().failure(
			message,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const cancelRegistrationService = async (
	registrationId: string,
	userId: number,
	isAdmin = false,
) => {
	try {
		const existing =
			await registrationModel.findRegistrationById(registrationId);

		if (!existing) {
			return ServiceResponse().failure(
				"Registration not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		if (!isAdmin && existing.userId !== userId) {
			return ServiceResponse().failure(
				"Unauthorized",
				null,
				StatusCodes.FORBIDDEN,
			);
		}

		const [updated] = await registrationModel.updateRegistrationStatus(
			registrationId,
			"cancelled",
		);

		await db
			.update(eventPayments)
			.set({
				status: "cancelled",
				updatedAt: new Date(),
			})
			.where(
				and(
					eq(eventPayments.registrationId, registrationId),
					inArray(eventPayments.status, ["initiated", "pending"]),
				),
			);

		return ServiceResponse().success(
			"Registration cancelled successfully",
			updated,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const message =
			err instanceof Error ? err.message : "Internal Server Error";

		return ServiceResponse().failure(
			message,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};
