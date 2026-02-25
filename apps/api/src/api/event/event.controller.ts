import type { Request, Response } from "express";
import * as eventServices from "./event.service";
import { CreateEventType, UpdateEventType, UpdateEventStatusType } from "./event.schema";

/* ======================================================
   CREATE
====================================================== */

export const CreateEventController = async (req: Request, res: Response) => {
  const user = req.decoded_user!;
  const body = req.body as CreateEventType;
  
  // Convert string dates to Date objects
  const data = {
    ...body,
    startAt: new Date(body.startAt),
    endAt: new Date(body.endAt),
  };

  const serviceResponse = await eventServices.createEventService(user.id, data);
  return res.status(serviceResponse.statusCode).send(serviceResponse);
};

/* ======================================================
   READ
====================================================== */

export const GetEventByIdController = async (req: Request, res: Response) => {
  const { id } = req.params;
  const serviceResponse = await eventServices.getEventByIdService(id as string);
  return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const GetMyEventsController = async (req: Request, res: Response) => {
  const user = req.decoded_user!;
  const serviceResponse = await eventServices.getMyEventsService(user.id);
  return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const GetPublishedEventsController = async (_req: Request, res: Response) => {
  const serviceResponse = await eventServices.getPublishedEventsService();
  return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const GetUpcomingEventsController = async (_req: Request, res: Response) => {
  const serviceResponse = await eventServices.getUpcomingEventsService();
  return res.status(serviceResponse.statusCode).send(serviceResponse);
};

/* ======================================================
   UPDATE
====================================================== */

export const UpdateEventController = async (req: Request, res: Response) => {
  const user = req.decoded_user!;
  const { id } = req.params;
  const body = req.body as UpdateEventType;

  const data = {
    ...body,
    startAt: body.startAt ? new Date(body.startAt) : undefined,
    endAt: body.endAt ? new Date(body.endAt) : undefined,
  };

  const serviceResponse = await eventServices.updateEventService(id as string, user.id, data);
  return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const UpdateEventStatusController = async (req: Request, res: Response) => {
  const user = req.decoded_user!;
  const { id } = req.params;
  const { status } = req.body as UpdateEventStatusType;

  const serviceResponse = await eventServices.updateEventStatusService(id as string, user.id, status);
  return res.status(serviceResponse.statusCode).send(serviceResponse);
};

/* ======================================================
   DELETE
====================================================== */

export const DeleteEventController = async (req: Request, res: Response) => {
  const user = req.decoded_user!;
  const { id } = req.params;

  const serviceResponse = await eventServices.deleteEventService(id as string, user.id);
  return res.status(serviceResponse.statusCode).send(serviceResponse);
};
