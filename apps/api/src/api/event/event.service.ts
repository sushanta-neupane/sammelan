import { ServiceResponse } from "@/common/models/serviceResponse";
import { StatusCodes } from "http-status-codes";
import {
  insertEvent,
  findEventById,
  findEventsByOrganizer,
  findPublishedEvents,
  findUpcomingEvents,
  updateEvent,
  updateEventStatus,
  deactivateEvent,
} from "./event.model";


/* ======================================================
   CREATE EVENT
====================================================== */

export const createEventService = async (
  organizerId: number,
  data: {
    title: string;
    description?: string;
    location?: string;
    startAt: Date;
    endAt: Date;
    thumbnail?: string;
    coverImage?: string;
    meta?: {
      tags?: string[];
      seoTitle?: string;
      seoDescription?: string;
    };
  }
) => {
  try {
    if (data.endAt <= data.startAt) {
      return ServiceResponse().failure(
        "End date must be after start date",
        null,
        StatusCodes.BAD_REQUEST
      );
    }

    const event = await insertEvent({
      ...data,
      organizerId,
      status: "draft",
      isActive: true,
    });

    return ServiceResponse().success(
      "Event created successfully",
      event[0],
      StatusCodes.CREATED
    );
  } catch (err: any) {
    return ServiceResponse().failure(
      err.message,
      null,
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

/* ======================================================
   GET EVENT BY ID
====================================================== */

export const getEventByIdService = async (id: string) => {
  try {
    const event = await findEventById(id);

    if (!event) {
      return ServiceResponse().failure(
        "Event not found",
        null,
        StatusCodes.NOT_FOUND
      );
    }

    return ServiceResponse().success(
      "Event fetched successfully",
      event,
      StatusCodes.OK
    );
  } catch (err: any) {
    return ServiceResponse().failure(
      err.message,
      null,
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

/* ======================================================
   GET ORGANIZER EVENTS
====================================================== */

export const getMyEventsService = async (organizerId: number) => {
  try {
    const events = await findEventsByOrganizer(organizerId);

    return ServiceResponse().success(
      "Events fetched successfully",
      events,
      StatusCodes.OK
    );
  } catch (err: any) {
    return ServiceResponse().failure(
      err.message,
      null,
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

/* ======================================================
   GET PUBLIC EVENTS
====================================================== */

export const getPublishedEventsService = async () => {
  try {
    const events = await findPublishedEvents();

    return ServiceResponse().success(
      "Published events fetched successfully",
      events,
      StatusCodes.OK
    );
  } catch (err: any) {
    return ServiceResponse().failure(
      err.message,
      null,
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

export const getUpcomingEventsService = async () => {
  try {
    const events = await findUpcomingEvents();

    return ServiceResponse().success(
      "Upcoming events fetched successfully",
      events,
      StatusCodes.OK
    );
  } catch (err: any) {
    return ServiceResponse().failure(
      err.message,
      null,
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

/* ======================================================
   UPDATE EVENT
====================================================== */

export const updateEventService = async (
  eventId: string,
  organizerId: number,
  data: any
) => {
  try {
    const existing = await findEventById(eventId);

    if (!existing) {
      return ServiceResponse().failure(
        "Event not found",
        null,
        StatusCodes.NOT_FOUND
      );
    }

    if (existing.organizerId !== organizerId) {
      return ServiceResponse().failure(
        "Unauthorized",
        null,
        StatusCodes.FORBIDDEN
      );
    }

    const updated = await updateEvent(eventId, data);

    return ServiceResponse().success(
      "Event updated successfully",
      updated[0],
      StatusCodes.OK
    );
  } catch (err: any) {
    return ServiceResponse().failure(
      err.message,
      null,
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

/* ======================================================
   UPDATE STATUS
====================================================== */

export const updateEventStatusService = async (
  eventId: string,
  organizerId: number,
  status: "draft" | "published" | "cancelled" | "completed"
) => {
  try {
    const existing = await findEventById(eventId);

    if (!existing) {
      return ServiceResponse().failure(
        "Event not found",
        null,
        StatusCodes.NOT_FOUND
      );
    }

    if (existing.organizerId !== organizerId) {
      return ServiceResponse().failure(
        "Unauthorized",
        null,
        StatusCodes.FORBIDDEN
      );
    }

    const updated = await updateEventStatus(eventId, status);

    return ServiceResponse().success(
      "Event status updated successfully",
      updated[0],
      StatusCodes.OK
    );
  } catch (err: any) {
    return ServiceResponse().failure(
      err.message,
      null,
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};

/* ======================================================
   DELETE (SOFT)
====================================================== */

export const deleteEventService = async (
  eventId: string,
  organizerId: number
) => {
  try {
    const existing = await findEventById(eventId);

    if (!existing) {
      return ServiceResponse().failure(
        "Event not found",
        null,
        StatusCodes.NOT_FOUND
      );
    }

    if (existing.organizerId !== organizerId) {
      return ServiceResponse().failure(
        "Unauthorized",
        null,
        StatusCodes.FORBIDDEN
      );
    }

    await deactivateEvent(eventId);

    return ServiceResponse().success(
      "Event deleted successfully",
      null,
      StatusCodes.OK
    );
  } catch (err: any) {
    return ServiceResponse().failure(
      err.message,
      null,
      StatusCodes.INTERNAL_SERVER_ERROR
    );
  }
};