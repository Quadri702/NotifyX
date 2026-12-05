import { Router } from "express";
import {
  createNotification,
  getUserNotifications,
  getNotificationById,
  getInAppNotifications,
  getUnreadInAppNotificationCount,
  markInAppNotificationAsRead,
  getNotificationAnalytics,
} from "../controllers/notification.controller.js";
import { createNotificationValidation } from "../middleware/notification.validation.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/", protect, createNotificationValidation, createNotification);

router.get("/in-app", protect, getInAppNotifications);
router.get("/in-app/unread-count", protect, getUnreadInAppNotificationCount);
router.patch("/in-app/:id/read", protect, markInAppNotificationAsRead);
router.get("/analytics", protect, getNotificationAnalytics);

router.get("/", protect, getUserNotifications);
router.get("/:id", protect, getNotificationById);

export default router;
