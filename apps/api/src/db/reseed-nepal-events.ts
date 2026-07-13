import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { Pool } from "pg";

type CsvEvent = {
	name: string;
	category: string;
	imageLink: string;
};

type DbUser = {
	id: number;
	email: string;
	name: string | null;
	role: string;
};

type EventSeed = CsvEvent & {
	id: string;
	organizer: DbUser;
	title: string;
	description: string;
	location: LocationSeed | null;
	startAt: Date;
	endAt: Date;
	registrationStartsAt: Date;
	registrationEndsAt: Date;
	status: "published" | "completed";
	isPaid: boolean;
	price: number;
	maxAttendees: number;
	tags: string[];
	isOnline: boolean;
	platform?: string;
};

type LocationSeed = {
	name: string;
	city: string;
	latitude: number;
	longitude: number;
};

const DATABASE_URL =
	process.env.DATABASE_URL ??
	"postgresql://postgres:postgres@localhost:5432/ems?sslmode=disable";

const CSV_PATH = path.resolve(process.cwd(), "../nepal-events-2022-2026.csv");
const TODAY = new Date("2026-06-01T09:00:00+05:45");

const locations: LocationSeed[] = [
	{
		name: "Nepal Academy Hall, Kamaladi",
		city: "Kathmandu",
		latitude: 27.7075,
		longitude: 85.3197,
	},
	{
		name: "Bhrikutimandap Exhibition Hall",
		city: "Kathmandu",
		latitude: 27.7016,
		longitude: 85.3168,
	},
	{
		name: "Patan Museum Courtyard",
		city: "Lalitpur",
		latitude: 27.6726,
		longitude: 85.3254,
	},
	{
		name: "Lakeside Events Ground",
		city: "Pokhara",
		latitude: 28.2096,
		longitude: 83.9856,
	},
	{
		name: "Butwal International Convention Centre",
		city: "Butwal",
		latitude: 27.6866,
		longitude: 83.4323,
	},
	{
		name: "Chitwan Expo Center",
		city: "Bharatpur",
		latitude: 27.6833,
		longitude: 84.4333,
	},
	{
		name: "Dharan Sabha Griha",
		city: "Dharan",
		latitude: 26.8125,
		longitude: 87.2833,
	},
	{
		name: "Biratnagar City Hall",
		city: "Biratnagar",
		latitude: 26.4525,
		longitude: 87.2718,
	},
	{
		name: "Nepalgunj Cultural Hall",
		city: "Nepalgunj",
		latitude: 28.05,
		longitude: 81.6167,
	},
	{
		name: "Hetauda Resort Amphitheatre",
		city: "Hetauda",
		latitude: 27.4284,
		longitude: 85.0322,
	},
];

const onlinePlatforms = [
	"Zoom",
	"Google Meet",
	"Microsoft Teams",
	"YouTube Live",
];

const tagAliases: Record<string, string[]> = {
	concert: ["music", "live", "concert"],
	music: ["music", "festival"],
	hackathon: ["technology", "hackathon", "innovation"],
	tech: ["technology", "startup"],
	literature: ["literature", "books", "culture"],
	film: ["film", "screening", "culture"],
	art: ["art", "exhibition", "culture"],
	culture: ["culture", "heritage"],
	tourism: ["travel", "culture"],
	wildlife: ["conservation", "nature"],
	food: ["food", "festival"],
	startup: ["startup", "business"],
};

const registrationQuestions = [
	{
		question: "Full name for badge",
		description: "Use the name you want printed on your event badge.",
		type: "text",
		isRequired: true,
		sortOrder: 1,
		options: null,
	},
	{
		question: "Phone number",
		description: "Used only for event-day coordination.",
		type: "phone",
		isRequired: true,
		sortOrder: 2,
		options: null,
	},
	{
		question: "Which part of the event interests you most?",
		description: "This helps the organizer plan rooms and sessions.",
		type: "select",
		isRequired: true,
		sortOrder: 3,
		options: ["Main session", "Networking", "Workshop", "Performance"],
	},
	{
		question: "Dietary preference",
		description: "Optional, for events that include refreshments.",
		type: "radio",
		isRequired: false,
		sortOrder: 4,
		options: ["No preference", "Vegetarian", "Vegan"],
	},
	{
		question: "Anything the organizer should know?",
		description: "Accessibility, group arrival, or special requests.",
		type: "textarea",
		isRequired: false,
		sortOrder: 5,
		options: null,
	},
];

