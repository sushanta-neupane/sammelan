"use server";

import { getCookies, myFetch } from "@/lib/api";
import END_POINTS from "@/lib/constants/endpoints";
import type { ScanSubEventPassResponse } from "@/lib/types/event.types";

export interface CheckInResponse {
  id?: string;
  outcome?: "checked_in" | "payment_pending";
  ticketId?: string;
  registrationId?: string;
  eventId?: string;
  ticketType?: string | null;
  ticketCode?: string | null;
  attendeeName?: string | null;
  attendeeEmail?: string | null;
  status?: string | null;
  checkInStatus?: string | null;
  scanCount?: number;
  checkedInAt?: string | null;
  lastScannedAt?: string | null;
  qrToken?: string;
  registration?: {
    id: string;
    userId: number;
    userName?: string | null;
    userEmail?: string | null;
    status: string;
  };
  payment?: {
    id?: string;
    method: "esewa" | "pay_at_event";
    status: "initiated" | "pending" | "completed" | "failed" | "cancelled";
    amount: number;
  };
  createdAt?: string;
  updatedAt?: string;
}

export const checkInTicket = async (
  qrToken: string,
  eventId?: string,
  confirmPayment?: boolean,
) => {
  const cookies = await getCookies();
  const response = await myFetch<CheckInResponse>(END_POINTS.CHECK_IN, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cookies}`,
    },
    body: JSON.stringify({ qrToken, eventId, confirmPayment }),
  });

  return response;
};

export const scanSubEventPass = async (
  qrToken: string,
  expectedSubEventId?: string,
) => {
  const cookies = await getCookies();
  return myFetch<ScanSubEventPassResponse>(END_POINTS.SUB_EVENT_SCAN, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cookies}`,
    },
    body: JSON.stringify({ qrToken, expectedSubEventId }),
  });
};
