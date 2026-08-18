package com.carebridge.appointment.web;

import com.carebridge.appointment.AppointmentService;
import com.carebridge.appointment.AppointmentStatus;
import com.carebridge.appointment.dto.*;
import com.carebridge.security.UserPrincipal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentService appointmentService;

    public AppointmentController(AppointmentService appointmentService) {
        this.appointmentService = appointmentService;
    }

    @PostMapping
    public ResponseEntity<AppointmentResponse> createAppointment(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody CreateAppointmentRequest request) {
        AppointmentResponse res = appointmentService.createAppointment(principal.getUser(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(res);
    }

    @GetMapping("/{id}")
    public ResponseEntity<AppointmentResponse> getAppointment(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable("id") UUID id) {
        AppointmentResponse res = appointmentService.getAppointment(principal.getUser(), id);
        return ResponseEntity.ok(res);
    }

    @GetMapping("/my")
    public ResponseEntity<List<AppointmentResponse>> getMyActiveAppointments(
            @AuthenticationPrincipal UserPrincipal principal) {
        List<AppointmentResponse> res = appointmentService.getPatientActiveAppointments(principal.getUser());
        return ResponseEntity.ok(res);
    }

    // Guardrail #10: Patient Health / Visit History (derived strictly from authenticated patient)
    @GetMapping("/my/history")
    public ResponseEntity<List<AppointmentResponse>> getMyVisitHistory(
            @AuthenticationPrincipal UserPrincipal principal) {
        List<AppointmentResponse> res = appointmentService.getPatientVisitHistory(principal.getUser());
        return ResponseEntity.ok(res);
    }

    @GetMapping("/availability")
    public ResponseEntity<List<AvailableSlotResponse>> getAvailableSlots(
            @RequestParam("clinicId") UUID clinicId,
            @RequestParam("providerUserId") UUID providerUserId,
            @RequestParam("date") @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) java.time.LocalDate date) {
        List<AvailableSlotResponse> slots = appointmentService.getAvailableSlots(clinicId, providerUserId, date);
        return ResponseEntity.ok(slots);
    }

    @GetMapping("/provider/today")
    public ResponseEntity<List<AppointmentResponse>> getProviderTodayAppointments(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(name = "clinicId") UUID clinicId) {
        List<AppointmentResponse> res = appointmentService.getProviderTodayAppointments(principal.getUser(), clinicId);
        return ResponseEntity.ok(res);
    }

    @GetMapping("/provider/queue")
    public ResponseEntity<List<QueueItemResponse>> getProviderQueue(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(name = "clinicId") UUID clinicId) {
        List<QueueItemResponse> res = appointmentService.getProviderQueue(principal.getUser(), clinicId);
        return ResponseEntity.ok(res);
    }

    @GetMapping("/clinic/{clinicId}")
    public ResponseEntity<Page<AppointmentResponse>> getClinicAppointments(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable("clinicId") UUID clinicId,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "15") int size) {
        Page<AppointmentResponse> res = appointmentService.getClinicAppointments(
                principal.getUser(), clinicId, PageRequest.of(page, size, Sort.by("scheduledStart").descending()));
        return ResponseEntity.ok(res);
    }

    @GetMapping("/clinic/{clinicId}/metrics")
    public ResponseEntity<ClinicOperationalMetrics> getClinicMetrics(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable("clinicId") UUID clinicId) {
        ClinicOperationalMetrics metrics = appointmentService.getClinicMetrics(principal.getUser(), clinicId);
        return ResponseEntity.ok(metrics);
    }

    @GetMapping("/clinic/{clinicId}/operational-summary")
    public ResponseEntity<ClinicOperationalSummaryResponse> getClinicOperationalSummary(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable("clinicId") UUID clinicId) {
        ClinicOperationalSummaryResponse res = appointmentService.getClinicOperationalSummary(principal.getUser(), clinicId);
        return ResponseEntity.ok(res);
    }

    @GetMapping("/clinic/{clinicId}/provider-activity")
    public ResponseEntity<List<ProviderActivityResponse>> getClinicProviderActivity(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable("clinicId") UUID clinicId) {
        List<ProviderActivityResponse> res = appointmentService.getClinicProviderActivity(principal.getUser(), clinicId);
        return ResponseEntity.ok(res);
    }

    @GetMapping("/provider/today-summary")
    public ResponseEntity<ClinicOperationalSummaryResponse> getProviderTodaySummary(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(name = "clinicId") UUID clinicId) {
        ClinicOperationalSummaryResponse res = appointmentService.getProviderTodaySummary(principal.getUser(), clinicId);
        return ResponseEntity.ok(res);
    }

    // Follow-up Attention Endpoint for Provider & Admin
    @GetMapping("/clinic/{clinicId}/follow-ups")
    public ResponseEntity<List<FollowUpItemResponse>> getClinicFollowUps(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable("clinicId") UUID clinicId) {
        List<FollowUpItemResponse> res = appointmentService.getClinicFollowUps(principal.getUser(), clinicId);
        return ResponseEntity.ok(res);
    }

    // Follow-up Summary Endpoint for Admin Operational Overview
    @GetMapping("/clinic/{clinicId}/follow-up-summary")
    public ResponseEntity<FollowUpSummary> getClinicFollowUpSummary(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable("clinicId") UUID clinicId) {
        FollowUpSummary res = appointmentService.getClinicFollowUpSummary(principal.getUser(), clinicId);
        return ResponseEntity.ok(res);
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<AppointmentResponse> updateStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable("id") UUID id,
            @RequestBody UpdateAppointmentStatusRequest req) {
        AppointmentResponse res = appointmentService.updateAppointmentStatus(principal.getUser(), id, req);
        return ResponseEntity.ok(res);
    }

    @PatchMapping("/{id}/follow-up")
    public ResponseEntity<AppointmentResponse> updateFollowUp(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable("id") UUID id,
            @RequestBody UpdateAppointmentStatusRequest req) {
        AppointmentResponse res = appointmentService.updateFollowUp(principal.getUser(), id, req);
        return ResponseEntity.ok(res);
    }

    @PatchMapping("/{id}/check-in")
    public ResponseEntity<AppointmentResponse> checkIn(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable("id") UUID id) {
        UpdateAppointmentStatusRequest req = UpdateAppointmentStatusRequest.builder()
                .status(AppointmentStatus.CHECKED_IN)
                .build();
        AppointmentResponse res = appointmentService.updateAppointmentStatus(principal.getUser(), id, req);
        return ResponseEntity.ok(res);
    }

    @PatchMapping("/{id}/start")
    public ResponseEntity<AppointmentResponse> startVisit(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable("id") UUID id) {
        UpdateAppointmentStatusRequest req = UpdateAppointmentStatusRequest.builder()
                .status(AppointmentStatus.IN_PROGRESS)
                .build();
        AppointmentResponse res = appointmentService.updateAppointmentStatus(principal.getUser(), id, req);
        return ResponseEntity.ok(res);
    }

    @PatchMapping("/{id}/complete")
    public ResponseEntity<AppointmentResponse> completeVisit(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable("id") UUID id,
            @RequestBody(required = false) UpdateAppointmentStatusRequest req) {
        if (req == null) {
            req = UpdateAppointmentStatusRequest.builder().build();
        }
        req.setStatus(AppointmentStatus.COMPLETED);
        AppointmentResponse res = appointmentService.updateAppointmentStatus(principal.getUser(), id, req);
        return ResponseEntity.ok(res);
    }

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<AppointmentResponse> cancelAppointment(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable("id") UUID id,
            @RequestBody(required = false) Map<String, String> body) {
        String reason = body != null ? body.get("notes") : "Cancelled by user";
        UpdateAppointmentStatusRequest req = UpdateAppointmentStatusRequest.builder()
                .status(AppointmentStatus.CANCELLED)
                .notes(reason)
                .build();
        AppointmentResponse res = appointmentService.updateAppointmentStatus(principal.getUser(), id, req);
        return ResponseEntity.ok(res);
    }

    @GetMapping("/{id}/attendance-prediction")
    public ResponseEntity<AttendancePredictionResponse> getAttendancePrediction(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable("id") UUID id) {
        AttendancePredictionResponse res = appointmentService.getAttendancePrediction(principal.getUser(), id);
        return ResponseEntity.ok(res);
    }

    @GetMapping("/clinic/{clinicId}/attendance-predictions")
    public ResponseEntity<List<AttendancePredictionResponse>> getClinicAttendancePredictions(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable("clinicId") UUID clinicId) {
        List<AttendancePredictionResponse> res = appointmentService.getClinicAttendancePredictions(principal.getUser(), clinicId);
        return ResponseEntity.ok(res);
    }

    @PostMapping("/{id}/send-reminder")
    public ResponseEntity<Map<String, Object>> sendPriorityReminder(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable("id") UUID id) {
        Map<String, Object> res = appointmentService.sendPriorityReminder(principal.getUser(), id);
        return ResponseEntity.ok(res);
    }
}
