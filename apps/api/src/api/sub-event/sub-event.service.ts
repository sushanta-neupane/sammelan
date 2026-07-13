import { StatusCodes } from "http-status-codes";
import type { AuthTokenPayload } from "@/common/express";
import { ServiceResponse } from "@/common/models/serviceResponse";
import { findCollaborator } from "../collaborator/collaborator.model";
import {
	generateQrToken,
	generateTicketCode,
	type QrTokenPayload,
	generateQrImage,
	verifyQrToken,
} from "../ticket/ticket.utils";
import {
	createSubEventPassRecord,
	createSubEventRecord,
	createSubEventScanLogRecord,
	findEventForSubEvents,
	findRegistrationById,
	findRegistrationSubEventsByRegistrationId,
	findRegistrationSubEventsBySubEventIds,
	findSubEventById,
	findSubEventPassById,
	findSubEventPassByCode,
	findSubEventPassByQrToken,
	findSubEventPassByRegistrationSubEventId,
	type InsertSubEventPass,
	listEventSubEvents,
	updateSubEventPassRecord,
	updateSubEventRecord,
	upsertRegistrationSubEvent,
} from "./sub-event.model";
import type {
	AssignRegistrationSubEventsType,
	CreateSubEventType,
	SubEventListQueryType,
	UpdateSubEventType,
} from "./sub-event.schema";

type EventPermission =
	| "canViewEvent"
	| "canEditEvent"
	| "canViewRegistrations"
	| "canManageRegistrations"
	| "canCheckIn";

const checkEventPermission = async (
	eventId: string,
	user: AuthTokenPayload,
	permission: EventPermission,
) => {
	const event = await findEventForSubEvents(eventId);

	if (!event) {
		return {
			allowed: false,
			statusCode: StatusCodes.NOT_FOUND,
			message: "Event not found",
		};
	}

	if (user.role === "admin" || event.organizerId === user.id) {
		return { allowed: true, event };
	}

	const collaborator = await findCollaborator(eventId, user.id);
	if (collaborator?.isActive && collaborator.permissions[permission]) {
		return { allowed: true, event, collaborator };
	}

	return {
		allowed: false,
		event,
		statusCode: StatusCodes.FORBIDDEN,
		message: "Unauthorized",
	};
};

const getPermissionFailure = (
	permission:
		| Awaited<ReturnType<typeof checkEventPermission>>
		| { allowed: boolean },
) => ({
	message:
		"message" in permission && typeof permission.message === "string"
			? permission.message
			: "Unauthorized",
	statusCode:
		"statusCode" in permission && typeof permission.statusCode === "number"
			? permission.statusCode
			: StatusCodes.FORBIDDEN,
});

const isOnlineEventRow = (event: {
	meta?: { eventType?: string } | null;
}): boolean => event.meta?.eventType === "online";

const toSubEventInsert = (eventId: string, payload: CreateSubEventType) => ({
	eventId,
	title: payload.title.trim(),
	description: payload.description?.trim() || null,
	type: payload.type,
	scanMode: payload.scanMode,
	price: payload.price,
	capacity: payload.capacity ?? null,
	maxPerRegistration: payload.maxPerRegistration,
	startsAt: payload.startsAt ? new Date(payload.startsAt) : null,
	endsAt: payload.endsAt ? new Date(payload.endsAt) : null,
	isRequired: payload.isRequired,
	isActive: payload.isActive,
});

const buildRegistrationSubEventResponse = <
	T extends Awaited<
		ReturnType<typeof findRegistrationSubEventsByRegistrationId>
	>[number],
>(
	row: T,
) => ({
	...row.registrationSubEvent,
	subEvent: row.subEvent,
	pass: row.pass,
});

const generateUniqueSubEventCode = async () => {
	for (let attempt = 0; attempt < 10; attempt += 1) {
		const code = generateTicketCode("ADD");
		const existing = await findSubEventPassByCode(code);
		if (!existing) return code;
	}

	throw new Error("Failed to generate a unique sub-event pass code");
};

