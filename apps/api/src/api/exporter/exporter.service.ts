import fs from "fs/promises";
import { StatusCodes } from "http-status-codes";
import path from "path";
import { createInstance } from "polotno-node";
import { englishToRoman, ZODIAC } from "@/common/constants/global.constants";
import type { DesignTemplate } from "@/common/models/postgenerator.types";
import type { RashifalResponseType, RashiTypeEnglish } from "@/common/models/rashifal.types";
import { ServiceResponse } from "@/common/models/serviceResponse";
import { env } from "@/common/utils/envConfig";
import { fetchApi } from "@/common/utils/fetchClient";
import type { JsonType } from "./exporter.model";

export const JsonToImage = async (data: JsonType) => {
	const instance = await createInstance({
		key: "nFA5H9elEytDyPyvKL7T",
	});

	const json = typeof data.json === "object" ? data.json : JSON.parse(data.json);

	const imageBase64 = await instance.jsonToImageBase64(json);

	if (!imageBase64) {
		return ServiceResponse().failure("Error from polotno", null, StatusCodes.EXPECTATION_FAILED);
	}
	return ServiceResponse().success("Converted Successfully", { imageBase64 }, StatusCodes.OK);
};

export const GenerateRashifalImage = async (englishRashi: RashiTypeEnglish) => {
	const instance = await createInstance({
		key: "nFA5H9elEytDyPyvKL7T",
	});

	// fetch daily rashifal data
	const { data } = await fetchApi<RashifalResponseType>(`${env.CALENDAR_API_URL}/rashifal`);

	// find the rashifal for the requested sign
	const rashifalData = data.Daily[englishToRoman(englishRashi)];

	if (!rashifalData) {
		return ServiceResponse().failure("Rashifal not found for this zodiac", null, StatusCodes.NOT_FOUND);
	}

	// map Roman sign to English name
	const zodiac = ZODIAC.find((z) => z.english === englishRashi);
	if (!zodiac) {
		return ServiceResponse().failure("Invalid zodiac sign", null, StatusCodes.BAD_REQUEST);
	}

	// path to JSON template
	const filePath = path.join(process.cwd(), "json_files", "rashifal.json");

	// read the file
	const fileData = await fs.readFile(filePath, "utf-8");
	const { pages } = JSON.parse(fileData) as DesignTemplate;

	// elements of the first page
	const { children: elements } = pages[0];

	// fields to update
	const fields = [
		{ name: "title", text: zodiac.english },
		{ name: "content", text: rashifalData[0].summary.translations.ne },
	];

	// loop through fields and update elements
	fields.forEach((field) => {
		elements.forEach((el) => {
			if (el.name === field.name) {
				el.text = field.text;
			}
		});
	});

	// generate image
	const imageBase64 = `data:image/png;base64,${await instance.jsonToImageBase64({ pages })}`;
	if (!imageBase64) {
		return ServiceResponse().failure("Error from polotno", null, StatusCodes.EXPECTATION_FAILED);
	}

	return ServiceResponse().success("Converted Successfully", { imageBase64 }, StatusCodes.OK);
};
