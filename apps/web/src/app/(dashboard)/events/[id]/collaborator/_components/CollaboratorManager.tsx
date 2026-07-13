"use client";

import {
  Check,
  Loader2,
  Mail,
  Plus,
  Settings2,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import {
  addCollaborator,
  deleteCollaborator,
  updateCollaborator,
} from "@/action/collaborator.action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  CollaboratorPermissions,
  CollaboratorType,
} from "@/lib/types/collaborator.types";
import { cn } from "@/lib/utils";

interface CollaboratorManagerProps {
  eventId: string;
  initialCollaborators: CollaboratorType[];
}

const DEFAULT_PERMISSIONS: CollaboratorPermissions = {
  canViewEvent: true,
  canEditEvent: false,
  canViewRegistrations: false,
  canManageRegistrations: false,
  canCheckIn: false,
  canViewScanLogs: false,
  canManageCollaborators: false,
};

const ROLE_CONFIG: Record<
  string,
  { label: string; permissions: CollaboratorPermissions }
> = {
  manager: {
    label: "Manager",
    permissions: {
      canViewEvent: true,
      canEditEvent: true,
      canViewRegistrations: true,
      canManageRegistrations: true,
      canCheckIn: true,
      canViewScanLogs: true,
      canManageCollaborators: true,
    },
  },
  checkin_staff: {
    label: "Check-in Staff",
    permissions: {
      canViewEvent: true,
      canEditEvent: false,
      canViewRegistrations: false,
      canManageRegistrations: false,
      canCheckIn: true,
      canViewScanLogs: true,
      canManageCollaborators: false,
    },
  },
  viewer: {
    label: "Viewer",
    permissions: {
      canViewEvent: true,
      canEditEvent: false,
      canViewRegistrations: false,
      canManageRegistrations: false,
      canCheckIn: false,
      canViewScanLogs: false,
      canManageCollaborators: false,
    },
  },
};

const PERMISSION_LABELS: Record<keyof CollaboratorPermissions, string> = {
  canViewEvent: "View event",
  canEditEvent: "Edit event",
  canViewRegistrations: "View registrations",
  canManageRegistrations: "Manage registrations",
  canCheckIn: "Check in attendees",
  canViewScanLogs: "View scan logs",
  canManageCollaborators: "Manage collaborators",
};

