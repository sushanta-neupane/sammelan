import { notFound } from "next/navigation";
import type React from "react";
import { getAllMyEvents, getEventById } from "@/action/event.action";
import EventWorkspaceTabs from "@/components/dashboard/EventWorkspaceTabs";
import type { CollaboratorPermissions } from "@/lib/types/collaborator.types";

const OWNER_PERMISSIONS: CollaboratorPermissions = {
  canViewEvent: true,
  canEditEvent: true,
  canViewRegistrations: true,
  canManageRegistrations: true,
  canCheckIn: true,
  canViewScanLogs: true,
  canManageCollaborators: true,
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

const EventManagementLayout = async ({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) => {
  const { id } = await params;
  const eventResponse = await getEventById(id);

  if (!eventResponse.success || !eventResponse.data) {
    notFound();
  }

  const event = eventResponse.data;
  const myEventResponse = await getAllMyEvents();
  const myEvents = myEventResponse.success ? myEventResponse.data || [] : [];
  const isOwner = myEvents.some((e) => e.id === id);

  const collaborator = event.collaborator;
  const isActiveCollaborator = Boolean(collaborator?.isActive);

  const permissions: CollaboratorPermissions = isOwner
    ? OWNER_PERMISSIONS
    : isActiveCollaborator
      ? (collaborator?.permissions ?? NO_PERMISSIONS)
      : NO_PERMISSIONS;

  const hasManagementAccess = isOwner || isActiveCollaborator;
  const isOnlineEvent = event.meta?.eventType === "online";

  return (
    <div className="flex min-h-[calc(100vh-72px)]">
      {/* Desktop vertical sidebar nav */}
      {hasManagementAccess ? (
        <aside className="hidden w-56 shrink-0 border-r border-slate-200/80 bg-white lg:block">
          <div className="sticky top-18 h-[calc(100vh-72px)] overflow-y-auto py-4">
            <EventWorkspaceTabs
              eventId={id}
              isOwner={isOwner}
              permissions={permissions}
              variant="sidebar"
              eventTitle={event.title}
              isOnline={isOnlineEvent}
            />
          </div>
        </aside>
      ) : null}

      {/* Content area */}
      <div className="min-w-0 flex-1 bg-slate-50">
        {/* Mobile horizontal scrollable tabs */}
        {hasManagementAccess ? (
          <div className="sticky top-18 z-20 border-b border-slate-200/70 bg-white/90 px-4 py-2 backdrop-blur lg:hidden">
            <EventWorkspaceTabs
              eventId={id}
              isOwner={isOwner}
              permissions={permissions}
              variant="tabs"
              isOnline={isOnlineEvent}
            />
          </div>
        ) : null}

        <div className="px-6 py-8">
          <div className="mx-auto w-full max-w-3xl">{children}</div>
        </div>
      </div>
    </div>
  );
};

export default EventManagementLayout;
