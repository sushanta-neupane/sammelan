"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  type UpdateProfileRequest,
  updateProfileAction,
} from "@/action/profile.action";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { writeCachedUserProfile } from "@/lib/profile-cache";
import type { UserType } from "@/lib/types/auth.types";

export default function ProfileEditForm({ profile }: { profile: UserType }) {
  const router = useRouter();
  const nameId = useId();
  const emailId = useId();
  const avatarId = useId();

  const initialName =
    profile.user.name ??
    profile.user.fullName ??
    profile.user.fullNameDisplay ??
    "";
  const initialAvatarUrl = profile.user.avatarUrl ?? "";

  const [name, setName] = useState(initialName);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(initialName);
    setAvatarFile(null);
  }, [initialName]);

  const avatarPreviewUrl = useMemo(() => {
    if (!avatarFile) return null;
    return URL.createObjectURL(avatarFile);
  }, [avatarFile]);

  useEffect(() => {
    if (!avatarPreviewUrl) return;
    return () => URL.revokeObjectURL(avatarPreviewUrl);
  }, [avatarPreviewUrl]);

  const handleReset = () => {
    setName(initialName);
    setAvatarFile(null);
  };

  const handleSave = async () => {
    const trimmedName = name.trim();
    const payload: UpdateProfileRequest = {
      ...(trimmedName ? { name: trimmedName } : {}),
    };

    setSaving(true);
    try {
      const formData = new FormData();
      if (payload.name) formData.append("name", payload.name);
      if (avatarFile) formData.append("avatar", avatarFile);

      const response = await updateProfileAction(
        avatarFile ? formData : payload,
      );
      if (!response.success) {
        toast.error(response.message || "Failed to update profile");
        return;
      }
      if (response.data?.user) {
        writeCachedUserProfile(response.data.user);
      }
      toast.success("Profile updated!");
      setAvatarFile(null);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Something went wrong",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Avatar card */}
      <Card>
        <CardContent className="flex items-center gap-4 p-6">
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full bg-muted ring-1 ring-border">
            {avatarPreviewUrl || initialAvatarUrl ? (
              <Image
                src={avatarPreviewUrl ?? initialAvatarUrl}
                alt="Avatar"
                fill
                className="object-cover"
                sizes="56px"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm font-bold text-muted-foreground">
                {profile.user.email.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-base font-semibold text-foreground">
              {name.trim() || "Your profile"}
            </p>
            <p className="truncate text-sm text-muted-foreground">
              {profile.user.email}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Name & email */}
      <Card>
        <CardContent className="space-y-5 p-6">
          <div>
            <h3 className="text-base font-display font-semibold text-foreground">
              Basic info
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Update your display name and contact email.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={nameId}>Name</Label>
              <Input
                id={nameId}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor={emailId}>Email</Label>
              <Input
                id={emailId}
                value={profile.user.email}
                disabled
                className="bg-muted/50"
              />
              <p className="text-xs text-muted-foreground">
                Email cannot be changed.
              </p>
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <Button type="button" onClick={handleSave} disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              disabled={saving}
            >
              Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Avatar upload */}
      <Card>
        <CardContent className="space-y-4 p-6">
          <div>
            <h3 className="text-base font-display font-semibold text-foreground">
              Profile image
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Upload a JPG, PNG or WebP image (max 5 MB).
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor={avatarId}>Choose file</Label>
            <Input
              id={avatarId}
              type="file"
              accept="image/*"
              onChange={(e) => setAvatarFile(e.target.files?.[0] ?? null)}
            />
          </div>

          {avatarFile && (
            <div className="flex gap-3 pt-1">
              <Button type="button" onClick={handleSave} disabled={saving}>
                {saving ? "Uploading…" : "Upload image"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAvatarFile(null)}
                disabled={saving}
              >
                Cancel
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
