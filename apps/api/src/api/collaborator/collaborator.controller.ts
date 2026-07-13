import type { Request, Response } from "express";
import type {
	CreateCollaboratorType,
	UpdateCollaboratorType,
} from "./collaborator.schema";
import {
	addCollaboratorService,
	getCollaboratorsService,
	removeCollaboratorService,
	updateCollaboratorService,
} from "./collaborator.service";

class CollaboratorController {
	public getCollaborators = async (req: Request, res: Response) => {
		const user = req.decoded_user!;
		const { eventId } = req.params;
		const serviceResponse = await getCollaboratorsService(
			eventId as string,
			user.id,
		);
		return res.status(serviceResponse.statusCode).send(serviceResponse);
	};

	public addCollaborator = async (req: Request, res: Response) => {
		const user = req.decoded_user!;
		const { eventId } = req.params;
		const data = req.body as CreateCollaboratorType;
		const serviceResponse = await addCollaboratorService(
			eventId as string,
			user.id,
			data,
		);
		return res.status(serviceResponse.statusCode).send(serviceResponse);
	};

	public updateCollaborator = async (req: Request, res: Response) => {
		const user = req.decoded_user!;
		const { eventId, userId } = req.params;
		const data = req.body as UpdateCollaboratorType;
		const serviceResponse = await updateCollaboratorService(
			eventId as string,
			user.id,
			Number(userId),
			data,
		);
		return res.status(serviceResponse.statusCode).send(serviceResponse);
	};

	public removeCollaborator = async (req: Request, res: Response) => {
		const user = req.decoded_user!;
		const { eventId, userId } = req.params;
		const serviceResponse = await removeCollaboratorService(
			eventId as string,
			user.id,
			Number(userId),
		);
		return res.status(serviceResponse.statusCode).send(serviceResponse);
	};
}

export const collaboratorController = new CollaboratorController();
