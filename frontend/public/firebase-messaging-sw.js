// CareBridge AI — Firebase Cloud Messaging Service Worker
// Placed in public/ directory so it is served at root scope (/firebase-messaging-sw.js)

importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "demo-api-key",
  authDomain: "demo-project.firebaseapp.com",
  projectId: "demo-project",
  storageBucket: "demo-project.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:demo"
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
