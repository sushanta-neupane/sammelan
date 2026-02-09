import type { RashiType } from "../models/rashifal.types";

export const ZODIAC = [
	{
		english: "Aries",
		nepali: "मेष",
		roman: "mesha",
		syllables: "चु, चे, चो, ला, लि, लु, ले, लो, अ",
	},
	{
		english: "Taurus",
		nepali: "वृष",
		roman: "vrishabha",
		syllables: "ई, उ, ए, ओ, वा, वी, वु, वे, वो",
	},
	{
		english: "Gemini",
		nepali: "मिथुन",
		roman: "mithuna",
		syllables: "का, की, कु, घ, ङ, छ, के, को, ह",
	},
	{
		english: "Cancer",
		nepali: "कर्कट",
		roman: "karka",
		syllables: "हि, हू, हे, हो, डा, डी, डु, डे, डो",
	},
	{
		english: "Leo",
		nepali: "सिंह",
		roman: "simha",
		syllables: "मा, मी, मू, मे, मो, टा, टी, टू, टे",
	},
	{
		english: "Virgo",
		nepali: "कन्या",
		roman: "kanya",
		syllables: "टो, पा, पी, पू, ष, ण, ठ, पे, पो",
	},
	{
		english: "Libra",
		nepali: "तुला",
		roman: "tula",
		syllables: "रा, री, रू, रे, रो, ता, ती, तू, ते",
	},
	{
		english: "Scorpio",
		nepali: "वृश्चिक",
		roman: "vrischika",
		syllables: "तो, ना, नी, नू, ने, नो, या, यी, यू",
	},
	{
		english: "Sagittarius",
		nepali: "धनु",
		roman: "dhanu",
		syllables: "ये, यो, भा, भी, भू, धा, फा, ढा, भे",
	},
	{
		english: "Capricorn",
		nepali: "मकर",
		roman: "makara",
		syllables: "भो, जा, जी, खी, खू, खे, खो, गा, गी",
	},
	{
		english: "Aquarius",
		nepali: "कुम्भ",
		roman: "kumbha",
		syllables: "गु, गे, गो, सा, सी, सू, से, सो, दा",
	},
	{
		english: "Pisces",
		nepali: "मीन",
		roman: "meena",
		syllables: "दि, दू, थ, झ, ञ, दे, दो, चा, ची",
	},
] as const;
export function englishToRoman(english: string): RashiType {
	return ZODIAC.find((z) => z.english.toLowerCase() === english.toLowerCase())?.roman ?? "mesha";
}
