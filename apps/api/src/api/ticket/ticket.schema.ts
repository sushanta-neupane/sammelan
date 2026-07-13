import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { BodySchema, ParamsSchema } from "@/common/models/commonSchema";

extendZodWithOpenApi(z);

export const TicketStatus = z.enum([
	"active",
	"used",
	"cancelled",
	"expired",
	"refunded",
]);
export const TicketType = z.enum(["general", "vip", "student", "staff"]);
export const TicketCheckInStatus = z.enum([
	"not_checked_in",
	"checked_in",
	"invalid",
]);

export const TicketSchema = z
	.object({
		id: z
			.string()
			.uuid()
			.openapi({ example: "550e8400-e29b-41d4-a716-446655440000" }),
		registrationId: z
			.string()
			.uuid()
			.openapi({ example: "550e8400-e29b-41d4-a716-446655440001" }),
		eventId: z
			.string()
			.uuid()
			.openapi({ example: "550e8400-e29b-41d4-a716-446655440002" }),
		ticketType: TicketType.openapi({ example: "general" }),
		ticketCode: z.string().openapi({ example: "EMS-A1B2C3" }),
		qrToken: z.string().openapi({ example: "jwt-token-here" }),
		attendeeName: z.string().nullish().openapi({ example: "Sushanta Neupane" }),
		attendeeEmail: z
			.string()
			.email()
			.nullish()
			.openapi({ example: "sushanta@example.com" }),
		status: TicketStatus.openapi({ example: "active" }),
		checkInStatus: TicketCheckInStatus.openapi({ example: "not_checked_in" }),
		scanCount: z.number().openapi({ example: 0 }),
		checkedInAt: z.string().datetime().nullish(),
		lastScannedAt: z.string().datetime().nullish(),
		registration: z
			.object({
				id: z.string().uuid(),
				userId: z.number(),
				userName: z.string().nullish(),
				userEmail: z.string().email().nullish(),
				status: z.string(),
			})
			.optional(),
		payment: z
			.object({
				method: z.enum(["esewa", "pay_at_event"]),
				status: z.enum([
					"initiated",
					"pending",
					"completed",
					"failed",
					"cancelled",
				]),
				amount: z.number().int(),
			})
			.optional(),
		createdAt: z.string().datetime(),
		updatedAt: z.string().datetime(),
	})
	.openapi("Ticket");

export const TicketIdSchema = ParamsSchema(
	z.object({
		id: z
			.string()
			.uuid()
			.openapi({ example: "550e8400-e29b-41d4-a716-446655440000" }),
	}),
);

export const CheckInTicketSchema = BodySchema(
	z.object({
		qrToken: z.string().openapi({ example: "jwt-token-here" }),
		eventId: z
			.string()
			.uuid()
			.optional()
			.openapi({
				example: "550e8400-e29b-41d4-a716-446655440002",
				description: "Event the scanner is checking in for; rejects mismatched tickets",
			}),
		confirmPayment: z
			.boolean()
			.optional()
			.openapi({
				example: false,
				description:
					"Set true to settle a pending pay-at-event payment (cash collected) and check in together",
			}),
	}),
);

export const UpdateTicketSchema = BodySchema(
	z.object({
		ticketType: TicketType.optional(),
		status: TicketStatus.optional(),
		attendeeName: z.string().optional(),
		attendeeEmail: z.string().email().optional(),
	}),
);

export type TicketIdType = z.infer<typeof TicketIdSchema>["params"];
export type CheckInTicketType = z.infer<typeof CheckInTicketSchema>["body"];
export type UpdateTicketType = z.infer<typeof UpdateTicketSchema>["body"];
