import type { Request, Response, NextFunction } from "express";
import { Types } from "mongoose";

import { createNotificationService } from "../services/notification.service.js";
import AppError from "../utils/app-error.js";

export const createNotification = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.userId) {
      throw new AppError("You are not authenticated", 401);
    }

    const { recipient, channel, subject, message } = req.body;

    const notification = await createNotificationService({
      userId: new Types.ObjectId(req.userId),
      recipient,
      channel,
      subject,
      message,
    });

    res.status(201).json({
      status: "success",
      message: "Notification created successfully",
      data: {
        notification,
      },
    });
  } catch (error) {
    next(error);
  }
};
