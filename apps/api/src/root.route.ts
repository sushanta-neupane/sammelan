import { Router } from "express";
import { exporterRouter } from "./api/exporter/exporter.route";
import { healthCheckRouter } from "./api/healthCheck/healthCheckRouter";

export const router: Router = Router();

router.use("/health-check", healthCheckRouter);
router.use("/exporter", exporterRouter);
