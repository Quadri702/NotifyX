import { body, validationResult } from "express-validator";
import type { Request, Response, NextFunction } from "express";

export const createNotificationValidation = [
  body("recipient").trim().notEmpty().withMessage("Recipient is required"),

  body("channel")
    .trim()
    .notEmpty()
    .withMessage("Notification channel is required")
    .isIn(["email", "sms", "push", "in-app"])
    .withMessage("Invalid notification channel"),

  body("subject")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Subject cannot be empty"),

  body("message").trim().notEmpty().withMessage("Message is required"),

  (req: Request, res: Response, next: NextFunction): void => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      res.status(400).json({
        status: "error",
        errors: errors.array(),
      });

      return;
    }

    next();
  },
];
