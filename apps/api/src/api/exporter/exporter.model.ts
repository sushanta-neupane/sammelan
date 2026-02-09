import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { ZODIAC } from "@/common/constants/global.constants";
import { BodySchema, QuerySchema } from "@/common/models/commonSchema";

extendZodWithOpenApi(z);

export const ImageConvertRequestSchema = BodySchema(
	z.object({
		json: z.record(z.unknown()).openapi("Image Converter"),
	}),
);

const RASHI_ENGLISH_NAMES = ZODIAC.map((r) => r.english) as readonly string[];

export const RashifalImageSchema = QuerySchema(
	z.object({
		horoscope: z.enum(RASHI_ENGLISH_NAMES as [string, ...string[]]),
	}),
);

export type JsonType = z.infer<typeof ImageConvertRequestSchema>["body"];
