import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

import AppError from "../utils/app-error.js";

interface AuthTokenPayload {
  userId: string;
  role: "user" | "admin";
}

export const verifyAuthToken = (token: string): AuthTokenPayload => {
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not defined");
  }

  const decoded = jwt.verify(token, jwtSecret);

  if (
    typeof decoded === "string" ||
    typeof decoded.userId !== "string" ||
    (decoded.role !== "user" && decoded.role !== "admin")
  ) {
    throw new AppError("Invalid authentication token", 401);
  }

  return {
    userId: decoded.userId,
    role: decoded.role,
  };
};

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

  try {
    const decoded = verifyAuthToken(token);

    req.userId = decoded.userId;
    req.userRole = decoded.role;

    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }

    if (
      error instanceof Error &&
      error.message === "JWT_SECRET is not defined"
    ) {
      next(error);
      return;
    }

    next(new AppError("Invalid or expired token", 401));
  }
};
