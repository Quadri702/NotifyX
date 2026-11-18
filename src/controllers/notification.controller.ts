import type { Request, Response, NextFunction } from "express";
import { Types } from "mongoose";
import {
  createNotificationService,
  getUserNotificationsService,
  getNotificationByIdService,
} from "../services/notification.service.js";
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

export const getUserNotifications = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.userId) {
      throw new AppError("You are not authenticated", 401);
    }

    const notifications = await getUserNotificationsService(
      new Types.ObjectId(req.userId),
    );

    res.status(200).json({
      status: "success",
      results: notifications.length,
      data: {
        notifications,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getNotificationById = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.userId) {
      throw new AppError("You are not authenticated", 401);
    }

    const notificationId = req.params.id;

    if (typeof notificationId !== "string") {
      throw new AppError("Invalid notification ID", 400);
    }

    const notification = await getNotificationByIdService(
      notificationId,
      new Types.ObjectId(req.userId),
    );

    res.status(200).json({
      status: "success",
      data: {
        notification,
      },
    });
  } catch (error) {
    next(error);
  }
};
