import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import multer from "multer";
import { ServiceResponse } from "@/common/models/serviceResponse";

type MulterFile = {
	fieldname: string;
	mimetype: string;
};
type MulterFileFilterCallback = (
	error: Error | null,
	acceptFile?: boolean,
) => void;

const authUpload = multer({
	storage: multer.memoryStorage(),
	limits: {
		fileSize: 5 * 1024 * 1024,
		files: 1,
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

export const authUploadMiddleware = authUpload.single("avatar");

export const parseAuthMultipartBody = (
	req: Request,
	_res: Response,
	next: NextFunction,
) => {
	if (!req.is("multipart/form-data")) {
		next();
		return;
	}

	const { name, avatar_url } = req.body;

	req.body = {
		...(typeof name === "string" ? { name } : {}),
		...(typeof avatar_url === "string" ? { avatar_url } : {}),
	};

	next();
};

export const handleAuthUploadError = (res: Response, message: string) => {
	const serviceResponse = ServiceResponse().failure(
		message,
		null,
		StatusCodes.BAD_REQUEST,
	);

	return res.status(serviceResponse.statusCode).send(serviceResponse);
};