export const generateSubEventPass = async (input: {
	registrationSubEventId: string;
	registrationId: string;
	eventId: string;
	subEventId: string;
	status?: InsertSubEventPass["status"];
}) => {
	const existing = await findSubEventPassByRegistrationSubEventId(
		input.registrationSubEventId,
	);

	const code = existing?.code ?? (await generateUniqueSubEventCode());
	const qrToken = generateQrToken({
		type: "sub_event_pass",
		passId: existing?.id ?? input.registrationSubEventId,
		registrationId: input.registrationId,
		eventId: input.eventId,
		subEventId: input.subEventId,
	});

	if (existing) {
		return updateSubEventPassRecord(existing.id, {
			code,
			qrToken,
			status: input.status ?? existing.status,
			scanCount:
				input.status === "cancelled" ? existing.scanCount : existing.scanCount,
			usedAt: input.status === "cancelled" ? null : existing.usedAt,
			lastScannedAt: existing.lastScannedAt,
		});
	}

	const pass = await createSubEventPassRecord({
		registrationSubEventId: input.registrationSubEventId,
		registrationId: input.registrationId,
		eventId: input.eventId,
		subEventId: input.subEventId,
		code,
		qrToken,
		status: input.status ?? "active",
	});

	if (pass) {
		return updateSubEventPassRecord(pass.id, {
			qrToken: generateQrToken({
				type: "sub_event_pass",
				passId: pass.id,
				registrationId: input.registrationId,
				eventId: input.eventId,
				subEventId: input.subEventId,
			}),
		});
	}

	return pass;
};

export const getSubEventPassQrImageService = async (
	passId: string,
	userId: number,
) => {
	const row = await findSubEventPassById(passId);

	if (!row) {
		return {
			ok: false as const,
			statusCode: StatusCodes.NOT_FOUND,
			message: "Sub-event pass not found",
		};
	}

	if (row.registration.userId !== userId) {
		return {
			ok: false as const,
			statusCode: StatusCodes.FORBIDDEN,
			message: "Unauthorized",
		};
	}

	const image = await generateQrImage(row.pass.qrToken);

	return {
		ok: true as const,
		image,
	};
};

