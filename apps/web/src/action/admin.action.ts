"use server";

import { revalidatePath } from "next/cache";
import { getCookies, myFetch } from "@/lib/api";
import END_POINTS from "@/lib/constants/endpoints";
import type { EventType } from "@/lib/types/event.types";

export type AdminUserRow = {
  id: number;
  email: string;
  provider: string;
  role: string;
  name: string | null;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
  lastLogin: string | null;
  isVerified: boolean;
  isActive: boolean;
};

export type AdminEventRow = {
  event: EventType & {
    organizerId: number;
    status: "draft" | "published" | "cancelled" | "completed";
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
  };
  organizer?: {
    id: number | null;
    email: string | null;
    name: string | null;
  } | null;
  revenue?: {
    grossRevenue: number;
    platformCommissionRate: number;
    platformCommission: number;
    netRevenue: number;
    completedPayments: number;
  };
};

export const getAdminUsers = async () => {
  const token = await getCookies();
  return myFetch<AdminUserRow[]>(END_POINTS.ADMIN_USERS, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
};

export const setUserActive = async (userId: number, isActive: boolean) => {
  const token = await getCookies();
  const response = await myFetch<AdminUserRow>(
    `${END_POINTS.ADMIN_USER_ACTIVE}/${userId}/active`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ isActive }),
    },
  );

  if (response.success) revalidatePath("/admin");
  return response;
};

export const setUserActiveAction = async (formData: FormData) => {
  const idRaw = formData.get("id");
  const activeRaw = formData.get("isActive");
  const userId = Number(idRaw);
  const isActive = String(activeRaw) === "true";
  if (!Number.isFinite(userId)) return;
  await setUserActive(userId, isActive);
};

export const getAdminEvents = async () => {
  const token = await getCookies();
  return myFetch<AdminEventRow[]>(END_POINTS.ADMIN_EVENTS, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
};

export const setEventActive = async (eventId: string, isActive: boolean) => {
  const token = await getCookies();
  const response = await myFetch<AdminEventRow["event"]>(
    `${END_POINTS.ADMIN_EVENT_ACTIVE}/${eventId}/active`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ isActive }),
    },
  );

  if (response.success) revalidatePath("/admin");
  return response;
};

export const setEventActiveAction = async (formData: FormData) => {
  const idRaw = formData.get("id");
  const activeRaw = formData.get("isActive");
  const eventId = String(idRaw || "");
  const isActive = String(activeRaw) === "true";
  if (!eventId) return;
  await setEventActive(eventId, isActive);
};
