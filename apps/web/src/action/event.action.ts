"use server";

import { revalidatePath } from "next/cache";
import { syncSessionRole } from "@/action/profile.action";
import {
  type ApiResponse,
  fetchWithAuthRetry,
  getCookies,
  myFetch,
} from "@/lib/api";
import END_POINTS from "@/lib/constants/endpoints";
import type { PaginatedData, PaginationParams } from "@/lib/types/api.types";
import type {
  AssignRegistrationSubEventsRequest,
  AttendeeType,
  CreateQuestionRequest,
  EventBadgeExportType,
  EventPaymentType,
  EventRegistrationType,
  EventType,
  Questions,
  RegistrationSubEvent,
  SubEventType,
  UpdateEventStatusRequest,
  UpdateQuestionRequest,
} from "@/lib/types/event.types";

export type RegistrationAnswer = {
  questionId: string;
  answerText?: string | null;
  answerJson?: number | boolean | string[] | null;
};

export type RegisterEventRequest = {
  answers?: RegistrationAnswer[];
  selectedSubEventIds?: string[];
  paymentOption?: "esewa" | "pay_at_event";
};

export type RegisterEventResponse = {
  registration: {
    id: string;
    eventId: string;
    userId: number;
    status: string;
    qrCode?: string | null;
    registeredAt: string;
    createdAt: string;
    updatedAt: string;
  };
  payment?: EventPaymentType | null;
  paymentForm?: {
    action: string;
    fields: Record<string, string>;
  };
  nextAction?: "registered" | "pending_payment" | "redirect_esewa";
};

const withPagination = (url: string, pagination?: PaginationParams) => {
  const params = new URLSearchParams();

  if (pagination?.page) {
    params.set("page", String(pagination.page));
  }

  if (pagination?.limit) {
    params.set("limit", String(pagination.limit));
  }

  if (pagination?.q?.trim()) {
    params.set("q", pagination.q.trim());
  }

  if (pagination?.tag?.trim()) {
    params.set("tag", pagination.tag.trim());
  }

  const query = params.toString();
  return query ? `${url}?${query}` : url;
};

export const createEvent = async (eventData: FormData) => {
  const cookies = await getCookies();
  const response = await myFetch<EventType>(END_POINTS.CREATE_EVENT, {
    method: "POST",
    body: eventData,
    headers: {
      Authorization: `Bearer ${cookies}`,
    },
  });

  // Creating an event may promote the user to organizer; refresh the cookie
  // role so role-based routing (e.g. /events) reflects it immediately.
  if (response.success) {
    await syncSessionRole();
  }

  return response;
};

export const getPublishedEvents = async (pagination?: PaginationParams) => {
  const cookies = await getCookies();
  const response = await myFetch<PaginatedData<EventType>>(
    withPagination(END_POINTS.GET_PUBLISHED_EVENTS, pagination),
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
    },
  );
  return response;
};

export const getFeaturedEvents = async (pagination?: PaginationParams) => {
  const cookies = await getCookies();
  const response = await myFetch<PaginatedData<EventType>>(
    withPagination(END_POINTS.GET_FEATURED_EVENTS, pagination),
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
    },
  );
  return response;
};

export const getUpcomingEvents = async (pagination?: PaginationParams) => {
  const cookies = await getCookies();
  const response = await myFetch<PaginatedData<EventType>>(
    withPagination(END_POINTS.GET_UPCOMING_EVENTS, pagination),
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
    },
  );
  return response;
};

export const getMyEvents = async (pagination?: PaginationParams) => {
  const cookies = await getCookies();
  const response = await myFetch<PaginatedData<EventType>>(
    withPagination(END_POINTS.GET_MY_EVENTS, pagination),
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
    },
  );
  return response;
};

export const getAllMyEvents = async (): Promise<ApiResponse<EventType[]>> => {
  const response = await getMyEvents({ page: 1, limit: 24 });
  return {
    ...response,
    data: response.data?.items ?? [],
  };
};

