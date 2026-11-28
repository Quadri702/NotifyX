import type { Request, Response, NextFunction } from "express";
import {
  getUserPreferencesService,
  updateUserPreferencesService,
} from "../services/user.service.js";
import AppError from "../utils/app-error.js";

export const getUserPreferences = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const preferences = await getUserPreferencesService(req.userId!);

    res.status(200).json({
      status: "success",
      data: {
        preferences,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateUserPreferences = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { email, sms, push, inApp } = req.body;

    const allowedFields = ["email", "sms", "push", "inApp"];

    const invalidFields = Object.keys(req.body).filter(
      (field) => !allowedFields.includes(field),
    );

    if (invalidFields.length > 0) {
      throw new AppError(
        `Invalid preference field: ${invalidFields.join(", ")}`,
        400,
      );
    }

    const updates = { email, sms, push, inApp };

    const providedPreferences = Object.fromEntries(
      Object.entries(updates).filter(([, value]) => value !== undefined),
    );

    if (Object.keys(providedPreferences).length === 0) {
      throw new AppError("Provide at least one preference to update", 400);
    }

    for (const value of Object.values(providedPreferences)) {
      if (typeof value !== "boolean") {
        throw new AppError("All preferences must be boolean values", 400);
      }
    }

    const preferences = await updateUserPreferencesService(
      req.userId!,
      providedPreferences,
    );

    res.status(200).json({
      status: "success",
      data: {
        preferences,
      },
    });
  } catch (error) {
    next(error);
  }
};
