import bcrypt from "bcryptjs";
import request from "supertest";
import app from "../src/app.js";
import User from "../src/models/user.model.js";
import "./integration.setup.js";

process.env.JWT_SECRET = "notifyx-integration-test-secret";

describe("Authentication integration tests", () => {
  beforeEach(async () => {
    await User.deleteMany({});
  });

  it("should register a new user successfully", async () => {
    const response = await request(app).post("/api/v1/auth/register").send({
      name: "Test User",
      email: "test@example.com",
      password: "password123",
    });

    expect(response.status).toBe(201);
    expect(response.body.status).toBe("success");

    const user = await User.findOne({
      email: "test@example.com",
    });

    expect(user).not.toBeNull();
    expect(user?.passwordHash).not.toBe("password123");

    const passwordMatches = await bcrypt.compare(
      "password123",
      user!.passwordHash,
    );

    expect(passwordMatches).toBe(true);
  });

  it("should reject duplicate email registration", async () => {
    const registrationData = {
      name: "Test User",
      email: "test@example.com",
      password: "password123",
    };

    await request(app).post("/api/v1/auth/register").send(registrationData);

    const response = await request(app)
      .post("/api/v1/auth/register")
      .send(registrationData);

    expect(response.status).toBe(409);
  });

  it("should login a registered user successfully", async () => {
    await request(app).post("/api/v1/auth/register").send({
      name: "Test User",
      email: "test@example.com",
      password: "password123",
    });

    const response = await request(app).post("/api/v1/auth/login").send({
      email: "test@example.com",
      password: "password123",
    });

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("success");
    expect(response.body.data.token).toEqual(expect.any(String));
  });

  it("should reject login with an incorrect password", async () => {
    await request(app).post("/api/v1/auth/register").send({
      name: "Test User",
      email: "test@example.com",
      password: "password123",
    });

    const response = await request(app).post("/api/v1/auth/login").send({
      email: "test@example.com",
      password: "wrongpassword",
    });

    expect(response.status).toBe(401);
  });
});
