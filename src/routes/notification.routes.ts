import { Router } from "express";
import {
  createNotification,
  getUserNotifications,
  getNotificationById,
} from "../controllers/notification.controller.js";
import { createNotificationValidation } from "../middleware/notification.validation.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", protect, createNotificationValidation, createNotification);
router.get("/", protect, getUserNotifications);
router.get("/:id", protect, getNotificationById);

export default router;
