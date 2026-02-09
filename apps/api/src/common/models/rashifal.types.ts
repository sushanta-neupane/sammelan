import type { ZODIAC } from "../constants/global.constants";

export type RashiType = (typeof ZODIAC)[number]["roman"];
export type RashiTypeEnglish = (typeof ZODIAC)[number]["english"];
export type RashifalResponseType = {
	rashifal_last_updated_at: string;
	Yearly: Record<RashiType, RashifalDetailType[]>;
	Weekly: Record<RashiType, RashifalDetailType[]>;
	Monthly: Record<RashiType, RashifalDetailType[]>;
	Daily: Record<RashiType, RashifalDetailType[]>;
};

export type RashifalDetailType = {
	rashi: RashiType;
	date: string;
	start_date: string;
	end_date: string;
	period: "Yearly" | "Daily" | "Monthly" | "Weekly";
	summary: {
		translations: {
			ne: string;
		};
	};
	career: string;
	finance: string;
	health: string;
	relationships: string;
	spiritual_guidance: string;
	remedies: string;
};
