import User from "../models/user.model.js";
import AppError from "../utils/app-error.js";

export const getUserPreferencesService = async (userId: string) => {
  const user = await User.findById(userId).select("preferences");

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user.preferences;
};

interface UpdatePreferencesInput {
  email?: boolean;
  sms?: boolean;
  push?: boolean;
  inApp?: boolean;
}

export const updateUserPreferencesService = async (
  userId: string,
  preferences: UpdatePreferencesInput,
) => {
  const updateFields: Record<string, boolean> = {};

  for (const [key, value] of Object.entries(preferences)) {
    updateFields[`preferences.${key}`] = value;
  }

  const user = await User.findByIdAndUpdate(
    userId,
    {
      $set: updateFields,
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  ).select("preferences");

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user.preferences;
};
