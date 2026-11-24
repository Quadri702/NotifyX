import firebaseMessaging from "../config/firebase.js";
import { UnrecoverableError } from "bullmq";
import { isRetryableProviderError } from "../utils/provider-error.js";

interface SendPushInput {
  recipient: string;
  title: string;
  message: string;
}

export const sendPushService = async (input: SendPushInput) => {
  try {
    const result = await firebaseMessaging.send({
      token: input.recipient,
      notification: {
        title: input.title,
        body: input.message,
      },
    });

    return result;
  } catch (error) {
    if (!isRetryableProviderError(error)) {
      throw new UnrecoverableError(
        error instanceof Error
          ? error.message
          : "Permanent push notification failure",
      );
    }

    throw error;
  }
};
