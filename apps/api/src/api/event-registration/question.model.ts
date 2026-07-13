import { asc, eq } from "drizzle-orm";
import { db, eventRegistrationQuestions } from "@/db";

export type InsertQuestion = typeof eventRegistrationQuestions.$inferInsert;
export type SelectQuestion = typeof eventRegistrationQuestions.$inferSelect;

/* ======================================================
   CREATE
====================================================== */

export const insertQuestion = async (data: InsertQuestion) => {
	return db.insert(eventRegistrationQuestions).values(data).returning();
};

/* ======================================================
   READ
====================================================== */

export const findQuestionsByEvent = async (eventId: string) => {
	return db
		.select()
		.from(eventRegistrationQuestions)
		.where(eq(eventRegistrationQuestions.eventId, eventId))
		.orderBy(asc(eventRegistrationQuestions.sortOrder));
};

export const findQuestionById = async (id: string) => {
	const result = await db
		.select()
		.from(eventRegistrationQuestions)
		.where(eq(eventRegistrationQuestions.id, id))
		.limit(1);

	return result[0] || null;
};

/* ======================================================
   UPDATE
====================================================== */

export const updateQuestion = async (
	id: string,
	data: Partial<InsertQuestion>,
) => {
	return db
		.update(eventRegistrationQuestions)
		.set({
			...data,
			updatedAt: new Date(),
		})
		.where(eq(eventRegistrationQuestions.id, id))
		.returning();
};

/* ======================================================
   DELETE
====================================================== */

export const deleteQuestion = async (id: string) => {
	return db
		.delete(eventRegistrationQuestions)
		.where(eq(eventRegistrationQuestions.id, id))
		.returning();
};
