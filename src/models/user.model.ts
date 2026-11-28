import { Schema, model } from "mongoose";

interface INotificationPreferences {
  email: boolean;
  sms: boolean;
  push: boolean;
  inApp: boolean;
}

interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  role: "user" | "admin";
  isActive: boolean;
  preferences: INotificationPreferences;
}

const notificationPreferencesSchema = new Schema<INotificationPreferences>(
  {
    email: {
      type: Boolean,
      default: true,
    },

    sms: {
      type: Boolean,
      default: true,
    },

    push: {
      type: Boolean,
      default: true,
    },

    inApp: {
      type: Boolean,
      default: true,
    },
  },
  {
    _id: false,
  },
);

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    passwordHash: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    preferences: {
      type: notificationPreferencesSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
  },
);

const User = model<IUser>("User", userSchema);

export default User;