const parseCsvLine = (line: string) => {
	const cells: string[] = [];
	let current = "";
	let quoted = false;

	for (const char of line) {
		if (char === '"') {
			quoted = !quoted;
			continue;
		}
		if (char === "," && !quoted) {
			cells.push(current.trim());
			current = "";
			continue;
		}
		current += char;
	}

	cells.push(current.trim());
	return cells;
};

const readCsv = (): CsvEvent[] => {
	const raw = fs.readFileSync(CSV_PATH, "utf8").trim();
	const [, ...lines] = raw.split(/\r?\n/);

	return lines.map((line) => {
		const [name, category, imageLink] = parseCsvLine(line);
		return { name, category, imageLink };
	});
};

const slugify = (value: string) =>
	value
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/(^-|-$)/g, "");

const addDays = (date: Date, days: number) => {
	const next = new Date(date);
	next.setDate(next.getDate() + days);
	return next;
};

const addHours = (date: Date, hours: number) => {
	const next = new Date(date);
	next.setHours(next.getHours() + hours);
	return next;
};

const pick = <T>(items: T[], index: number) => items[index % items.length];

const asJson = (value: unknown) =>
	value === null || value === undefined ? null : JSON.stringify(value);

const buildTags = (category: string, isOnline: boolean) => {
	const raw = category
		.split(/[\/,&-]+|\s+/)
		.map((part) => part.trim().toLowerCase())
		.filter((part) => part.length > 2);
	const aliases = raw.flatMap((part) => tagAliases[part] ?? []);
	const tags = Array.from(
		new Set([...raw, ...aliases, isOnline ? "online" : "in-person", "nepal"]),
	);
	return tags.slice(0, 8);
};

const isLikelyOnline = (event: CsvEvent, index: number) => {
	const category = event.category.toLowerCase();
	return (
		index % 9 === 0 ||
		category.includes("webinar") ||
		category.includes("data") ||
		category.includes("tech")
	);
};

const inferPrice = (event: CsvEvent, index: number) => {
	const category = event.category.toLowerCase();
	if (
		category.includes("concert") ||
		category.includes("festival") ||
		category.includes("hackathon")
	) {
		return 1200 + (index % 5) * 350;
	}
	if (category.includes("literature") || category.includes("art")) {
		return index % 3 === 0 ? 500 : 0;
	}
	return index % 4 === 0 ? 700 : 0;
};

const buildDescription = (event: EventSeed) => {
	const format = event.isOnline
		? `hosted live on ${event.platform}`
		: `hosted at ${event.location?.name}, ${event.location?.city}`;
	const audience = event.tags.includes("technology")
		? "builders, students, founders, and working professionals"
		: event.tags.includes("music")
			? "fans, artists, and groups looking for a memorable night out"
			: "community members, families, creators, and curious attendees";

	return `${event.title} is a curated ${event.category.toLowerCase()} experience ${format}. The program includes a structured welcome, featured sessions, community networking, and practical event-day support for ${audience}.`;
};