export const createSubEventService = async (
	eventId: string,
	payload: CreateSubEventType,
	user: AuthTokenPayload,
) => {
	try {
		const permission = await checkEventPermission(
			eventId,
			user,
			"canEditEvent",
		);
		if (!permission.allowed) {
			return ServiceResponse().failure(
				("message" in permission ? permission.message : undefined) ??
					"Unauthorized",
				null,
				("statusCode" in permission ? permission.statusCode : undefined) ??
					StatusCodes.FORBIDDEN,
			);
		}

		if (permission.event && isOnlineEventRow(permission.event)) {
			return ServiceResponse().failure(
				"Sub-events are not available for online events.",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		const subEvent = await createSubEventRecord(
			toSubEventInsert(eventId, payload),
		);

		return ServiceResponse().success(
			"Sub-event created successfully",
			subEvent,
			StatusCodes.CREATED,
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

export const updateSubEventService = async (
	subEventId: string,
	payload: UpdateSubEventType,
	user: AuthTokenPayload,
) => {
	try {
		const subEvent = await findSubEventById(subEventId);
		if (!subEvent) {
			return ServiceResponse().failure(
				"Sub-event not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const permission = await checkEventPermission(
			subEvent.eventId,
			user,
			"canEditEvent",
		);
		if (!permission.allowed) {
			return ServiceResponse().failure(
				("message" in permission ? permission.message : undefined) ??
					"Unauthorized",
				null,
				("statusCode" in permission ? permission.statusCode : undefined) ??
					StatusCodes.FORBIDDEN,
			);
		}

		const updated = await updateSubEventRecord(subEventId, {
			title: payload.title?.trim(),
			description:
				typeof payload.description === "string"
					? payload.description.trim()
					: undefined,
			type: payload.type,
			scanMode: payload.scanMode,
			price: payload.price,
			capacity: payload.capacity === null ? null : payload.capacity,
			maxPerRegistration: payload.maxPerRegistration,
			startsAt:
				typeof payload.startsAt === "string"
					? new Date(payload.startsAt)
					: payload.startsAt === null
						? null
						: undefined,
			endsAt:
				typeof payload.endsAt === "string"
					? new Date(payload.endsAt)
					: payload.endsAt === null
						? null
						: undefined,
			isRequired: payload.isRequired,
			isActive: payload.isActive,
		});

		return ServiceResponse().success(
			"Sub-event updated successfully",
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

export const deleteOrDeactivateSubEventService = async (
	subEventId: string,
	user: AuthTokenPayload,
) => {
	try {
		const subEvent = await findSubEventById(subEventId);
		if (!subEvent) {
			return ServiceResponse().failure(
				"Sub-event not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const permission = await checkEventPermission(
			subEvent.eventId,
			user,
			"canEditEvent",
		);
		if (!permission.allowed) {
			return ServiceResponse().failure(
				("message" in permission ? permission.message : undefined) ??
					"Unauthorized",
				null,
				("statusCode" in permission ? permission.statusCode : undefined) ??
					StatusCodes.FORBIDDEN,
			);
		}

		const updated = await updateSubEventRecord(subEventId, { isActive: false });

		return ServiceResponse().success(
			"Sub-event deactivated successfully",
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

export const getEventSubEventsService = async (
	eventId: string,
	user: AuthTokenPayload,
	filters?: SubEventListQueryType,
) => {
	try {
		const permission = await checkEventPermission(
			eventId,
			user,
			"canViewEvent",
		);
		if (!permission.allowed) {
			const failure = getPermissionFailure(permission);
			return ServiceResponse().failure(
				failure.message,
				null,
				failure.statusCode,
			);
		}

		const subEvents = await listEventSubEvents(eventId, filters);

		return ServiceResponse().success(
			"Sub-events fetched successfully",
			subEvents.map((item) => ({
				...item.subEvent,
				assignedCount: item.assignedCount,
			})),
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

export const assignSubEventsToRegistrationService = async (
	registrationId: string,
	payload: AssignRegistrationSubEventsType,
	user: AuthTokenPayload,
) => {
	try {
		const registrationRow = await findRegistrationById(registrationId);
		if (!registrationRow) {
			return ServiceResponse().failure(
				"Registration not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const permission = await checkEventPermission(
			registrationRow.registration.eventId,
			user,
			"canManageRegistrations",
		);

		if (!permission.allowed) {
			const failure = getPermissionFailure(permission);
			return ServiceResponse().failure(
				failure.message,
				null,
				failure.statusCode,
			);
		}

		if (permission.event && isOnlineEventRow(permission.event)) {
			return ServiceResponse().failure(
				"Sub-events are not available for online events.",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		const subEventIds = payload.items.map((item) => item.subEventId);
		const duplicateIds = subEventIds.filter(
			(id, index) => subEventIds.indexOf(id) !== index,
		);

		if (duplicateIds.length > 0) {
			return ServiceResponse().failure(
				"Duplicate sub-event assignment found in request",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		const availableSubEvents = await listEventSubEvents(
			registrationRow.registration.eventId,
		);
		const subEventMap = new Map(
			availableSubEvents.map((row) => [row.subEvent.id, row]),
		);
		const existingAssignments = await findRegistrationSubEventsBySubEventIds(
			registrationId,
			subEventIds,
		);
		const existingAssignmentMap = new Map(
			existingAssignments.map((item) => [item.subEventId, item]),
		);

		for (const item of payload.items) {
			const subEventRow = subEventMap.get(item.subEventId);
			if (!subEventRow) {
				return ServiceResponse().failure(
					"Sub-event does not belong to this registration event",
					null,
					StatusCodes.BAD_REQUEST,
				);
			}

			if (!subEventRow.subEvent.isActive) {
				return ServiceResponse().failure(
					`Sub-event "${subEventRow.subEvent.title}" is inactive`,
					null,
					StatusCodes.BAD_REQUEST,
				);
			}

			if (item.quantity > subEventRow.subEvent.maxPerRegistration) {
				return ServiceResponse().failure(
					`Quantity exceeds max per registration for "${subEventRow.subEvent.title}"`,
					null,
					StatusCodes.BAD_REQUEST,
				);
			}

			if (subEventRow.subEvent.isRequired && item.status === "cancelled") {
				return ServiceResponse().failure(
					`Required sub-event "${subEventRow.subEvent.title}" cannot be cancelled`,
					null,
					StatusCodes.BAD_REQUEST,
				);
			}

			if (subEventRow.subEvent.capacity) {
				const existingQuantity =
					existingAssignmentMap.get(item.subEventId)?.quantity ?? 0;
				const nextAssignedCount =
					subEventRow.assignedCount - existingQuantity + item.quantity;

				if (nextAssignedCount > subEventRow.subEvent.capacity) {
					return ServiceResponse().failure(
						`Capacity exceeded for "${subEventRow.subEvent.title}"`,
						null,
						StatusCodes.BAD_REQUEST,
					);
				}
			}
		}

		for (const item of payload.items) {
			const registrationSubEvent = await upsertRegistrationSubEvent({
				registrationId,
				subEventId: item.subEventId,
				quantity: item.quantity,
				status: item.status ?? "confirmed",
				assignedAt: new Date(),
			});

			await generateSubEventPass({
				registrationSubEventId: registrationSubEvent.id,
				registrationId,
				eventId: registrationRow.registration.eventId,
				subEventId: item.subEventId,
				status:
					registrationSubEvent.status === "cancelled" ? "cancelled" : "active",
			});
		}

		const rows =
			await findRegistrationSubEventsByRegistrationId(registrationId);

		return ServiceResponse().success(
			"Registration sub-events assigned successfully",
			rows.map(buildRegistrationSubEventResponse),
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

export const getRegistrationSubEventsService = async (
	registrationId: string,
	user: AuthTokenPayload,
) => {
	try {
		const registrationRow = await findRegistrationById(registrationId);
		if (!registrationRow) {
			return ServiceResponse().failure(
				"Registration not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const isOwner = registrationRow.registration.userId === user.id;
		const permission = isOwner
			? { allowed: true }
			: await checkEventPermission(
					registrationRow.registration.eventId,
					user,
					"canViewRegistrations",
				);

		if (!permission.allowed) {
			const failure = getPermissionFailure(permission);
			return ServiceResponse().failure(
				failure.message,
				null,
				failure.statusCode,
			);
		}

		const rows =
			await findRegistrationSubEventsByRegistrationId(registrationId);

		return ServiceResponse().success(
			"Registration sub-events fetched successfully",
			rows.map(buildRegistrationSubEventResponse),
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

export const scanSubEventPassService = async (
	qrToken: string,
	expectedSubEventId: string | undefined,
	scannedByUser: AuthTokenPayload,
) => {
	try {
		let payload: QrTokenPayload;
		try {
			payload = verifyQrToken(qrToken);
		} catch {
			return ServiceResponse().failure(
				"Invalid pass token",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		let passRow: Awaited<ReturnType<typeof findSubEventPassByQrToken>>;

		if (payload.type === "sub_event_pass") {
			passRow = await findSubEventPassByQrToken(qrToken);
			if (!passRow || passRow.pass.id !== payload.passId) {
				return ServiceResponse().failure(
					"Sub-event pass not found",
					null,
					StatusCodes.NOT_FOUND,
				);
			}

			if (
				expectedSubEventId &&
				passRow.pass.subEventId !== expectedSubEventId
			) {
				return ServiceResponse().failure(
					`This pass belongs to "${passRow.subEvent.title}", not the selected sub-event`,
					null,
					StatusCodes.CONFLICT,
				);
			}
		} else {
			if (!expectedSubEventId) {
				return ServiceResponse().failure(
					"Select a sub-event before scanning this QR",
					null,
					StatusCodes.BAD_REQUEST,
				);
			}

			const registrationRow = await findRegistrationById(
				payload.registrationId,
			);
			if (!registrationRow) {
				return ServiceResponse().failure(
					"Registration not found",
					null,
					StatusCodes.NOT_FOUND,
				);
			}

			const assignedSubEvents = await findRegistrationSubEventsByRegistrationId(
				payload.registrationId,
			);
			let matchedSubEvent = assignedSubEvents.find(
				(row) =>
					row.registrationSubEvent.subEventId === expectedSubEventId &&
					row.registrationSubEvent.status !== "cancelled" &&
					row.pass,
			);

			if (!matchedSubEvent?.pass) {
				const selectedSubEvent = await findSubEventById(expectedSubEventId);

				if (
					selectedSubEvent &&
					selectedSubEvent.eventId === registrationRow.registration.eventId &&
					selectedSubEvent.isActive &&
					selectedSubEvent.price === 0
				) {
					if (typeof selectedSubEvent.capacity === "number") {
						const eventSubEvents = await listEventSubEvents(
							registrationRow.registration.eventId,
						);
						const selectedSubEventRow = eventSubEvents.find(
							(item) => item.subEvent.id === selectedSubEvent.id,
						);

						if (
							selectedSubEventRow &&
							selectedSubEventRow.assignedCount + 1 > selectedSubEvent.capacity
						) {
							return ServiceResponse().failure(
								`Included sub-event "${selectedSubEvent.title}" is already full`,
								null,
								StatusCodes.BAD_REQUEST,
							);
						}
					}

					const registrationSubEvent = await upsertRegistrationSubEvent({
						registrationId: payload.registrationId,
						subEventId: selectedSubEvent.id,
						quantity: 1,
						status: "confirmed",
						assignedAt: new Date(),
					});

					await generateSubEventPass({
						registrationSubEventId: registrationSubEvent.id,
						registrationId: payload.registrationId,
						eventId: registrationRow.registration.eventId,
						subEventId: selectedSubEvent.id,
						status: "active",
					});

					const refreshedAssignedSubEvents =
						await findRegistrationSubEventsByRegistrationId(
							payload.registrationId,
						);
					matchedSubEvent = refreshedAssignedSubEvents.find(
						(row) =>
							row.registrationSubEvent.subEventId === expectedSubEventId &&
							row.registrationSubEvent.status !== "cancelled" &&
							row.pass,
					);
				}
			}

			if (!matchedSubEvent?.pass) {
				return ServiceResponse().failure(
					"Selected sub-event is not assigned to this attendee",
					null,
					StatusCodes.NOT_FOUND,
				);
			}

			passRow = {
				pass: matchedSubEvent.pass,
				subEvent: matchedSubEvent.subEvent,
				registration: registrationRow.registration,
				user: registrationRow.user,
			};
		}

		const permission = await checkEventPermission(
			passRow.pass.eventId,
			scannedByUser,
			"canCheckIn",
		);
		if (!permission.allowed) {
			const failure = getPermissionFailure(permission);
			return ServiceResponse().failure(
				failure.message,
				null,
				failure.statusCode,
			);
		}

		if (permission.event && isOnlineEventRow(permission.event)) {
			return ServiceResponse().failure(
				"Sub-event scanning is not available for online events.",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		let scanStatus: "success" | "duplicate" | "invalid" | "used" | "expired" =
			"success";
		let note: string | null = null;

		if (!passRow.subEvent.isActive || !passRow.registration.status) {
			scanStatus = "invalid";
			note = "Sub-event or registration is inactive";
		} else if (passRow.pass.status === "cancelled") {
			scanStatus = "invalid";
			note = "Pass is cancelled";
		} else if (passRow.pass.status === "expired") {
			scanStatus = "expired";
			note = "Pass is expired";
		} else if (
			passRow.subEvent.endsAt &&
			new Date(passRow.subEvent.endsAt) < new Date()
		) {
			scanStatus = "expired";
			note = "Sub-event time window has ended";
		} else if (
			passRow.subEvent.scanMode === "single_use" &&
			passRow.pass.scanCount > 0
		) {
			scanStatus = "duplicate";
			note = "Pass already scanned";
		} else if (
			passRow.subEvent.scanMode === "single_use" &&
			passRow.pass.status === "used"
		) {
			scanStatus = "used";
			note = "Pass already scanned";
		} else if (
			passRow.subEvent.scanMode === "multi_use" &&
			passRow.pass.scanCount > 0
		) {
			note = null;
		}

		const nextScanCount = passRow.pass.scanCount + 1;
		const nextStatus =
			scanStatus === "success" && passRow.subEvent.scanMode === "single_use"
				? "used"
				: "active";

		const updatedPass =
			scanStatus === "invalid" ||
			scanStatus === "expired" ||
			scanStatus === "duplicate" ||
			scanStatus === "used"
				? await updateSubEventPassRecord(passRow.pass.id, {
						lastScannedAt: new Date(),
						status: scanStatus === "expired" ? "expired" : passRow.pass.status,
					})
				: await updateSubEventPassRecord(passRow.pass.id, {
						scanCount: nextScanCount,
						lastScannedAt: new Date(),
						status: nextStatus,
						usedAt: nextStatus === "used" ? new Date() : null,
					});

		await createSubEventScanLogRecord({
			passId: passRow.pass.id,
			registrationId: passRow.pass.registrationId,
			eventId: passRow.pass.eventId,
			subEventId: passRow.pass.subEventId,
			scannedByUserId: scannedByUser.id,
			status:
				scanStatus === "success"
					? "success"
					: scanStatus === "duplicate"
						? "duplicate"
						: "invalid",
			note,
			scannedAt: new Date(),
		});

		const responsePayload = {
			status: scanStatus,
			pass: updatedPass,
			subEvent: passRow.subEvent,
			registration: {
				id: passRow.registration.id,
				userId: passRow.registration.userId,
				status: passRow.registration.status,
				userName: passRow.user.name,
				userEmail: passRow.user.email,
			},
		};

		if (scanStatus === "success") {
			return ServiceResponse().success(
				passRow.subEvent.scanMode === "multi_use"
					? `Sub-event pass scanned successfully. Count: ${updatedPass.scanCount}`
					: "Sub-event pass scanned successfully",
				responsePayload,
				StatusCodes.OK,
			);
		}

		return ServiceResponse().failure(
			note ?? "Sub-event pass scan processed",
			responsePayload,
			StatusCodes.CONFLICT,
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
