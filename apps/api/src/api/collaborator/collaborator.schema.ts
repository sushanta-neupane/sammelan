import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { BodySchema, ParamsSchema } from "@/common/models/commonSchema";

extendZodWithOpenApi(z);

export const CollaboratorRole = z.enum(["manager", "checkin_staff", "viewer"]);
export const CollaboratorStatus = z.enum(["verified", "pending"]);

export const PermissionsSchema = z.object({
	canViewEvent: z.boolean().default(true),
	canEditEvent: z.boolean().default(false),
	canViewRegistrations: z.boolean().default(false),
	canManageRegistrations: z.boolean().default(false),
	canCheckIn: z.boolean().default(false),
	canViewScanLogs: z.boolean().default(false),
	canManageCollaborators: z.boolean().default(false),
});

export const CollaboratorSchema = z
	.object({
		id: z
			.string()
			.uuid()
			.openapi({ example: "550e8400-e29b-41d4-a716-446655440000" }),
		eventId: z
			.string()
			.uuid()
			.openapi({ example: "550e8400-e29b-41d4-a716-446655440000" }),
		userId: z.number().openapi({ example: 1 }),
		role: CollaboratorRole.openapi({ example: "viewer" }),
		status: CollaboratorStatus.openapi({ example: "pending" }),
		invitedBy: z.number().nullish().openapi({ example: 1 }),
		permissions: PermissionsSchema,
		isActive: z.boolean().default(true),
		createdAt: z.string().datetime(),
		updatedAt: z.string().datetime(),
	})
	.openapi("Collaborator");

export const CreateCollaboratorSchema = BodySchema(
	z.object({
		email: z.string().email().openapi({ example: "user@example.com" }),
		role: CollaboratorRole.default("viewer"),
		status: CollaboratorStatus.default("pending"),
		permissions: PermissionsSchema.partial().optional(),
	}),
);

export const UpdateCollaboratorSchema = BodySchema(
	z.object({
		role: CollaboratorRole.optional(),
		status: CollaboratorStatus.optional(),
		permissions: PermissionsSchema.partial().optional(),
		isActive: z.boolean().optional(),
	}),
);

export const CollaboratorParamsSchema = ParamsSchema(
	z.object({
		eventId: z
			.string()
			.uuid()
			.openapi({ example: "550e8400-e29b-41d4-a716-446655440000" }),
	}),
);

export const CollaboratorUserParamsSchema = ParamsSchema(
	z.object({
		eventId: z
			.string()
			.uuid()
			.openapi({ example: "550e8400-e29b-41d4-a716-446655440000" }),
		userId: z.coerce.number().openapi({ example: 1 }),
	}),
);

export type CreateCollaboratorType = z.infer<
	typeof CreateCollaboratorSchema
>["body"];
export type UpdateCollaboratorType = z.infer<
	typeof UpdateCollaboratorSchema
>["body"];
