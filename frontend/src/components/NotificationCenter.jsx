import React, { useState, useEffect, useRef } from 'react';
import { Bell, Check, CheckCheck, Send, AlertCircle, X, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchWithAuth } from '../api/client';
import { requestNotificationPermissionAndRegister, setupForegroundListener } from '../firebaseMessaging';

export default function NotificationCenter() {
  const { getIdToken, appUser } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [permissionState, setPermissionState] = useState(
    'Notification' in window ? Notification.permission : 'unsupported'
  );
  const dropdownRef = useRef(null);

  const loadNotifications = async () => {
    try {
      const token = await getIdToken();
      if (!token) return;

      const [listRes, countRes] = await Promise.all([
        fetchWithAuth('/notifications', { method: 'GET' }, token),
        fetchWithAuth('/notifications/unread-count', { method: 'GET' }, token)
      ]);

      if (listRes.ok) {
        const data = await listRes.json();
        setNotifications(data);
      }
      if (countRes.ok) {
        const data = await countRes.json();
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  };

  useEffect(() => {
    if (appUser) {
      loadNotifications();
    }
  }, [appUser]);

  useEffect(() => {
    let unsubscribe = null;
    setupForegroundListener((payload) => {
      const title = payload.notification?.title || payload.data?.title || 'New Notification';
      const body = payload.notification?.body || payload.data?.body || '';

      setToast({ title, body });
      loadNotifications();
      setTimeout(() => setToast(null), 5000);
    }).then(unsub => {
      unsubscribe = unsub;
    });

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleEnableNotifications = async () => {
    setLoading(true);
    try {
      const res = await requestNotificationPermissionAndRegister(getIdToken);
      if ('Notification' in window) {
        setPermissionState(Notification.permission);
      }
      if (res.success) {
        setToast({ title: 'Notifications Active', body: 'Browser FCM push notifications enabled.' });
        setTimeout(() => setToast(null), 4000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSendTestNotification = async () => {
    setLoading(true);
    try {
      const token = await getIdToken();
      const res = await fetchWithAuth('/dev/notifications/test', { method: 'POST' }, token);
      if (res.ok) {
        await loadNotifications();
        setToast({ title: 'Test Trigger Sent', body: 'Test notification created and pushed.' });
        setTimeout(() => setToast(null), 4000);
      }
    } catch (e) {
      console.error('Failed to trigger test notification:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      const token = await getIdToken();
      const res = await fetchWithAuth(`/notifications/${id}/read`, { method: 'PATCH' }, token);
      if (res.ok) {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, readAt: new Date().toISOString() } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      const token = await getIdToken();
      const res = await fetchWithAuth('/notifications/read-all', { method: 'PATCH' }, token);
      if (res.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, readAt: new Date().toISOString() })));
        setUnreadCount(0);
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* Toast Alert Overlay */}
      {toast && (
        <div className="fixed top-5 right-5 z-50 max-w-sm bg-white border border-teal-200 text-slate-900 rounded-xl shadow-lg p-4 flex items-start space-x-3">
          <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center shrink-0 mt-0.5 font-bold">
            <Bell className="w-4 h-4" />
          </div>
          <div className="flex-1 pr-2">
            <h4 className="text-xs font-bold text-slate-900">{toast.title}</h4>
            <p className="text-xs text-slate-600 mt-0.5">{toast.body}</p>
          </div>
          <button onClick={() => setToast(null)} className="text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Bell Button */}
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) loadNotifications();
        }}
        className="relative p-2 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 transition-colors focus:outline-none"
        aria-label="Open Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-teal-600 text-[9px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="origin-top-right absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-white border border-slate-200 shadow-xl z-50 overflow-hidden">
          <div className="p-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center space-x-2">
              <Bell className="w-4 h-4 text-teal-600" />
              <h3 className="text-xs font-bold text-slate-900">Notifications</h3>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 text-[10px] font-bold bg-teal-100 text-teal-800 rounded-full">
                  {unreadCount} unread
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                className="text-xs text-teal-600 hover:text-teal-700 flex items-center space-x-1 font-semibold transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          {/* FCM & Dev Bar */}
          <div className="p-2.5 bg-slate-50 border-b border-slate-200 flex flex-col gap-1.5">
            {permissionState !== 'granted' ? (
              <button
                onClick={handleEnableNotifications}
                disabled={loading}
                className="w-full flex items-center justify-center space-x-2 py-1.5 px-3 bg-teal-600 hover:bg-teal-700 rounded-lg text-xs font-medium text-white transition-colors disabled:opacity-50"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Enable FCM Push Notifications</span>
              </button>
            ) : (
              <div className="flex items-center justify-between text-[11px] text-teal-700 bg-teal-50 px-2.5 py-1 rounded-md border border-teal-200">
                <span className="font-semibold">FCM Push Active</span>
                <span className="text-slate-500">Ready</span>
              </div>
            )}

            <button
              onClick={handleSendTestNotification}
              disabled={loading}
              className="w-full flex items-center justify-center space-x-1.5 py-1.5 px-3 bg-white hover:bg-slate-100 rounded-lg text-[11px] font-medium text-slate-700 transition-colors border border-slate-200"
            >
              <Send className="w-3 h-3 text-teal-600" />
              <span>Send Test Notification</span>
            </button>
          </div>

          {/* Notifications List */}
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-slate-500 text-xs">
                <Bell className="w-6 h-6 mx-auto mb-2 opacity-30 text-slate-400" />
                <p className="font-semibold text-slate-700">No notifications</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Push notifications will appear here.</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-3 transition-colors flex items-start space-x-2.5 ${
                    !n.readAt ? 'bg-teal-50/30' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className={`w-2 h-2 mt-1.5 rounded-full shrink-0 ${!n.readAt ? 'bg-teal-600' : 'bg-slate-300'}`} />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 truncate">{n.title}</span>
                      <span className="text-[10px] text-slate-400 ml-2">
                        {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 leading-normal">{n.message}</p>
                  </div>

                  {!n.readAt && (
                    <button
                      onClick={() => handleMarkAsRead(n.id)}
                      className="text-slate-400 hover:text-teal-600 p-1 transition-colors"
                      title="Mark read"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
