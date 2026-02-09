import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { Router } from "express";
import z from "zod";
import { createApiResponse } from "@/api-docs/openAPIResponseBuilders";
import { validateRequest } from "@/common/utils/httpHandlers";
import { JsonToImageController, RashifalImageController } from "./exporter.controller";
import { ImageConvertRequestSchema, RashifalImageSchema } from "./exporter.model";

export const exporterRegistry = new OpenAPIRegistry();
export const exporterRouter: Router = Router();
exporterRegistry.registerPath({
	method: "post",
	path: "/api/exporter/json-to-image",
	tags: ["Json to Image"],
	request: {
		body: {
			description: "JSON object to convert to image",
			required: true,
			content: {
				"application/json": { schema: ImageConvertRequestSchema.pick({ body: true }) },
			},
		},
	},
	responses: createApiResponse(z.null(), "Success"),
});

exporterRegistry.registerPath({
	method: "get",
	path: "/api/exporter/rashifal_image",
	tags: ["Rashifal Image"],

	responses: createApiResponse(z.null(), "Success"),
});

// routes
exporterRouter.post("/json-to-image", validateRequest(ImageConvertRequestSchema), JsonToImageController);
exporterRouter.get("/rashifal_image", validateRequest(RashifalImageSchema), RashifalImageController);
