import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import multer from "multer";
import { ServiceResponse } from "@/common/models/serviceResponse";

const INVALID_JSON_SENTINEL = Symbol("invalid-json");
type MulterFile = {
	fieldname: string;
	mimetype: string;
};
type MulterFileFilterCallback = (
	error: Error | null,
	acceptFile?: boolean,
) => void;

const eventUpload = multer({
	storage: multer.memoryStorage(),
	limits: {
		fileSize: 5 * 1024 * 1024,
		files: 2,
	},
	fileFilter: (
		_req: Request,
		file: MulterFile,
		cb: MulterFileFilterCallback,
	) => {
		if (file.mimetype.startsWith("image/")) {
			cb(null, true);
			return;
		}

		cb(new Error(`${file.fieldname} must be an image file`));
	},
});

export const eventUploadMiddleware = eventUpload.fields([
	{ name: "thumbnail", maxCount: 1 },
	{ name: "coverImage", maxCount: 1 },
]);

const parseJsonField = (
	value: unknown,
	fieldName: string,
	res: Response,
): unknown | typeof INVALID_JSON_SENTINEL => {
	if (typeof value !== "string" || value.trim() === "") {
		return value;
	}

	try {
		return JSON.parse(value);
	} catch {
		const serviceResponse = ServiceResponse().failure(
			`Invalid input: body.${fieldName} must be valid JSON`,
			null,
			StatusCodes.BAD_REQUEST,
		);
		res.status(serviceResponse.statusCode).send(serviceResponse);
		return INVALID_JSON_SENTINEL;
	}
};

export const parseEventMultipartBody = (
	req: Request,
	res: Response,
	next: NextFunction,
) => {
	if (!req.is("multipart/form-data")) {
		next();
		return;
	}

	for (const fieldName of ["meta", "questions", "subEvents"] as const) {
		const parsed = parseJsonField(req.body[fieldName], fieldName, res);
		if (parsed === INVALID_JSON_SENTINEL) {
			return;
		}
		req.body[fieldName] = parsed;
	}

	next();
};
