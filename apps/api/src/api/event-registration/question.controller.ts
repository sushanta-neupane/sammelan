import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import type * as questionModel from "./question.model";
import type {
	CreateQuestionType,
	EventIdType,
	QuestionIdType,
} from "./question.schema";
import * as questionServices from "./question.service";

/* ======================================================
   CREATE
====================================================== */

export const CreateQuestionController = async (req: Request, res: Response) => {
	const user = req.decoded_user;
	if (!user) return res.status(StatusCodes.UNAUTHORIZED).send("Unauthorized");

	const { eventId } = req.params as unknown as EventIdType;
	const body = req.body as CreateQuestionType;

	const serviceResponse = await questionServices.createQuestionService(
		user.id,
		eventId,
		body as questionModel.InsertQuestion,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

/* ======================================================
   READ
====================================================== */

export const GetQuestionsController = async (req: Request, res: Response) => {
	const { eventId } = req.params as unknown as EventIdType;
	const serviceResponse =
		await questionServices.getQuestionsByEventService(eventId);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

/* ======================================================
   UPDATE
====================================================== */

export const UpdateQuestionController = async (req: Request, res: Response) => {
	const user = req.decoded_user;
	if (!user) return res.status(StatusCodes.UNAUTHORIZED).send("Unauthorized");

	const { eventId, questionId } = req.params as unknown as EventIdType &
		QuestionIdType;
	const body = req.body as Partial<CreateQuestionType>;

	const serviceResponse = await questionServices.updateQuestionService(
		eventId,
		questionId,
		user.id,
		body as Partial<questionModel.InsertQuestion>,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

/* ======================================================
   DELETE
====================================================== */

export const DeleteQuestionController = async (req: Request, res: Response) => {
	const user = req.decoded_user;
	if (!user) return res.status(StatusCodes.UNAUTHORIZED).send("Unauthorized");

	const { eventId, questionId } = req.params as unknown as EventIdType &
		QuestionIdType;

	const serviceResponse = await questionServices.deleteQuestionService(
		eventId,
		questionId,
		user.id,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};
