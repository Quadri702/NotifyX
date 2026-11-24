import { Resend } from "resend";
import { UnrecoverableError } from "bullmq";
import { isRetryableProviderError } from "../utils/provider-error.js";

const resend = new Resend(process.env.RESEND_API_KEY);

interface SendEmailInput {
  recipient: string;
  subject: string;
  message: string;
}

export const sendEmailService = async (input: SendEmailInput) => {
  try {
    const { data, error } = await resend.emails.send({
      from: process.env.EMAIL_FROM!,
      to: input.recipient,
      subject: input.subject,
      text: input.message,
    });

    if (error) {
      if (!isRetryableProviderError(error)) {
        throw new UnrecoverableError(error.message);
      }

      throw new Error(error.message);
    }

    return data;
  } catch (error) {
    if (error instanceof UnrecoverableError) {
      throw error;
    }

    if (!isRetryableProviderError(error)) {
      throw new UnrecoverableError(
        error instanceof Error
          ? error.message
          : "Permanent email provider failure",
      );
    }

    throw error;
  }
};
