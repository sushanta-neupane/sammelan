import { Router } from "express";

import { healthCheckRouter } from "./api/healthCheck/healthCheckRouter";
import { authRouter } from './api/auth/auth.route';
import { eventRouter } from './api/event/event.route';

export const router: Router = Router();

router.use("/health-check", healthCheckRouter);


router.use("/auth", authRouter);
router.use("/event", eventRouter);
