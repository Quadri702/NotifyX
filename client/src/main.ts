import "./style.css";
import { getFCMToken } from "./firebase";

document.querySelector<HTMLDivElement>("#app")!.innerHTML = `
  <div>
    <h1>NotifyX Push Notification Test</h1>
    <p>Register this browser to receive push notifications.</p>
    <button id="register-button">Enable Notifications</button>
    <p id="status"></p>
    <textarea id="token" placeholder="Your FCM token will appear here" readonly></textarea>
  </div>
`;

const button = document.querySelector<HTMLButtonElement>("#register-button")!;

const status = document.querySelector<HTMLParagraphElement>("#status")!;

const tokenField = document.querySelector<HTMLTextAreaElement>("#token")!;

button.addEventListener("click", async () => {
  try {
    button.disabled = true;
    status.textContent = "Requesting notification permission...";

    const token = await getFCMToken();

    tokenField.value = token;
    status.textContent = "Browser registered successfully!";
  } catch (error) {
    status.textContent =
      error instanceof Error ? error.message : "Registration failed";
  } finally {
    button.disabled = false;
  }
});
