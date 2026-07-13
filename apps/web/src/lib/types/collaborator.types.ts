export interface CollaboratorPermissions {
  canViewEvent: boolean;
  canEditEvent: boolean;
  canViewRegistrations: boolean;
  canManageRegistrations: boolean;
  canCheckIn: boolean;
  canViewScanLogs: boolean;
  canManageCollaborators: boolean;
}

export interface CollaboratorType {
  id: string;
  eventId: string;
  userId: number;
  invitedBy: number;
  role: string;
  status: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  permissions: CollaboratorPermissions;
  user: {
    id: number;
    name: string;
    email: string;
    avatarUrl?: string;
  };
}

export interface AddCollaboratorRequest {
  email: string;
  role: string;
  permissions: CollaboratorPermissions;
}

export interface UpdateCollaboratorRequest {
  role?: string;
  permissions?: Partial<CollaboratorPermissions>;
}
