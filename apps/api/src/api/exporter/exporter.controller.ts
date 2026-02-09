import type { Request, Response } from "express";
import type { RashiTypeEnglish } from "@/common/models/rashifal.types";
import * as exporterServices from "./exporter.service";

export const JsonToImageController = async (req: Request, res: Response) => {
	const { body } = req;
	const serviceResponse = await exporterServices.JsonToImage(body);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};

export const RashifalImageController = async (req: Request, res: Response) => {
	const query = req.query.horoscope as RashiTypeEnglish;
	const serviceResponse = await exporterServices.GenerateRashifalImage(query);
	return res.status(serviceResponse.statusCode).send(serviceResponse);
};
