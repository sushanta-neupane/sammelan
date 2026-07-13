/** biome-ignore-all lint/suspicious/noExplicitAny: <could be anything> */
import type { NextFunction, Request, Response } from "express";

/**
 * Use this wrapper for any controllers
 *
 **/

export const catchAsync = (fn: any) => {
	return async (req: Request, res: Response, next: NextFunction) => {
		try {
			await fn(req, res, next);

			return;
		} catch (err) {
			return next(err);
		}
	};
};

/**
 * Use this wrapper for the controller having uploadFile middleware
 *
 **/

export const catchAsyncFile = (fn: any) => {
	return async (req: Request, res: Response, next: NextFunction) => {
		try {
			await fn(req, res, next);

			return;
		} catch (err) {
			return next(err);
		}
		//  finally {
		//   if (req.uploadDir) {
		//     await deleteFolder(req.uploadDir || '', false);
		//   }
		// }
	};
};
