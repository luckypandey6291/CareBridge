// CareBridge AI — Firebase Cloud Messaging Service Worker
// Placed in public/ directory so it is served at root scope (/firebase-messaging-sw.js)

importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyD6YLm8CpsFZZr9Y771MH_N3Ql-50dYw6I",
  authDomain: "carebridge-ai-2be75.firebaseapp.com",
  projectId: "carebridge-ai-2be75",
  storageBucket: "carebridge-ai-2be75.firebasestorage.app",
  messagingSenderId: "657189963843",
  appId: "1:657189963843:web:b1e98bd07d04d6e61cecf6"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage(function(payload) {
  console.log('[firebase-messaging-sw.js] Received background push payload:', payload);
  
  const title = payload.notification?.title || payload.data?.title || 'CareBridge AI Notification';
  const options = {
    body: payload.notification?.body || payload.data?.body || 'You have a new update in CareBridge AI.',
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    data: payload.data
  };

  self.registration.showNotification(title, options);
});
