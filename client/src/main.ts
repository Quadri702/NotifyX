import "./style.css";
import { io, type Socket } from "socket.io-client";
import { getFCMToken } from "./firebase";

interface RealtimeNotification {
  _id: string;
  subject?: string;
  message: string;
  channel: string;
  createdAt: string;
}

document.querySelector<HTMLDivElement>("#app")!.innerHTML = `
  <div>
    <h1>NotifyX Notification Test</h1>

    <section>
      <h2>Firebase Push Notifications</h2>
      <p>Register this browser to receive push notifications.</p>
      <button id="register-button">Enable Notifications</button>
      <p id="fcm-status"></p>
      <textarea id="token" placeholder="Your FCM token will appear here" readonly></textarea>
    </section>

    <section>
      <h2>Real-Time Notifications</h2>
      <p>Enter your NotifyX JWT to connect.</p>
      <input id="jwt-token" type="password" placeholder="Paste your JWT token" />
      <button id="connect-button">Connect to NotifyX</button>
      <p id="socket-status">Not connected</p>
      <h3>Incoming Notifications</h3>
      <ul id="notifications"></ul>
    </section>
  </div>
`;

const registerButton =
  document.querySelector<HTMLButtonElement>("#register-button")!;

const fcmStatus = document.querySelector<HTMLParagraphElement>("#fcm-status")!;

const tokenField = document.querySelector<HTMLTextAreaElement>("#token")!;

const jwtField = document.querySelector<HTMLInputElement>("#jwt-token")!;

const connectButton =
  document.querySelector<HTMLButtonElement>("#connect-button")!;

const socketStatus =
  document.querySelector<HTMLParagraphElement>("#socket-status")!;

const notificationList =
  document.querySelector<HTMLUListElement>("#notifications")!;

let socket: Socket | null = null;

registerButton.addEventListener("click", async () => {
  try {
    registerButton.disabled = true;
    fcmStatus.textContent = "Requesting notification permission...";

    const token = await getFCMToken();

    tokenField.value = token;
    fcmStatus.textContent = "Browser registered successfully!";
  } catch (error) {
    fcmStatus.textContent =
      error instanceof Error ? error.message : "Registration failed";
  } finally {
    registerButton.disabled = false;
  }
});

connectButton.addEventListener("click", () => {
  const token = jwtField.value.trim();

  if (!token) {
    socketStatus.textContent = "Please enter your JWT token.";
    return;
  }

  socket?.disconnect();

  const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3000";

  socket = io(apiUrl, {
    auth: {
      token,
    },
  });

  socketStatus.textContent = "Connecting...";

  socket.on("connect", () => {
    socketStatus.textContent = "Connected to NotifyX in real time!";
  });

  socket.on("connect_error", (error) => {
    socketStatus.textContent = `Connection failed: ${error.message}`;
  });

  socket.on("notification:new", (notification: RealtimeNotification) => {
    console.log("Real-time notification received:", notification);

    const item = document.createElement("li");

    const title = document.createElement("strong");
    title.textContent = notification.subject || "New Notification";

    const message = document.createElement("p");
    message.textContent = notification.message;

    const details = document.createElement("small");
    details.textContent = `Channel: ${notification.channel}`;

    item.append(title, message, details);
    notificationList.prepend(item);

    item.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  });

  socket.on("disconnect", () => {
    socketStatus.textContent = "Disconnected from NotifyX.";
  });
});