const makeEventSeeds = (csvEvents: CsvEvent[], users: DbUser[]) =>
	csvEvents.map<EventSeed>((csvEvent, index) => {
		const isUpcoming = index < 72;
		const isOnline = isLikelyOnline(csvEvent, index);
		const pastIndex = index - 72;
		const startAt = isUpcoming
			? addDays(TODAY, 5 + index * 3)
			: addDays(new Date("2022-02-05T10:00:00+05:45"), pastIndex * 55);
		startAt.setHours(10 + (index % 8), index % 2 === 0 ? 0 : 30, 0, 0);
		const endAt = addHours(startAt, 3 + (index % 4));
		const location = isOnline ? null : pick(locations, index);
		const platform = isOnline ? pick(onlinePlatforms, index) : undefined;
		const price = inferPrice(csvEvent, index);
		const seed = {
			id: crypto.randomUUID(),
			...csvEvent,
			organizer: pick(users, index),
			title: csvEvent.name,
			description: "",
			location,
			startAt,
			endAt,
			registrationStartsAt: isUpcoming
				? addDays(TODAY, -30 - (index % 10))
				: addDays(startAt, -45),
			registrationEndsAt: addDays(startAt, -1),
			status: isUpcoming ? "published" : "completed",
			isPaid: price > 0,
			price,
			maxAttendees: 80 + (index % 8) * 40,
			tags: buildTags(csvEvent.category, isOnline),
			isOnline,
			platform,
		} satisfies EventSeed;

		return {
			...seed,
			description: buildDescription(seed),
		};
	});

const clearEventOwnedData = async (pool: Pool) => {
	const tables = [
		"registration_scan_logs",
		"sub_event_scan_logs",
		"sub_event_passes",
		"registration_sub_events",
		"event_registration_answers",
		"event_tickets",
		"event_payments",
		"event_registrations",
		"event_registration_questions",
		"event_sub_events",
		"event_collaborators",
		"event_wishlists",
		"events",
	];

	await pool.query(
		`truncate table ${tables.join(", ")} restart identity cascade`,
	);
};

