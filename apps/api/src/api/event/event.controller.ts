import type { Request, Response } from "express";
import { DEFAULT_LIMIT, DEFAULT_PAGE } from "@/common/models/pagination";
import { fileStorageService } from "@/common/storage/file-storage.service";
import type {
	CreateEventType,
	UpdateEventStatusType,
	UpdateEventType,
} from "./event.schema";
import * as eventServices from "./event.service";

type UploadedEventFiles = Partial<
	Record<
		"thumbnail" | "coverImage",
		Array<{ buffer: Buffer; originalname: string; mimetype: string }>
	>
>;

const getUploadedFile = (
	req: Request,
	fieldName: "thumbnail" | "coverImage",
) => {
	const files = (req as Request & { files?: UploadedEventFiles }).files?.[
		fieldName
	];
	return files?.[0];
};

const uploadEventAsset = async (
	req: Request,
	fieldName: "thumbnail" | "coverImage",
	organizerId: number,
) => {
	const file = getUploadedFile(req, fieldName);

	if (!file) {
		return undefined;
	}

	const uploaded = await fileStorageService.uploadFile({
		folder: `events-${organizerId}-${fieldName}`,
		file: {
			buffer: file.buffer,
			filename: file.originalname,
			mimeType: file.mimetype,
		},
	});

	return uploaded.url;
};

/* ======================================================
   CREATE
====================================================== */

