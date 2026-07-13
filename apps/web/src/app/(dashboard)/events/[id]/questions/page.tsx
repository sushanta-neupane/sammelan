import { getEventQuestions } from "@/action/event.action";
import { requireEventAccess } from "../_lib/event-access";
import EventQuestionsManager from "./_components/EventQuestionsManager";

export default async function EventQuestionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [{ event }, questionsResponse] = await Promise.all([
    requireEventAccess(id, { requiredPermission: "canEditEvent" }),
    getEventQuestions(id),
  ]);

  const questions = questionsResponse.success
    ? (questionsResponse.data ?? [])
    : [];

  return (
    <EventQuestionsManager
      eventId={id}
      eventTitle={event.title}
      initialQuestions={questions}
    />
  );
}
