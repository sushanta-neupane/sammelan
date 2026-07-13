import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import "tsconfig-paths/register";
import { openAPIRouter } from "@/api-docs/openAPIRouter";
import errorHandler from "@/common/middleware/errorHandler";
import rateLimiter from "@/common/middleware/rateLimiter";
import requestLogger from "@/common/middleware/requestLogger";
import { env } from "@/common/utils/envConfig";
import { logger } from "@/common/utils/logger";
import { router } from "./root.route";

// Logger moved to @/common/utils/logger.ts

const app: Express = express();

// Set true if application to trust the reverse proxy
app.set("trust proxy", false);

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
const allowedOrigins = env.CORS_ORIGIN.split(",");

app.use(
	cors({
		origin: allowedOrigins,
		credentials: true,
	}),
);
app.use(helmet());
app.use(rateLimiter);

// Request logging
app.use(requestLogger);

// Swagger UI
app.use("/docs", openAPIRouter);

// Routes
app.use("/api", router);

// Error handlers
app.use(errorHandler());

export { app, logger };
