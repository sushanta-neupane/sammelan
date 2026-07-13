import { redirect } from "next/navigation";
import { getCollaborators } from "@/action/collaborator.action";
import { requireEventAccess } from "../_lib/event-access";
import CollaboratorManager from "./_components/CollaboratorManager";

export default async function CollaboratorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: eventId } = await params;
  if (!eventId) redirect("/dashboard");
  await requireEventAccess(eventId, {
    requiredPermission: "canManageCollaborators",
  });

  const result = await getCollaborators(eventId);
  const collaborators = result.success ? result.data || [] : [];

  return (
    <CollaboratorManager
      eventId={eventId}
      initialCollaborators={collaborators}
    />
  );
}
