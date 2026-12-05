import { Types } from "mongoose";
import User from "../src/models/user.model.js";
import AppError from "../src/utils/app-error.js";
import { checkNotificationPreferenceService } from "../src/services/notification.service.js";

jest.mock("../src/models/user.model.js", () => ({
  __esModule: true,
  default: {
    findById: jest.fn(),
  },
}));

describe("checkNotificationPreferenceService", () => {
  const userId = new Types.ObjectId();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should allow notifications when the channel is enabled", async () => {
    jest.mocked(User.findById).mockReturnValue({
      select: jest.fn().mockResolvedValue({
        preferences: {
          email: true,
          sms: true,
          push: true,
          inApp: true,
        },
      }),
    } as never);

    await expect(
      checkNotificationPreferenceService(userId, "email"),
    ).resolves.toBeUndefined();
  });

  it("should reject notifications when the channel is disabled", async () => {
    jest.mocked(User.findById).mockReturnValue({
      select: jest.fn().mockResolvedValue({
        preferences: {
          email: false,
          sms: true,
          push: true,
          inApp: true,
        },
      }),
    } as never);

    await expect(
      checkNotificationPreferenceService(userId, "email"),
    ).rejects.toMatchObject({
      message: "You have disabled email notifications",
      statusCode: 403,
    });
  });

  it("should reject notifications when the user does not exist", async () => {
    jest.mocked(User.findById).mockReturnValue({
      select: jest.fn().mockResolvedValue(null),
    } as never);

    await expect(
      checkNotificationPreferenceService(userId, "email"),
    ).rejects.toMatchObject({
      message: "User not found",
      statusCode: 404,
    });
  });

  it("should check the inApp preference for in-app notifications", async () => {
    const select = jest.fn().mockResolvedValue({
      preferences: {
        email: true,
        sms: true,
        push: true,
        inApp: false,
      },
    });

    jest.mocked(User.findById).mockReturnValue({
      select,
    } as never);

    await expect(
      checkNotificationPreferenceService(userId, "in-app"),
    ).rejects.toMatchObject({
      message: "You have disabled in-app notifications",
      statusCode: 403,
    });
  });
});
