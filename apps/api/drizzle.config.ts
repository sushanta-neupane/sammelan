import { defineConfig } from "drizzle-kit";
import { env } from "@/common/utils/envConfig";

export default defineConfig({
	dialect: "postgresql",
	schema: "./src/db/schema/eventsystem.ts",
	out: "./drizzle",
	dbCredentials: {
		url: env.DATABASE_URL!,
	},
});