export const getEventById = async (id: string) => {
  const cookies = await getCookies();
  const response = await myFetch<EventType>(
    `${END_POINTS.GET_EVENT_BY_ID}/${id}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
    },
  );
  return response;
};

export const updateEvent = async (id: string, eventData: FormData) => {
  const cookies = await getCookies();
  const response = await myFetch<EventType>(
    `${END_POINTS.UPDATE_EVENT}/${id}`,
    {
      method: "PATCH",
      body: eventData,
      headers: {
        Authorization: `Bearer ${cookies}`,
      },
    },
  );
  return response;
};

export const updateEventStatus = async (
  id: string,
  statusData: UpdateEventStatusRequest,
) => {
  const cookies = await getCookies();
  const response = await myFetch<EventType>(
    `${END_POINTS.UPDATE_EVENT_STATUS}/${id}/status`,
    {
      method: "PATCH",
      body: JSON.stringify(statusData),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
    },
  );

  // Completing/cancelling (or re-publishing) an event may change the
  // organizer's role; refresh the cookie role so routing stays in sync.
  if (response.success) {
    await syncSessionRole();
  }

  return response;
};

export const deleteEvent = async (id: string) => {
  const cookies = await getCookies();
  const response = await myFetch<void>(`${END_POINTS.DELETE_EVENT}/${id}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cookies}`,
    },
  });

  if (response.success) {
    // Deleting the last live event may demote the organizer back to a user.
    await syncSessionRole();
    revalidatePath("/dashboard");
    revalidatePath("/profile/my-events");
    revalidatePath(`/events/${id}`);
  }

  return response;
};

export const deleteEventAction = async (formData: FormData) => {
  const id = String(formData.get("id") || "");
  if (!id) return;
  await deleteEvent(id);
};

export const registerEventAction = async (
  eventId: string,
  payload: RegisterEventRequest,
) => {
  const cookies = await getCookies();

  const response = await myFetch<RegisterEventResponse>(
    `${END_POINTS.EVENT}/${eventId}/register`,
    {
      method: "POST",
      body: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
    },
  );

  return response;
};

export const getMyRegistrations = async () => {
  const cookies = await getCookies();

  return myFetch<EventRegistrationType[]>(END_POINTS.MY_REGISTRATIONS, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cookies}`,
    },
    cache: "no-store",
  });
};

export const getEventPayments = async (eventId: string) => {
  const cookies = await getCookies();
  return myFetch<EventPaymentType[]>(
    `${END_POINTS.PAYMENTS}/${eventId}/payments`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
    },
  );
};

export const settleOfflinePayment = async (paymentId: string) => {
  const cookies = await getCookies();
  const response = await myFetch<EventPaymentType>(
    `${END_POINTS.PAYMENT_SETTLE}/${paymentId}/settle`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
    },
  );
  if (response.success && response.data?.eventId) {
    revalidatePath(`/events/${response.data.eventId}`);
    revalidatePath(`/events/${response.data.eventId}/payments`);
    revalidatePath(`/events/${response.data.eventId}/attendee`);
    revalidatePath(`/events/${response.data.eventId}/reports`);
  }
  return response;
};

export const getEventQuestions = async (eventId: string) => {
  const cookies = await getCookies();
  return myFetch<Questions[]>(`${END_POINTS.EVENT}/${eventId}/questions`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cookies}`,
    },
  });
};

export const getTicketQrImageDataUrl = async (ticketId: string) => {
  const cookies = await getCookies();

  if (!cookies) {
    return null;
  }

  try {
    const response = await fetchWithAuthRetry(
      `${process.env.API_URL}/ticket/${ticketId}/qr-image`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${cookies}`,
        },
        cache: "no-store",
      },
    );

    if (!response.ok) {
      return null;
    }

    const contentType = response.headers.get("content-type") ?? "image/png";
    const bytes = await response.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");
    return `data:${contentType};base64,${base64}`;
  } catch (error) {
    console.error("Failed to fetch ticket QR image:", error);
    return null;
  }
};

