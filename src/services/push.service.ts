import firebaseMessaging from "../config/firebase.js";

interface SendPushInput {
  recipient: string;
  title: string;
  message: string;
}

export const sendPushService = async (input: SendPushInput) => {
  const result = await firebaseMessaging.send({
    token: input.recipient,
    notification: {
      title: input.title,
      body: input.message,
    },
  });

  return result;
};
