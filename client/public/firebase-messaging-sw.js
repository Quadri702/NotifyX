importScripts(
  "https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js",
);
importScripts(
  "https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js",
);

firebase.initializeApp({
  apiKey: "AIzaSyBxMp8P0pfWWEZBjI_uxmaDdArRo5clbGw",
  authDomain: "notifyx-8648e.firebaseapp.com",
  projectId: "notifyx-8648e",
  storageBucket: "notifyx-8648e.firebasestorage.app",
  messagingSenderId: "195915522868",
  appId: "1:195915522868:web:7a7d5293eb932e479e7b61",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
