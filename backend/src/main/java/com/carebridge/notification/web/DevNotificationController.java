package com.carebridge.notification.web;

import com.carebridge.notification.domain.Notification;
import com.carebridge.notification.dto.NotificationResponse;
import com.carebridge.notification.service.NotificationService;
import com.carebridge.security.UserPrincipal;
import com.carebridge.user.User;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Development-Only Test Notification Endpoint.
 * Enabled conditionally via property carebridge.dev-mode.
 */
@RestController
@RequestMapping("/api/dev/notifications")
@ConditionalOnProperty(name = "carebridge.dev-mode", havingValue = "true", matchIfMissing = true)
public class DevNotificationController {

    private final NotificationService notificationService;

    public DevNotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @PostMapping("/test")
    public ResponseEntity<NotificationResponse> sendTestNotification(
            @AuthenticationPrincipal UserPrincipal principal) {

        if (principal == null) {
            return ResponseEntity.status(401).build();
        }

        User authenticatedUser = principal.getUser();
        String title = "CareBridge Notifications Enabled";
        String message = "Your browser is connected to CareBridge AI notifications.";
        String type = "SYSTEM";

        Notification notification = notificationService.createNotification(authenticatedUser, type, title, message);
        return ResponseEntity.ok(NotificationResponse.fromEntity(notification));
    }
}