export const getSubEventPassQrImageDataUrl = async (passId: string) => {
  const cookies = await getCookies();

  if (!cookies) {
    return null;
  }

  try {
    const response = await fetchWithAuthRetry(
      `${process.env.API_URL}/sub-event-passes/${passId}/qr-image`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${cookies}`,
        },
        cache: "no-store",
      },
    );

    if (!response.ok) {
      return null;
    }

    const contentType = response.headers.get("content-type") ?? "image/png";
    const bytes = await response.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");
    return `data:${contentType};base64,${base64}`;
  } catch (error) {
    console.error("Failed to fetch sub-event pass QR image:", error);
    return null;
  }
};

export const createQuestion = async (
  eventId: string,
  data: CreateQuestionRequest,
) => {
  const cookies = await getCookies();
  return myFetch<Questions>(`${END_POINTS.EVENT}/${eventId}/questions`, {
    method: "POST",
    body: JSON.stringify(data),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cookies}`,
    },
  });
};

export const updateQuestion = async (
  eventId: string,
  questionId: string,
  data: UpdateQuestionRequest,
) => {
  const cookies = await getCookies();
  return myFetch<Questions>(
    `${END_POINTS.EVENT}/${eventId}/questions/${questionId}`,
    {
      method: "PATCH",
      body: JSON.stringify(data),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
    },
  );
};

export const deleteQuestion = async (eventId: string, questionId: string) => {
  const cookies = await getCookies();
  return myFetch<void>(
    `${END_POINTS.EVENT}/${eventId}/questions/${questionId}`,
    {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
    },
  );
};

export const listAttendee = async (eventId: string) => {
  const cookies = await getCookies();

  return myFetch<AttendeeType[]>(`${END_POINTS.EVENT}/${eventId}/attendee`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cookies}`,
    },
  });
};

export const getEventSubEvents = async (eventId: string) => {
  const cookies = await getCookies();

  return myFetch<SubEventType[]>(
    `${END_POINTS.SUB_EVENTS}/${eventId}/sub-events`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
    },
  );
};

export const getEventBadgeExport = async (eventId: string) => {
  const cookies = await getCookies();

  return myFetch<EventBadgeExportType>(
    `${END_POINTS.EVENT}/${eventId}/badge-export`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
      cache: "no-store",
    },
  );
};

export const createSubEvent = async (
  eventId: string,
  payload: SubEventType,
) => {
  const cookies = await getCookies();

  return myFetch<SubEventType>(
    `${END_POINTS.SUB_EVENTS}/${eventId}/sub-events`,
    {
      method: "POST",
      body: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
    },
  );
};

export const updateSubEvent = async (
  subEventId: string,
  payload: Partial<SubEventType>,
) => {
  const cookies = await getCookies();

  return myFetch<SubEventType>(`${END_POINTS.SUB_EVENT}/${subEventId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cookies}`,
    },
  });
};

export const deactivateSubEvent = async (subEventId: string) => {
  const cookies = await getCookies();

  return myFetch<SubEventType>(`${END_POINTS.SUB_EVENT}/${subEventId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cookies}`,
    },
  });
};

export const assignSubEventsToRegistration = async (
  registrationId: string,
  payload: AssignRegistrationSubEventsRequest,
) => {
  const cookies = await getCookies();

  return myFetch<RegistrationSubEvent[]>(
    `${END_POINTS.REGISTRATION_SUB_EVENTS}/${registrationId}/sub-events`,
    {
      method: "POST",
      body: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
    },
  );
};

export const getRegistrationSubEvents = async (registrationId: string) => {
  const cookies = await getCookies();

  return myFetch<RegistrationSubEvent[]>(
    `${END_POINTS.REGISTRATION_SUB_EVENTS}/${registrationId}/sub-events`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cookies}`,
      },
    },
  );
};
