import { Router } from "express";
import { authRouter } from "./api/auth/auth.route";
import { collaboratorRouter } from "./api/collaborator/collaborator.route";
import { eventRouter } from "./api/event/event.route";
import { questionRouter } from "./api/event-registration/question.route";
import { registrationRouter } from "./api/event-registration/registration.route";
import { healthCheckRouter } from "./api/healthCheck/healthCheckRouter";
import { paymentRouter } from "./api/payment/payment.route";
import { subEventRouter } from "./api/sub-event/sub-event.route";
import { subscriptionRouter } from "./api/subscription/subscription.route";
import { ticketRouter } from "./api/ticket/ticket.route";
import { wishlistRouter } from "./api/wishlist/wishlist.route";

export const router: Router = Router();

router.use("/health-check", healthCheckRouter);

router.use("/auth", authRouter);
router.use("/event", eventRouter);
router.use("/event", registrationRouter);
router.use("/event", questionRouter);
router.use("/ticket", ticketRouter);
router.use("/wishlist", wishlistRouter);
router.use("/collaborator", collaboratorRouter);
router.use("/", paymentRouter);
router.use("/", subEventRouter);
router.use("/", subscriptionRouter);
