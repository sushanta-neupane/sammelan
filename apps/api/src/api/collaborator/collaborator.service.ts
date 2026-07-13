import { StatusCodes } from "http-status-codes";
import { ServiceResponse } from "@/common/models/serviceResponse";
import { env } from "@/common/utils/envConfig";
import { sendEmail } from "@/common/utils/nodemailer";
import { findUserByEmail } from "../auth/auth.model";
import { findEventById } from "../event/event.model";
import {
	addCollaborator,
	findCollaborator,
	findCollaboratorsByEventId,
	type InsertCollaborator,
	removeCollaborator,
	updateCollaborator,
} from "./collaborator.model";
import type {
	CreateCollaboratorType,
	UpdateCollaboratorType,
} from "./collaborator.schema";

/* ======================================================
   HELPERS
====================================================== */

const checkManagePermission = async (eventId: string, userId: number) => {
	const event = await findEventById(eventId);
	if (!event) return { allowed: false, error: "Event not found" };

	if (event.organizerId === userId) return { allowed: true };

	const collaborator = await findCollaborator(eventId, userId);
	if (
		collaborator?.permissions.canManageCollaborators &&
		collaborator?.isActive
	) {
		return { allowed: true };
	}

	return { allowed: false, error: "Unauthorized to manage collaborators" };
};

/* ======================================================
   SERVICES
====================================================== */

export const getCollaboratorsService = async (
	eventId: string,
	userId: number,
) => {
	try {
		const event = await findEventById(eventId);
		if (!event) {
			return ServiceResponse().failure(
				"Event not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		// Check if user is organizer or a collaborator
		const isOrganizer = event.organizerId === userId;
		const collaborator = await findCollaborator(eventId, userId);

		if (!isOrganizer && (!collaborator || !collaborator.isActive)) {
			return ServiceResponse().failure(
				"Unauthorized",
				null,
				StatusCodes.FORBIDDEN,
			);
		}

		const collaborators = await findCollaboratorsByEventId(eventId);
		return ServiceResponse().success(
			"Collaborators fetched successfully",
			collaborators,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const addCollaboratorService = async (
	eventId: string,
	managerId: number,
	data: CreateCollaboratorType,
) => {
	try {
		const { allowed, error } = await checkManagePermission(eventId, managerId);
		if (!allowed) {
			return ServiceResponse().failure(
				error || "Unauthorized",
				null,
				StatusCodes.FORBIDDEN,
			);
		}

		const event = await findEventById(eventId);
		if (!event) {
			return ServiceResponse().failure(
				"Event not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const user = await findUserByEmail(data.email);
		if (!user) {
			return ServiceResponse().failure(
				"User with this email not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		const { email: _, permissions, ...collabData } = data;

		const collaborator = await addCollaborator({
			...collabData,
			...permissions,
			eventId,
			userId: user.id,
			invitedBy: managerId,
			isActive: true,
		} as InsertCollaborator);

		// Send invitation email
		await sendEmail({
			to: user.email,
			subject: `Invitation to collaborate on ${event.title}`,
			html: `
				<h1>Collaborator Invitation</h1>
				<p>You have been invited to collaborate on the event: <strong>${event.title}</strong>.</p>
				<p>Please log in to your account at <a href="${env.BASE_URL}">${env.BASE_URL}</a> to view the event and start collaborating.</p>
				<p>Role assigned: ${collaborator.role}</p>
			`,
		}).catch((err) => {
			console.error("Failed to send collaborator invitation email:", err);
		});

		return ServiceResponse().success(
			"Collaborator added successfully",
			collaborator,
			StatusCodes.CREATED,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const updateCollaboratorService = async (
	eventId: string,
	managerId: number,
	userId: number,
	data: UpdateCollaboratorType,
) => {
	try {
		const { allowed, error } = await checkManagePermission(eventId, managerId);
		if (!allowed) {
			return ServiceResponse().failure(
				error || "Unauthorized",
				null,
				StatusCodes.FORBIDDEN,
			);
		}

		const { permissions, ...rest } = data;

		const updated = await updateCollaborator(eventId, userId, {
			...rest,
			...permissions,
		} as Partial<InsertCollaborator>);

		if (!updated) {
			return ServiceResponse().failure(
				"Collaborator not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		return ServiceResponse().success(
			"Collaborator updated successfully",
			updated,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};

export const removeCollaboratorService = async (
	eventId: string,
	managerId: number,
	userId: number,
) => {
	try {
		const { allowed, error } = await checkManagePermission(eventId, managerId);
		if (!allowed) {
			return ServiceResponse().failure(
				error || "Unauthorized",
				null,
				StatusCodes.FORBIDDEN,
			);
		}

		const deleted = await removeCollaborator(eventId, userId);
		if (deleted.length === 0) {
			return ServiceResponse().failure(
				"Collaborator not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		return ServiceResponse().success(
			"Collaborator removed successfully",
			null,
			StatusCodes.OK,
		);
	} catch (err: unknown) {
		const errorMessage =
			err instanceof Error ? err.message : "Internal Server Error";
		return ServiceResponse().failure(
			errorMessage,
			null,
			StatusCodes.INTERNAL_SERVER_ERROR,
		);
	}
};
