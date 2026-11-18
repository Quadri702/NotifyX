import { Router } from "express";
import { createNotification } from "../controllers/notification.controller.js";
import { createNotificationValidation } from "../middleware/notification.validation.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", protect, createNotificationValidation, createNotification);

export default router;
