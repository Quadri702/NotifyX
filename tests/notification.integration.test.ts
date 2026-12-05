import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../src/app.js";
import User from "../src/models/user.model.js";
import Notification from "../src/models/notification.model.js";
import OutboxEvent from "../src/models/outbox-event.model.js";
import IdempotencyKey from "../src/models/idempotency-key.model.js";
import "./integration.setup.js";

process.env.JWT_SECRET = "notifyx-integration-test-secret";

describe("Notification integration tests", () => {
  let token: string;

  beforeEach(async () => {
    await User.deleteMany({});
    await Notification.deleteMany({});
    await OutboxEvent.deleteMany({});
    await IdempotencyKey.deleteMany({});

    const user = await User.create({
      name: "Test User",
      email: "notification-test@example.com",
      passwordHash: "unused-test-password-hash",
    });

    token = jwt.sign(
      {
        userId: user._id.toString(),
        role: user.role,
      },
      process.env.JWT_SECRET!,
      {
        expiresIn: "1d",
      },
    );
  });

  it("should reject notification creation without authentication", async () => {
    const response = await request(app).post("/api/v1/notifications").send({
      recipient: "recipient@example.com",
      channel: "email",
      subject: "Test notification",
      message: "This is a test notification",
    });

    expect(response.status).toBe(401);
  });

  it("should reject notification creation without an idempotency key", async () => {
    const response = await request(app)
      .post("/api/v1/notifications")
      .set("Authorization", `Bearer ${token}`)
      .send({
        recipient: "recipient@example.com",
        channel: "email",
        subject: "Test notification",
        message: "This is a test notification",
      });

    expect(response.status).toBe(400);
  });

  it("should create a notification and an outbox event successfully", async () => {
    const response = await request(app)
      .post("/api/v1/notifications")
      .set("Authorization", `Bearer ${token}`)
      .set("Idempotency-Key", "notifyx-integration-create-001")
      .send({
        recipient: "recipient@example.com",
        channel: "email",
        subject: "Test notification",
        message: "This is a test notification",
      });

    expect(response.status).toBe(201);
    expect(response.body.status).toBe("success");

    const notification = await Notification.findOne({
      recipient: "recipient@example.com",
    });

    expect(notification).not.toBeNull();
    expect(notification?.status).toBe("pending");
    expect(notification?.attempts).toBe(0);

    const outboxEvent = await OutboxEvent.findOne({
      eventType: "notification.created",
    });

    expect(outboxEvent).not.toBeNull();
    expect(outboxEvent?.status).toBe("pending");

    const idempotencyRecord = await IdempotencyKey.findOne({
      key: "notifyx-integration-create-001",
    });

    expect(idempotencyRecord?.status).toBe("completed");
  });

  it("should retrieve the authenticated user's notifications", async () => {
    const user = await User.findOne({
      email: "notification-test@example.com",
    });

    await Notification.create({
      userId: user!._id,
      recipient: "recipient@example.com",
      channel: "email",
      subject: "Test notification",
      message: "My notification",
    });

    const response = await request(app)
      .get("/api/v1/notifications")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.results).toBe(1);
    expect(response.body.data.notifications[0].message).toBe("My notification");
  });

  it("should retrieve a specific notification belonging to the user", async () => {
    const user = await User.findOne({
      email: "notification-test@example.com",
    });

    const notification = await Notification.create({
      userId: user!._id,
      recipient: "recipient@example.com",
      channel: "email",
      message: "My notification",
    });

    const response = await request(app)
      .get(`/api/v1/notifications/${notification._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.notification.message).toBe("My notification");
  });

  it("should prevent a user from retrieving another user's notification", async () => {
    const anotherUser = await User.create({
      name: "Another User",
      email: "another-user@example.com",
      passwordHash: "unused-test-password-hash",
    });

    const notification = await Notification.create({
      userId: anotherUser._id,
      recipient: "another@example.com",
      channel: "email",
      message: "Private notification",
    });

    const response = await request(app)
      .get(`/api/v1/notifications/${notification._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
  });
});
