import { Router } from "express";
import { createNotification } from "../controllers/notification.controller.js";
import { createNotificationValidation } from "../middleware/notification.validation.js";

const router = Router();

router.post("/", createNotificationValidation, createNotification);

export default router;
