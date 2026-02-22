import { Router } from "express";

import { healthCheckRouter } from "./api/healthCheck/healthCheckRouter";
import { authRouter } from './api/auth/auth.route';

export const router: Router = Router();

router.use("/health-check", healthCheckRouter);


router.use("/auth", authRouter);