export const CreateEventController = async (req: Request, res: Response) => {
	const user = req.decoded_user!;
	const body = req.body as CreateEventType;
	const [thumbnailUrl, coverImageUrl] = await Promise.all([
		uploadEventAsset(req, "thumbnail", user.id),
		uploadEventAsset(req, "coverImage", user.id),
	]);

	const data = {
		title: body.title,
		description: body.description,
		location: body.location,
		startAt: new Date(body.startAt),
		endAt: new Date(body.endAt),
		registrationStartsAt: body.registrationStartsAt
			? new Date(body.registrationStartsAt)
			: undefined,
		registrationEndsAt: body.registrationEndsAt
			? new Date(body.registrationEndsAt)
			: undefined,
		maxAttendees: body.maxAttendees,
		isPaid: body.isPaid ?? false,
		price: body.isPaid ? (body.price ?? 0) : 0,
		thumbnail: thumbnailUrl,
		coverImage: coverImageUrl,
		meta: body.meta,
		status: body.status,
		questions: body.questions,
		subEvents: body.subEvents,
	};

	const serviceResponse = await eventServices.createEventService(user.id, data);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

/* ======================================================
   READ
====================================================== */

export const GetEventByIdController = async (req: Request, res: Response) => {
	const { id } = req.params;
	const user = req.decoded_user;
	const serviceResponse = await eventServices.getEventByIdService(
		id as string,
		user?.id,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const GetMyEventsController = async (req: Request, res: Response) => {
	const user = req.decoded_user!;
	const page = Number(req.query.page ?? DEFAULT_PAGE);
	const limit = Number(req.query.limit ?? DEFAULT_LIMIT);
	const serviceResponse = await eventServices.getMyEventsService(user.id, {
		page,
		limit,
	});
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const GetPublishedEventsController = async (
	req: Request,
	res: Response,
) => {
	const page = Number(req.query.page ?? DEFAULT_PAGE);
	const limit = Number(req.query.limit ?? DEFAULT_LIMIT);
	const q = typeof req.query.q === "string" ? req.query.q : undefined;
	const tag = typeof req.query.tag === "string" ? req.query.tag : undefined;
	const user = req.decoded_user;
	const serviceResponse = await eventServices.getPublishedEventsService(
		{
			page,
			limit,
			q,
			tag,
		},
		user?.id,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const GetFeaturedEventsController = async (
	req: Request,
	res: Response,
) => {
	const page = Number(req.query.page ?? DEFAULT_PAGE);
	const limit = Number(req.query.limit ?? DEFAULT_LIMIT);
	const q = typeof req.query.q === "string" ? req.query.q : undefined;
	const tag = typeof req.query.tag === "string" ? req.query.tag : undefined;
	const user = req.decoded_user;
	const serviceResponse = await eventServices.getFeaturedEventsService(
		{
			page,
			limit,
			q,
			tag,
		},
		user?.id,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const GetNearbyEventsController = async (
	req: Request,
	res: Response,
) => {
	const page = Number(req.query.page ?? DEFAULT_PAGE);
	const limit = Number(req.query.limit ?? DEFAULT_LIMIT);
	const q = typeof req.query.q === "string" ? req.query.q : undefined;
	const tag = typeof req.query.tag === "string" ? req.query.tag : undefined;
	const latitude = Number(req.query.latitude);
	const longitude = Number(req.query.longitude);
	const minRadiusKm = Number(req.query.minRadiusKm ?? 0);
	const radiusKm = Number(req.query.radiusKm ?? 30);
	const user = req.decoded_user;

	const serviceResponse = await eventServices.getNearbyEventsService(
		{
			page,
			limit,
			q,
			tag,
			latitude,
			longitude,
			minRadiusKm,
			radiusKm,
		},
		user?.id,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const GetUpcomingEventsController = async (
	req: Request,
	res: Response,
) => {
	const page = Number(req.query.page ?? DEFAULT_PAGE);
	const limit = Number(req.query.limit ?? DEFAULT_LIMIT);
	const serviceResponse = await eventServices.getUpcomingEventsService({
		page,
		limit,
	});
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const GetAllEventsController = async (_req: Request, res: Response) => {
	const serviceResponse = await eventServices.getAllEventsService();
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const GetAdminEventsController = async (
	_req: Request,
	res: Response,
) => {
	const serviceResponse = await eventServices.getAdminEventsService();
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const SetEventActiveAdminController = async (
	req: Request,
	res: Response,
) => {
	const { id } = req.params;
	const { isActive } = req.body as { isActive: boolean };
	const serviceResponse = await eventServices.setEventActiveAdminService(
		id as string,
		Boolean(isActive),
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const GetEventAttendeesController = async (
	req: Request,
	res: Response,
) => {
	const user = req.decoded_user!;
	const { id } = req.params;
	const serviceResponse = await eventServices.getEventAttendeesService(
		id as string,
		user.id,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const GetEventCheckInSummaryController = async (
	req: Request,
	res: Response,
) => {
	const user = req.decoded_user!;
	const { id } = req.params;
	const serviceResponse = await eventServices.getEventCheckInSummaryService(
		id as string,
		user.id,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const GetEventBadgeExportController = async (
	req: Request,
	res: Response,
) => {
	const user = req.decoded_user!;
	const { id } = req.params;
	const serviceResponse = await eventServices.getEventBadgeExportService(
		id as string,
		user.id,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

/* ======================================================
   UPDATE
====================================================== */

export const UpdateEventController = async (req: Request, res: Response) => {
	const user = req.decoded_user!;
	const { id } = req.params;
	const body = req.body as UpdateEventType;
	const [thumbnailUrl, coverImageUrl] = await Promise.all([
		uploadEventAsset(req, "thumbnail", user.id),
		uploadEventAsset(req, "coverImage", user.id),
	]);

	const data = {
		title: body.title,
		description: body.description,
		location: body.location,
		startAt: body.startAt ? new Date(body.startAt) : undefined,
		endAt: body.endAt ? new Date(body.endAt) : undefined,
		registrationStartsAt: body.registrationStartsAt
			? new Date(body.registrationStartsAt)
			: undefined,
		registrationEndsAt: body.registrationEndsAt
			? new Date(body.registrationEndsAt)
			: undefined,
		maxAttendees: body.maxAttendees,
		isPaid: body.isPaid,
		price:
			body.isPaid === undefined
				? undefined
				: body.isPaid
					? (body.price ?? 0)
					: 0,
		thumbnail: thumbnailUrl,
		coverImage: coverImageUrl,
		meta: body.meta,
		status: body.status,
		questions: body.questions,
		subEvents: body.subEvents,
	};

	const serviceResponse = await eventServices.updateEventService(
		id as string,
		user.id,
		data,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const UpdateEventStatusController = async (
	req: Request,
	res: Response,
) => {
	const user = req.decoded_user!;
	const { id } = req.params;
	const { status } = req.body as UpdateEventStatusType;

	const serviceResponse = await eventServices.updateEventStatusService(
		id as string,
		user.id,
		status,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

/* ======================================================
   DELETE
====================================================== */

export const DeleteEventController = async (req: Request, res: Response) => {
	const user = req.decoded_user!;
	const { id } = req.params;

	const serviceResponse = await eventServices.deleteEventService(
		id as string,
		user.id,
	);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};