export default function CollaboratorManager({
  eventId,
  initialCollaborators,
}: CollaboratorManagerProps) {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCollaborator, setEditingCollaborator] =
    useState<CollaboratorType | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("viewer");
  const [permissions, setPermissions] =
    useState<CollaboratorPermissions>(DEFAULT_PERMISSIONS);

  const isModalOpen = isAddModalOpen || !!editingCollaborator;

  const closeModal = () => {
    setIsAddModalOpen(false);
    setEditingCollaborator(null);
    setFormError(null);
    resetForm();
  };

  const handleAddCollaborator = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setFormError(null);
    try {
      const res = await addCollaborator(eventId, { email, role, permissions });
      if (res.success) {
        closeModal();
      } else {
        setFormError(res.message || "Failed to add collaborator.");
      }
    } catch {
      setFormError("An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateCollaborator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCollaborator) return;
    setIsLoading(true);
    setFormError(null);
    try {
      const res = await updateCollaborator(
        eventId,
        editingCollaborator.userId.toString(),
        { role, permissions },
      );
      if (res.success) {
        closeModal();
      } else {
        setFormError(res.message || "Failed to update collaborator.");
      }
    } catch {
      setFormError("An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setEmail("");
    setRole("viewer");
    setPermissions(DEFAULT_PERMISSIONS);
  };

  const handleEditClick = (col: CollaboratorType) => {
    setEditingCollaborator(col);
    setEmail(col.user.email);
    setRole(col.role);
    setPermissions(col.permissions);
  };

  const handleDelete = async (userId: string) => {
    try {
      const res = await deleteCollaborator(eventId, userId);
      if (!res.success) {
        // Silently fail — ideally would show a toast
        console.error(res.message);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const togglePermission = (key: keyof CollaboratorPermissions) => {
    setPermissions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <>
      {/* Page header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
            Collaborators
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage team permissions and access.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            resetForm();
            setIsAddModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Invite member
        </Button>
      </div>

      {/* Collaborator list */}
      {initialCollaborators.length === 0 ? (
        <div className="rounded-xl border border-border bg-background p-12 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <ShieldCheck className="h-6 w-6 text-primary" />
          </div>
          <h3 className="font-display text-base font-semibold text-foreground">
            No collaborators yet
          </h3>
          <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">
            Invite your team to help manage check-ins, registrations, and event
            details.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-background shadow-sm">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Member
                </th>
                <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Role
                </th>
                <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Status
                </th>
                <th className="px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {initialCollaborators.map((col) => (
                <tr
                  key={col.id}
                  className="hover:bg-muted/20 transition-colors"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full bg-muted ring-1 ring-border">
                        <Image
                          src={col.user.avatarUrl || "/avatar.png"}
                          alt={col.user.name || "User"}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {col.user.name || "Pending invite"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {col.user.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                      {ROLE_CONFIG[col.role]?.label ?? col.role}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium",
                        col.status === "active"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700",
                      )}
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          col.status === "active"
                            ? "bg-emerald-500"
                            : "bg-amber-500",
                        )}
                      />
                      {col.status === "active" ? "Active" : "Pending"}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleEditClick(col)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        title="Edit permissions"
                      >
                        <Settings2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          col.id && handleDelete(col.userId.toString())
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                        title="Remove collaborator"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-border bg-background shadow-xl">
            {/* Modal header */}
            <div className="flex shrink-0 items-center justify-between border-b border-border px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                  {editingCollaborator ? (
                    <Settings2 className="h-4 w-4 text-primary" />
                  ) : (
                    <UserPlus className="h-4 w-4 text-primary" />
                  )}
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-foreground">
                    {editingCollaborator ? "Edit permissions" : "Invite member"}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {editingCollaborator
                      ? `Updating access for ${editingCollaborator.user.name || editingCollaborator.user.email}`
                      : "Add a new collaborator to your team"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal body */}
            <div className="flex-1 overflow-y-auto">
              <form
                onSubmit={
                  editingCollaborator
                    ? handleUpdateCollaborator
                    : handleAddCollaborator
                }
                className="space-y-5 p-6"
              >
                {/* Email + Role */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="collab-email">Email address</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="collab-email"
                        type="email"
                        required
                        disabled={!!editingCollaborator}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="team@example.com"
                        className="pl-9"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Role</Label>
                    <Select
                      value={role}
                      onValueChange={(val) => {
                        setRole(val);
                        if (ROLE_CONFIG[val]) {
                          setPermissions(ROLE_CONFIG[val].permissions);
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(ROLE_CONFIG).map(([key, config]) => (
                          <SelectItem key={key} value={key}>
                            {config.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Permissions */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Label>Permissions</Label>
                    <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-primary">
                      Fine-grained
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Override the role defaults by toggling individual
                    permissions.
                  </p>
                  <div className="divide-y divide-border overflow-hidden rounded-lg border border-border">
                    {(
                      Object.entries(permissions) as [
                        keyof CollaboratorPermissions,
                        boolean,
                      ][]
                    ).map(([key, value]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => togglePermission(key)}
                        className="flex w-full items-center justify-between px-4 py-3 text-sm transition-colors hover:bg-muted/50"
                      >
                        <span
                          className={cn(
                            value
                              ? "font-medium text-foreground"
                              : "text-muted-foreground",
                          )}
                        >
                          {PERMISSION_LABELS[key]}
                        </span>
                        <div
                          className={cn(
                            "flex h-4 w-4 items-center justify-center rounded border-2 transition-colors",
                            value
                              ? "border-primary bg-primary"
                              : "border-border",
                          )}
                        >
                          {value ? (
                            <Check
                              className="h-2.5 w-2.5 text-primary-foreground"
                              strokeWidth={3}
                            />
                          ) : null}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Error */}
                {formError ? (
                  <p className="text-sm text-destructive">{formError}</p>
                ) : null}

                {/* Actions */}
                <div className="flex gap-3 pt-1">
                  <Button type="submit" disabled={isLoading} className="flex-1">
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null}
                    {editingCollaborator
                      ? "Update permissions"
                      : "Send invitation"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={closeModal}
                    disabled={isLoading}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
