package com.carebridge.notification.web;

import com.carebridge.notification.domain.Notification;
import com.carebridge.notification.dto.DeviceTokenRequest;
import com.carebridge.notification.dto.NotificationResponse;
import com.carebridge.notification.dto.UnreadCountResponse;
import com.carebridge.notification.service.NotificationService;
import com.carebridge.security.UserPrincipal;
import com.carebridge.user.User;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @PostMapping("/devices")
    public ResponseEntity<Map<String, Object>> registerDeviceToken(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody DeviceTokenRequest request) {

        if (principal == null) return ResponseEntity.status(401).build();
        if (request.getToken() == null || request.getToken().trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Device token is required"));
        }

        User user = principal.getUser();
        notificationService.registerDeviceToken(user, request.getToken(), request.getPlatform());
        return ResponseEntity.ok(Map.of("message", "Device token registered successfully", "status", "ACTIVE"));
    }

    @DeleteMapping("/devices")
    public ResponseEntity<Map<String, Object>> deactivateDeviceToken(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody DeviceTokenRequest request) {

        if (principal == null) return ResponseEntity.status(401).build();
        if (request.getToken() != null && !request.getToken().trim().isEmpty()) {
            notificationService.deactivateDeviceToken(principal.getUser(), request.getToken());
        }
        return ResponseEntity.ok(Map.of("message", "Device token deactivated successfully"));
    }

    @GetMapping
    public ResponseEntity<List<NotificationResponse>> getUserNotifications(
            @AuthenticationPrincipal UserPrincipal principal) {

        if (principal == null) return ResponseEntity.status(401).build();

        List<Notification> notifications = notificationService.getUserNotifications(principal.getUser());
        List<NotificationResponse> dtos = notifications.stream()
                .map(NotificationResponse::fromEntity)
                .toList();

        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/unread-count")
    public ResponseEntity<UnreadCountResponse> getUnreadCount(
            @AuthenticationPrincipal UserPrincipal principal) {

        if (principal == null) return ResponseEntity.status(401).build();

        long unreadCount = notificationService.getUnreadCount(principal.getUser());
        return ResponseEntity.ok(new UnreadCountResponse(unreadCount));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<NotificationResponse> markAsRead(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable UUID id) {

        if (principal == null) return ResponseEntity.status(401).build();

        Notification updated = notificationService.markAsRead(principal.getUser(), id);
        return ResponseEntity.ok(NotificationResponse.fromEntity(updated));
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Map<String, String>> markAllAsRead(
            @AuthenticationPrincipal UserPrincipal principal) {

        if (principal == null) return ResponseEntity.status(401).build();

        notificationService.markAllAsRead(principal.getUser());
        return ResponseEntity.ok(Map.of("message", "All notifications marked as read"));
    }
}
