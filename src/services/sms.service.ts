import twilio from "twilio";

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN,
);

interface SendSmsInput {
  recipient: string;
  message: string;
}

export const sendSmsService = async (input: SendSmsInput) => {
  const result = await client.messages.create({
    body: "sms_order_confirmation",
    from: process.env.TWILIO_PHONE_NUMBER!,
    to: input.recipient,
  });

  return result;
};
