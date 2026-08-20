import { app } from './firebase';
import { fetchWithAuth } from './api/client';

export const requestNotificationPermissionAndRegister = async (getIdToken) => {
  if (!('Notification' in window)) {
    return { success: false, status: 'unsupported', message: 'Browser does not support notifications' };
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return { success: false, status: permission, message: 'Notification permission denied' };
  }

  try {
    const { getMessaging, getToken, isSupported } = await import('firebase/messaging');
    
    const supported = await isSupported();
    if (!supported) {
      return { success: false, status: 'unsupported', message: 'Firebase Messaging is not supported in this browser' };
    }

    const messaging = getMessaging(app);

    // Register service worker at root scope (/firebase-messaging-sw.js)
    let registration = null;
    if ('serviceWorker' in navigator) {
      registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
      console.log('FCM Service Worker registered successfully at root scope:', registration.scope);
    }

    const tokenOptions = {};
    if (registration) {
      tokenOptions.serviceWorkerRegistration = registration;
    }

    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY || 'BG2tZGwSuJ21j8zZBRyNJhXeFsTq_cN3qCoXG-5aguWysB7-mN7VElbl0NEQVQtgQ6exDZMVdaBCnP9rTSjge5g';
    if (vapidKey && vapidKey.trim() !== '') {
      tokenOptions.vapidKey = vapidKey;
    }

    const fcmToken = await getToken(messaging, tokenOptions);

    if (!fcmToken) {
      return { success: false, status: 'no_token', message: 'Failed to retrieve FCM registration token' };
    }

    console.log('Retrieved FCM Registration Token:', fcmToken.substring(0, 15) + '...');

    // Register device token with Spring Boot backend
    const authToken = await getIdToken();
    if (authToken) {
      await fetchWithAuth('/notifications/devices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: fcmToken, platform: 'WEB' })
      }, authToken);
    }

    return { success: true, status: 'granted', fcmToken };
  } catch (err) {
    console.error('Error setting up FCM notifications:', err);
    return { success: false, status: 'error', message: err.message };
  }
};

export const setupForegroundListener = async (onNotificationReceived) => {
  try {
    const { getMessaging, onMessage, isSupported } = await import('firebase/messaging');
    const supported = await isSupported();
    if (!supported) return;

    const messaging = getMessaging(app);

    return onMessage(messaging, (payload) => {
      console.log('Foreground FCM Message Received:', payload);
      if (onNotificationReceived) {
        onNotificationReceived(payload);
      }
    });
  } catch (err) {
    console.warn('Could not setup foreground FCM listener:', err);
  }
};
