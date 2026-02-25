import { env } from '@/common/utils/envConfig';
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/eventsystem.ts",
  out: "./drizzle",
  dbCredentials: {
    url: env.DATABASE_URL!,
  }
});