const main = async () => {
	const pool = new Pool({ connectionString: DATABASE_URL });

	try {
		const csvEvents = readCsv();
		if (csvEvents.length === 0) {
			throw new Error("CSV has no events to seed.");
		}

		const usersResult = await pool.query<DbUser>(
			"select id, email, name, role from users where is_active = true order by id",
		);
		const users = usersResult.rows;
		if (users.length < 3) {
			throw new Error(
				"At least three active users are required for realistic event seeding.",
			);
		}

		const organizerPool = users.filter((user) => user.role !== "admin");
		const organizers = organizerPool.length >= 2 ? organizerPool : users;
		const seeds = makeEventSeeds(csvEvents, organizers);

		await pool.query("begin");
		await clearEventOwnedData(pool);

		const organizerIds = Array.from(
			new Set(seeds.map((seed) => seed.organizer.id)),
		);
		await pool.query(
			"update users set role = 'organizer', updated_at = now() where id = any($1::int[]) and role <> 'admin'",
			[organizerIds],
		);

		let registrationCount = 0;
		let paymentCount = 0;
		let collaboratorCount = 0;

		for (const [index, event] of seeds.entries()) {
			const slug = `${slugify(event.title)}-${index + 1}`;
			await pool.query(
				`
				insert into events (
					id, organizer_id, title, description, location, start_at, end_at,
					thumbnail, cover_image, meta, registration_starts_at, registration_ends_at,
					max_attendees, is_paid, price, requires_approval, is_registration_open,
					status, is_active, created_at, updated_at
				)
				values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,false,true,$16,true,$17,$17)
				`,
				[
					event.id,
					event.organizer.id,
					event.title,
					event.description,
					event.location?.name ?? null,
					event.startAt,
					event.endAt,
					event.imageLink,
					event.imageLink,
					asJson({
						tags: event.tags,
						seoTitle: `${event.title} | Sammelan`,
						seoDescription: event.description.slice(0, 150),
						eventType: event.isOnline ? "online" : "offline",
						platform: event.platform,
						meetingUrl: event.isOnline
							? `https://meet.google.com/${slug.slice(0, 3)}-${slug.slice(4, 8)}-${slug.slice(9, 12)}`
							: undefined,
						meetingPasscode: event.isOnline
							? `NEPAL${String(index + 1).padStart(3, "0")}`
							: undefined,
						meetingNotes: event.isOnline
							? "Join 10 minutes early. The event team will admit registered attendees from the waiting room."
							: undefined,
						latitude: event.location?.latitude,
						longitude: event.location?.longitude,
						locationLabel: event.location
							? `${event.location.name}, ${event.location.city}`
							: undefined,
						entryMode: index % 5 === 0 ? "multi_use" : "single_use",
					}),
					event.registrationStartsAt,
					event.registrationEndsAt,
					event.maxAttendees,
					event.isPaid,
					event.price,
					event.status,
					addDays(event.startAt, -60),
				],
			);

			const questionIds: string[] = [];
			for (const question of registrationQuestions) {
				const questionId = crypto.randomUUID();
				questionIds.push(questionId);
				await pool.query(
					`
					insert into event_registration_questions
						(id, event_id, question, description, type, is_required, sort_order, options, created_at, updated_at)
					values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9)
					`,
					[
						questionId,
						event.id,
						question.question,
						question.description,
						question.type,
						question.isRequired,
						question.sortOrder,
						asJson(question.options),
						addDays(event.startAt, -55),
					],
				);
			}

			const subEvents: Array<{
				id: string;
				title: string;
				price: number;
				type: string;
			}> = [];
			const subEventTemplates = event.isOnline
				? [
						{ title: "Live Q&A Room", price: 0, type: "session" },
						{
							title: "Digital Resource Pack",
							price: event.isPaid ? 300 : 0,
							type: "addon",
						},
					]
				: [
						{
							title: "Priority Entry",
							price: event.isPaid ? 500 : 0,
							type: "addon",
						},
						{ title: "Networking Session", price: 0, type: "session" },
						{ title: "Food & Refreshment Pass", price: 450, type: "food" },
					];

			for (const [subIndex, subEvent] of subEventTemplates.entries()) {
				const subEventId = crypto.randomUUID();
				subEvents.push({ id: subEventId, ...subEvent });
				await pool.query(
					`
					insert into event_sub_events
						(id, event_id, title, description, type, scan_mode, price, capacity, max_per_registration,
						 starts_at, ends_at, is_required, is_active, created_at, updated_at)
					values ($1,$2,$3,$4,$5,$6,$7,$8,1,$9,$10,$11,true,$12,$12)
					`,
					[
						subEventId,
						event.id,
						subEvent.title,
						`${subEvent.title} for ${event.title}.`,
						subEvent.type,
						subIndex === 1 ? "multi_use" : "single_use",
						subEvent.price,
						Math.min(event.maxAttendees, 120),
						addHours(event.startAt, subIndex),
						addHours(event.startAt, subIndex + 1),
						subEvent.price === 0,
						addDays(event.startAt, -50),
					],
				);
			}

			const collaboratorCandidates = users.filter(
				(user) => user.id !== event.organizer.id,
			);
			for (let c = 0; c < Math.min(2, collaboratorCandidates.length); c += 1) {
				const collaborator = pick(collaboratorCandidates, index + c);
				await pool.query(
					`
					insert into event_collaborators
						(id, event_id, user_id, invited_by, role, status, can_view_event, can_edit_event,
						 can_view_registrations, can_manage_registrations, can_check_in,
						 can_view_scan_logs, can_manage_collaborators, is_active, created_at, updated_at)
					values ($1,$2,$3,$4,$5,'verified',true,$6,true,$7,true,true,$8,true,$9,$9)
					on conflict (event_id, user_id) do nothing
					`,
					[
						crypto.randomUUID(),
						event.id,
						collaborator.id,
						event.organizer.id,
						c === 0 ? "manager" : "checkin_staff",
						c === 0,
						c === 0,
						c === 0,
						addDays(event.startAt, -42),
					],
				);
				collaboratorCount += 1;
			}

			const attendeePool = users.filter(
				(user) => user.id !== event.organizer.id,
			);
			const registrationsForEvent = Math.min(
				attendeePool.length,
				event.status === "completed" ? 10 + (index % 9) : 3 + (index % 8),
			);

			for (let r = 0; r < registrationsForEvent; r += 1) {
				const attendee = pick(attendeePool, index + r + 2);
				const registrationId = crypto.randomUUID();
				const registeredAt =
					event.status === "completed"
						? addDays(event.startAt, -20 + (r % 12))
						: addDays(TODAY, -20 + (r % 18));
				const status = r % 11 === 0 ? "cancelled" : "confirmed";

				await pool.query(
					`
					insert into event_registrations
						(id, event_id, user_id, status, qr_code, registered_at, created_at, updated_at)
					values ($1,$2,$3,$4,$5,$6,$6,$6)
					on conflict (event_id, user_id) do nothing
					`,
					[
						registrationId,
						event.id,
						attendee.id,
						status,
						`REG-${registrationId}`,
						registeredAt,
					],
				);
				registrationCount += 1;

				for (const [questionIndex, questionId] of questionIds.entries()) {
					const answerText =
						questionIndex === 0
							? (attendee.name ?? `Attendee ${attendee.id}`)
							: questionIndex === 1
								? `98${String(10000000 + attendee.id * 137 + r).slice(0, 8)}`
								: questionIndex === 2
									? "Networking"
									: questionIndex === 3
										? "No preference"
										: "Looking forward to attending.";
					await pool.query(
						`
						insert into event_registration_answers
							(id, registration_id, question_id, answer_text, answer_json, created_at)
						values ($1,$2,$3,$4,null,$5)
						on conflict (registration_id, question_id) do nothing
						`,
						[
							crypto.randomUUID(),
							registrationId,
							questionId,
							answerText,
							registeredAt,
						],
					);
				}

				const ticketId = crypto.randomUUID();
				const ticketUsed = event.status === "completed" && r % 3 === 0;
				await pool.query(
					`
					insert into event_tickets
						(id, registration_id, event_id, ticket_type, ticket_code, qr_token,
						 attendee_name, attendee_email, status, check_in_status, scan_count,
						 checked_in_at, last_scanned_at, created_at, updated_at)
					values ($1,$2,$3,$4,$5,$6,$7,$8,'active',$9,$10,$11,$11,$12,$12)
					`,
					[
						ticketId,
						registrationId,
						event.id,
						r % 7 === 0 ? "vip" : "general",
						`EVT-${String(index + 1).padStart(3, "0")}-${String(r + 1).padStart(4, "0")}`,
						crypto.randomUUID(),
						attendee.name,
						attendee.email,
						ticketUsed ? "checked_in" : "not_checked_in",
						ticketUsed ? 1 : 0,
						ticketUsed ? addHours(event.startAt, 1) : null,
						registeredAt,
					],
				);

				if (ticketUsed) {
					await pool.query(
						`
						insert into registration_scan_logs
							(id, ticket_id, registration_id, event_id, scanned_by_user_id, scanned_at, status, note, created_at)
						values ($1,$2,$3,$4,$5,$6,'success','Seeded event check-in',$6)
						`,
						[
							crypto.randomUUID(),
							ticketId,
							registrationId,
							event.id,
							pick(users, index + r + 4).id,
							addHours(event.startAt, 1),
						],
					);
				}

				const selectedSubEvents = subEvents.filter(
					(subEvent, subIndex) =>
						subEvent.price === 0 || (r + subIndex) % 3 === 0,
				);
				let subEventAmount = 0;
				for (const subEvent of selectedSubEvents) {
					subEventAmount += subEvent.price;
					const registrationSubEventId = crypto.randomUUID();
					await pool.query(
						`
						insert into registration_sub_events
							(id, registration_id, sub_event_id, quantity, status, assigned_at, created_at, updated_at)
						values ($1,$2,$3,1,$4,$5,$5,$5)
						on conflict (registration_id, sub_event_id) do nothing
						`,
						[
							registrationSubEventId,
							registrationId,
							subEvent.id,
							status === "cancelled" ? "cancelled" : "confirmed",
							registeredAt,
						],
					);

					const passId = crypto.randomUUID();
					await pool.query(
						`
						insert into sub_event_passes
							(id, registration_sub_event_id, registration_id, event_id, sub_event_id, code, qr_token,
							 status, scan_count, used_at, last_scanned_at, created_at, updated_at)
						values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$10,$11,$11)
						`,
						[
							passId,
							registrationSubEventId,
							registrationId,
							event.id,
							subEvent.id,
							`ADD-${String(index + 1).padStart(3, "0")}-${String(r + 1).padStart(4, "0")}-${subEvent.id.slice(0, 4)}`,
							crypto.randomUUID(),
							ticketUsed ? "used" : "active",
							ticketUsed ? 1 : 0,
							ticketUsed ? addHours(event.startAt, 2) : null,
							registeredAt,
						],
					);

					if (ticketUsed) {
						await pool.query(
							`
							insert into sub_event_scan_logs
								(id, pass_id, registration_id, event_id, sub_event_id, scanned_by_user_id, scanned_at, status, note, created_at)
							values ($1,$2,$3,$4,$5,$6,$7,'success','Seeded sub-event scan',$7)
							`,
							[
								crypto.randomUUID(),
								passId,
								registrationId,
								event.id,
								subEvent.id,
								pick(users, index + r + 5).id,
								addHours(event.startAt, 2),
							],
						);
					}
				}

				const amount =
					status === "cancelled" ? 0 : event.price + subEventAmount;
				if (amount > 0) {
					const paymentStatus =
						event.status === "completed" || r % 4 !== 0
							? "completed"
							: "pending";
					const paymentMethod = r % 5 === 0 ? "pay_at_event" : "esewa";
					await pool.query(
						`
						insert into event_payments
							(id, event_id, registration_id, user_id, method, status, amount, currency,
							 transaction_uuid, transaction_code, provider_reference, meta, paid_at, created_at, updated_at)
						values ($1,$2,$3,$4,$5,$6,$7,'NPR',$8,$9,$10,$11,$12,$13,$13)
						`,
						[
							crypto.randomUUID(),
							event.id,
							registrationId,
							attendee.id,
							paymentMethod,
							paymentStatus,
							amount,
							`SEED-${index + 1}-${r + 1}-${crypto.randomBytes(4).toString("hex")}`,
							paymentStatus === "completed"
								? paymentMethod === "pay_at_event"
									? "PAY_AT_EVENT"
									: `ESEWA-${index + 1}-${r + 1}`
								: null,
							paymentStatus === "completed"
								? paymentMethod.toUpperCase()
								: null,
							asJson({
								eventAmount: event.price,
								subEventAmount,
								selectedSubEventIds: selectedSubEvents
									.filter((subEvent) => subEvent.price > 0)
									.map((subEvent) => subEvent.id),
							}),
							paymentStatus === "completed" ? registeredAt : null,
							registeredAt,
						],
					);
					paymentCount += 1;
				}
			}

			for (let w = 0; w < Math.min(6, users.length); w += 1) {
				const user = pick(users, index + w + 8);
				if (user.id === event.organizer.id) continue;
				await pool.query(
					`
					insert into event_wishlists (id, event_id, user_id, created_at)
					values ($1,$2,$3,$4)
					on conflict (event_id, user_id) do nothing
					`,
					[
						crypto.randomUUID(),
						event.id,
						user.id,
						addDays(event.startAt, -30 + w),
					],
				);
			}
		}

		await pool.query("commit");

		console.log(
			`Seeded ${seeds.length} events, ${registrationCount} registrations, ${paymentCount} payments, ${collaboratorCount} collaborator links.`,
		);
	} catch (error) {
		await pool.query("rollback").catch(() => undefined);
		console.error(error);
		process.exitCode = 1;
	} finally {
		await pool.end();
	}
};

void main();
