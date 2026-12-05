import express, { type Request, type Response } from "express";
import request from "supertest";
import { createNotificationValidation } from "../src/middleware/notification.validation.js";

const app = express();

app.use(express.json());

app.post(
  "/notifications",
  createNotificationValidation,
  (_req: Request, res: Response) => {
    res.status(201).json({
      status: "success",
      message: "Validation passed",
    });
  },
);

describe("createNotificationValidation", () => {
  it("should allow a valid notification request", async () => {
    const response = await request(app).post("/notifications").send({
      recipient: "user@example.com",
      channel: "email",
      subject: "Welcome",
      message: "Welcome to NotifyX",
    });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Validation passed");
  });

  it("should reject a request with a missing recipient", async () => {
    const response = await request(app).post("/notifications").send({
      channel: "email",
      message: "Welcome to NotifyX",
    });

    expect(response.status).toBe(400);
    expect(response.body.status).toBe("error");
  });

  it("should reject an invalid notification channel", async () => {
    const response = await request(app).post("/notifications").send({
      recipient: "user@example.com",
      channel: "telegram",
      message: "Welcome to NotifyX",
    });

    expect(response.status).toBe(400);
    expect(response.body.status).toBe("error");
  });

  it("should reject a request with a missing message", async () => {
    const response = await request(app).post("/notifications").send({
      recipient: "user@example.com",
      channel: "email",
    });

    expect(response.status).toBe(400);
    expect(response.body.status).toBe("error");
  });
});
