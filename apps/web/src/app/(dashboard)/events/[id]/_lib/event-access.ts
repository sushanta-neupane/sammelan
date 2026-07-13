import { notFound } from "next/navigation";
import { getCookiesUser } from "@/action/auth.action";
import { getEventById } from "@/action/event.action";
import type { CollaboratorPermissions } from "@/lib/types/collaborator.types";
import type { EventType } from "@/lib/types/event.types";

type AccessOptions = {
  requireOwner?: boolean;
  requiredPermission?: keyof CollaboratorPermissions;
};

type EventAccessResult = {
  event: EventType;
  currentUserId: number;
  isOwner: boolean;
  isActiveCollaborator: boolean;
  permissions: CollaboratorPermissions;
};

const NO_PERMISSIONS: CollaboratorPermissions = {
  canViewEvent: false,
  canEditEvent: false,
  canViewRegistrations: false,
  canManageRegistrations: false,
  canCheckIn: false,
  canViewScanLogs: false,
  canManageCollaborators: false,
};

const OWNER_PERMISSIONS: CollaboratorPermissions = {
  canViewEvent: true,
  canEditEvent: true,
  canViewRegistrations: true,
  canManageRegistrations: true,
  canCheckIn: true,
  canViewScanLogs: true,
  canManageCollaborators: true,
};

export const requireEventAccess = async (
  eventId: string,
  options: AccessOptions = {},
): Promise<EventAccessResult> => {
  const [response, currentUser] = await Promise.all([
    getEventById(eventId),
    getCookiesUser(),
  ]);

  if (!response.success || !response.data || !currentUser) {
    notFound();
  }

  const event = response.data;
  const isOwner = event.organizerId === currentUser.id;
  const isActiveCollaborator = Boolean(event.collaborator?.isActive);
  const permissions = isOwner
    ? OWNER_PERMISSIONS
    : isActiveCollaborator
      ? (event.collaborator?.permissions ?? NO_PERMISSIONS)
      : NO_PERMISSIONS;

  if (options.requireOwner && !isOwner) {
    notFound();
  }

  if (options.requiredPermission && !permissions[options.requiredPermission]) {
    notFound();
  }

  return {
    event,
    currentUserId: currentUser.id,
    isOwner,
    isActiveCollaborator,
    permissions,
  };
};
