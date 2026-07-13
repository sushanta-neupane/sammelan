"use client";

import type {
  CollaboratorPermissions,
  CollaboratorType,
} from "@/lib/types/collaborator.types";
import EventWorkspaceStepper, {
  type EventWorkspaceStep,
} from "./EventWorkspaceStepper";

interface EventSidebarProps {
  isOwner: boolean;
  collaborator?: CollaboratorType;
  eventId: string;
  permissions?: CollaboratorPermissions;
}

export default function EventSidebar({
  isOwner,
  eventId,
  collaborator,
  permissions,
}: EventSidebarProps) {
  const steps: EventWorkspaceStep[] = [
    {
      id: "manage",
      label: "Overview",
      description: "Status, summary, and next actions.",
      href: `/events/${eventId}/manage`,
    },
    {
      id: "details",
      label: "Event details",
      description: "Edit the core event information.",
      href: `/events/${eventId}/edit`,
      hidden: !(permissions?.canEditEvent ?? true),
    },
    {
      id: "sub-events",
      label: "Sub-events",
      description: "Manage add-ons, passes, and sessions.",
      href: `/events/${eventId}/sub-events`,
      hidden: !(permissions?.canEditEvent ?? true),
    },
    {
      id: "questions",
      label: "Form questions",
      description: "Build the registration form fields.",
      href: `/events/${eventId}/questions`,
      hidden: !(permissions?.canEditEvent ?? true),
    },
    {
      id: "attendees",
      label: "Attendees",
      description: "View registrations and assignments.",
      href: `/events/${eventId}/attendee`,
      hidden: !(permissions?.canViewRegistrations ?? true),
    },
    {
      id: "payments",
      label: "Payments",
      description: "Track paid and pay-at-event registrations.",
      href: `/events/${eventId}/payments`,
      hidden: !(permissions?.canManageRegistrations ?? true),
    },
    {
      id: "collaborators",
      label: "Collaborators",
      description: "Control who can help operate the event.",
      href: `/events/${eventId}/collaborator`,
      hidden: !(permissions?.canManageCollaborators ?? true),
    },
    {
      id: "checkin",
      label: "Check-in",
      description: "Scan and validate attendee access.",
      href: `/events/${eventId}/checkin`,
      hidden: !(permissions?.canCheckIn ?? true),
    },
    {
      id: "danger",
      label: "Danger zone",
      description: "Delete the event permanently.",
      href: `/events/${eventId}/danger`,
      hidden: !isOwner,
    },
  ];

  return (
    <EventWorkspaceStepper
      badge={collaborator ? collaborator.role : "Organizer"}
      title="Event workspace"
      description="Use the same guided flow for setup and day-of operations."
      steps={steps}
    />
  );
}
