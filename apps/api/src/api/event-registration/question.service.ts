import { StatusCodes } from "http-status-codes";
import { ServiceResponse } from "@/common/models/serviceResponse";
import * as questionModel from "./question.model";
import { findEventById as findEventInRegistration } from "./registration.model";

/* ======================================================
   CREATE QUESTION
====================================================== */

export const createQuestionService = async (
	organizerId: number,
	eventId: string,
	data: questionModel.InsertQuestion,
) => {
	try {
		const event = await findEventInRegistration(eventId);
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

		const [question] = await questionModel.insertQuestion({
			...data,
			eventId,
		});

		return ServiceResponse().success(
			"Question created successfully",
			question,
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

/* ======================================================
   READ QUESTIONS
====================================================== */

export const getQuestionsByEventService = async (eventId: string) => {
	try {
		const questions = await questionModel.findQuestionsByEvent(eventId);
		return ServiceResponse().success(
			"Questions fetched successfully",
			questions,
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

/* ======================================================
   UPDATE QUESTION
====================================================== */

export const updateQuestionService = async (
	eventId: string,
	questionId: string,
	organizerId: number,
	data: Partial<questionModel.InsertQuestion>,
) => {
	try {
		const question = await questionModel.findQuestionById(questionId);
		if (!question) {
			return ServiceResponse().failure(
				"Question not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		if (question.eventId !== eventId) {
			return ServiceResponse().failure(
				"Invalid event ID for this question",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		const event = await findEventInRegistration(eventId);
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

		const [updated] = await questionModel.updateQuestion(questionId, data);
		return ServiceResponse().success(
			"Question updated successfully",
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

/* ======================================================
   DELETE QUESTION
====================================================== */

export const deleteQuestionService = async (
	eventId: string,
	questionId: string,
	organizerId: number,
) => {
	try {
		const question = await questionModel.findQuestionById(questionId);
		if (!question) {
			return ServiceResponse().failure(
				"Question not found",
				null,
				StatusCodes.NOT_FOUND,
			);
		}

		if (question.eventId !== eventId) {
			return ServiceResponse().failure(
				"Invalid event ID for this question",
				null,
				StatusCodes.BAD_REQUEST,
			);
		}

		const event = await findEventInRegistration(eventId);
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

		await questionModel.deleteQuestion(questionId);
		return ServiceResponse().success(
			"Question deleted successfully",
			null,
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
