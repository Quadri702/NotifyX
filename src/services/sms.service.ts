import twilio from "twilio";
import { UnrecoverableError } from "bullmq";
import { isRetryableProviderError } from "../utils/provider-error.js";

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN,
);

interface SendSmsInput {
  recipient: string;
  message: string;
}

export const sendSmsService = async (input: SendSmsInput) => {
  try {
    const result = await client.messages.create({
      body: "sms_order_confirmation",
      from: process.env.TWILIO_PHONE_NUMBER!,
      to: input.recipient,
    });

    return result;
  } catch (error) {
    if (!isRetryableProviderError(error)) {
      throw new UnrecoverableError(
        error instanceof Error
          ? error.message
          : "Permanent SMS provider failure",
      );
    }

    throw error;
  }
};
