package com.carebridge.notification.service;

import com.carebridge.notification.domain.DeviceToken;
import com.carebridge.notification.domain.Notification;
import com.carebridge.notification.repository.DeviceTokenRepository;
import com.carebridge.notification.repository.NotificationRepository;
import com.carebridge.user.User;
import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingException;
import com.google.firebase.messaging.Message;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.ZonedDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository notificationRepository;
    private final DeviceTokenRepository deviceTokenRepository;

    public NotificationService(NotificationRepository notificationRepository,
                               DeviceTokenRepository deviceTokenRepository) {
        this.notificationRepository = notificationRepository;
        this.deviceTokenRepository = deviceTokenRepository;
    }

    @Transactional
    public Notification createNotification(User user, String type, String title, String messageContent) {
        // 1. Persist Notification record in PostgreSQL first (Database is source of truth)
        Notification notification = Notification.builder()
                .user(user)
                .type(type)
                .title(title)
                .message(messageContent)
                .build();
        Notification saved = notificationRepository.save(notification);

        // 2. Attempt FCM Push Delivery to active device tokens (FCM failure will NOT roll back DB record)
        try {
            sendFcmPushToUser(user, type, title, messageContent);
        } catch (Exception e) {
            log.warn("FCM push delivery encountered non-fatal error for user {}: {}", user.getId(), e.getMessage());
        }

        return saved;
    }

    private void sendFcmPushToUser(User user, String type, String title, String messageContent) {
        if (FirebaseApp.getApps().isEmpty()) {
            log.info("FirebaseApp is not initialized; skipping FCM push for notification.");
            return;
        }

        List<DeviceToken> activeTokens = deviceTokenRepository.findByUserAndActiveTrue(user);
        if (activeTokens.isEmpty()) {
            log.info("No active FCM device tokens registered for user {}.", user.getId());
            return;
        }

        for (DeviceToken dt : activeTokens) {
            try {
                Message fcmMessage = Message.builder()
                        .setToken(dt.getToken())
                        .putData("title", title)
                        .putData("body", messageContent)
                        .putData("type", type)
                        .setNotification(com.google.firebase.messaging.Notification.builder()
                                .setTitle(title)
                                .setBody(messageContent)
                                .build())
                        .build();

                String response = FirebaseMessaging.getInstance().send(fcmMessage);
                log.info("FCM push message sent successfully to token ending with ...{}", 
                        dt.getToken().substring(Math.max(0, dt.getToken().length() - 8)));
            } catch (FirebaseMessagingException fme) {
                log.warn("FCM error sending push to token: {} (ErrorCode: {})", fme.getMessage(), fme.getMessagingErrorCode());
                // Deactivate token if permanently invalid or unregistered
                if (fme.getMessagingErrorCode() != null && 
                    ("UNREGISTERED".equalsIgnoreCase(fme.getMessagingErrorCode().name()) ||
                     "INVALID_ARGUMENT".equalsIgnoreCase(fme.getMessagingErrorCode().name()))) {
                    dt.setActive(false);
                    deviceTokenRepository.save(dt);
                    log.info("Deactivated invalid FCM device token ID: {}", dt.getId());
                }
            } catch (Exception e) {
                log.error("Unexpected error sending FCM push: {}", e.getMessage());
            }
        }
    }

    @Transactional
    public DeviceToken registerDeviceToken(User user, String rawToken, String platform) {
        String trimmedToken = rawToken.trim();
        Optional<DeviceToken> existing = deviceTokenRepository.findByToken(trimmedToken);

        DeviceToken deviceToken;
        if (existing.isPresent()) {
            deviceToken = existing.get();
            deviceToken.setUser(user);
            deviceToken.setPlatform(platform != null ? platform : "WEB");
            deviceToken.setActive(true);
            deviceToken.setLastSeenAt(ZonedDateTime.now());
        } else {
            deviceToken = DeviceToken.builder()
                    .user(user)
                    .token(trimmedToken)
                    .platform(platform != null ? platform : "WEB")
                    .active(true)
                    .build();
        }

        return deviceTokenRepository.save(deviceToken);
    }

    @Transactional
    public void deactivateDeviceToken(User user, String rawToken) {
        Optional<DeviceToken> existing = deviceTokenRepository.findByToken(rawToken.trim());
        existing.ifPresent(dt -> {
            if (dt.getUser().getId().equals(user.getId())) {
                dt.setActive(false);
                deviceTokenRepository.save(dt);
                log.info("Deactivated FCM device token for user {}", user.getId());
            }
        });
    }

    @Transactional(readOnly = true)
    public List<Notification> getUserNotifications(User user) {
        return notificationRepository.findByUserOrderByCreatedAtDesc(user);
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(User user) {
        return notificationRepository.countByUserAndReadAtIsNull(user);
    }

    @Transactional
    public Notification markAsRead(User user, UUID notificationId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found"));

        if (!notification.getUser().getId().equals(user.getId())) {
            throw new SecurityException("Access denied: You can only read your own notifications");
        }

        if (notification.getReadAt() == null) {
            notification.setReadAt(ZonedDateTime.now());
            return notificationRepository.save(notification);
        }
        return notification;
    }

    @Transactional
    public void markAllAsRead(User user) {
        List<Notification> unread = notificationRepository.findByUserOrderByCreatedAtDesc(user);
        ZonedDateTime now = ZonedDateTime.now();
        for (Notification n : unread) {
            if (n.getReadAt() == null) {
                n.setReadAt(now);
                notificationRepository.save(n);
            }
        }
    }
}
