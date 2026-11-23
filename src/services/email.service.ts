import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

interface SendEmailInput {
  recipient: string;
  subject: string;
  message: string;
}

export const sendEmailService = async (input: SendEmailInput) => {
  const { data, error } = await resend.emails.send({
    from: process.env.EMAIL_FROM!,
    to: input.recipient,
    subject: input.subject,
    text: input.message,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
};
