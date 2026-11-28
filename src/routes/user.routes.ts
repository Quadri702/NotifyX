import { Router } from "express";
import {
  getUserPreferences,
  updateUserPreferences,
} from "../controllers/user.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = Router();

router
  .route("/preferences")
  .get(protect, getUserPreferences)
  .patch(protect, updateUserPreferences);

export default router;
