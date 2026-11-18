import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

import AppError from "../utils/app-error.js";

export const protect = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    next(new AppError("You are not logged in", 401));
    return;
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    next(new AppError("You are not logged in", 401));
    return;
  }

  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    next(new Error("JWT_SECRET is not defined"));
    return;
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);

    if (
      typeof decoded === "string" ||
      typeof decoded.userId !== "string" ||
      (decoded.role !== "user" && decoded.role !== "admin")
    ) {
      next(new AppError("Invalid authentication token", 401));
      return;
    }

    req.userId = decoded.userId;
    req.userRole = decoded.role;

    next();
  } catch {
    next(new AppError("Invalid or expired token", 401));
  }
};
