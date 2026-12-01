import { describe, it, expect, beforeEach } from "vitest";
import { AlertService, inMemoryAlerts, inMemoryTriggerHistory } from "@/server/alerts/service";
import type { NormalizedFareObservation } from "@/server/providers/types";

describe("Watchlists & Server-Side Alerts (Phase 6)", () => {
  let service: AlertService;

  beforeEach(() => {
    inMemoryAlerts.clear();
    inMemoryTriggerHistory.length = 0;
    service = new AlertService();
  });

  const sampleObservation: NormalizedFareObservation = {
    id: "obs-1",
    routeId: "DEL-BOM",
    originAirport: "DEL",
    destinationAirport: "BOM",
    providerName: "easemytrip",
    providerType: "flight_availability",
    departureDate: "2026-11-30",
    returnDate: null,
    tripType: "one_way",
    passengers: 1,
    cabin: "economy",
    fareAmount: 5800,
    observedPrice: 5800,
    currency: "INR",
    baseFare: 4200,
    taxes: 1600,
    additionalFees: null,
    baggage: "15 kg",
    fareConditions: "Non-refundable",
    fareClass: "Economy",
    airlineCode: "6E",
    airlineName: "IndiGo",
    flightNumbers: ["6E2185"],
    flightIdentifier: "6E2185",
    departureTimes: ["06:15"],
    arrivalTimes: ["08:30"],
    durationMinutes: [135],
    stops: [0],
    providerSourceReference: "emt-1",
    observedAt: new Date(),
    collectionRunId: "run-1",
    dataQualityStatus: "verified",
    validationWarnings: [],
    sourceType: "live",
    collectionStatus: "completed",
  };

  it("should trigger target price alert when observed fare <= target price", () => {
    const alert = service.createAlert({
      originAirport: "DEL",
      destinationAirport: "BOM",
      departureDate: "2026-11-30",
      tripType: "one_way",
      cabin: "economy",
      passengers: 1,
      currency: "INR",
      triggerType: "target_price",
      targetPrice: 6000, // Observed fare 5800 is <= 6000
      channels: ["in_app"],
      cooldownHours: 24,
    });

    const result = service.evaluateAlert(alert, [sampleObservation]);
    expect(result.triggered).toBe(true);
    expect(result.observedFare).toBe(5800);
    expect(result.event).toBeDefined();
    expect(result.event?.channel).toBe("in_app");
    expect(result.event?.deliveryStatus).toBe("delivered");
    expect(alert.triggerCount).toBe(1);
    expect(alert.lastTriggeredAt).toBeDefined();
  });

  it("should not trigger target price alert when observed fare > target price", () => {
    const alert = service.createAlert({
      originAirport: "DEL",
      destinationAirport: "BOM",
      departureDate: "2026-11-30",
      tripType: "one_way",
      cabin: "economy",
      passengers: 1,
      currency: "INR",
      triggerType: "target_price",
      targetPrice: 5000, // Observed fare 5800 is > 5000
      channels: ["in_app"],
      cooldownHours: 24,
    });

    const result = service.evaluateAlert(alert, [sampleObservation]);
    expect(result.triggered).toBe(false);
    expect(alert.triggerCount).toBe(0);
  });

  it("should trigger percentage drop alert relative to baseline", () => {
    const alert = service.createAlert({
      originAirport: "DEL",
      destinationAirport: "BOM",
      departureDate: "2026-11-30",
      tripType: "one_way",
      cabin: "economy",
      passengers: 1,
      currency: "INR",
      triggerType: "percentage_drop",
      baselinePrice: 7000,
      percentageDrop: 15, // 15% drop from 7000 is 5950. 5800 is below 5950!
      channels: ["in_app"],
      cooldownHours: 24,
    });

    const result = service.evaluateAlert(alert, [sampleObservation]);
    expect(result.triggered).toBe(true);
    expect(result.observedFare).toBe(5800);
    expect(result.reason).toContain("dropped by 17.1% from baseline");
  });

  it("should enforce idempotency and cooldown window to prevent duplicate notifications", () => {
    const alert = service.createAlert({
      originAirport: "DEL",
      destinationAirport: "BOM",
      departureDate: "2026-11-30",
      tripType: "one_way",
      cabin: "economy",
      passengers: 1,
      currency: "INR",
      triggerType: "target_price",
      targetPrice: 6000,
      channels: ["in_app"],
      cooldownHours: 24,
    });

    // First evaluation: triggers
    const res1 = service.evaluateAlert(alert, [sampleObservation]);
    expect(res1.triggered).toBe(true);

    // Second evaluation immediately after: suppressed by cooldown!
    const res2 = service.evaluateAlert(alert, [sampleObservation]);
    expect(res2.triggered).toBe(false);
    expect(res2.reason).toContain("cooldown is active");
    expect(alert.triggerCount).toBe(1); // Not incremented again
  });

  it("should report honest unconfigured status when email credentials are not set", () => {
    // Delete any RESEND_API_KEY from env
    delete process.env.RESEND_API_KEY;
    delete process.env.SMTP_HOST;

    const alert = service.createAlert({
      originAirport: "DEL",
      destinationAirport: "BOM",
      departureDate: "2026-11-30",
      tripType: "one_way",
      cabin: "economy",
      passengers: 1,
      currency: "INR",
      triggerType: "target_price",
      targetPrice: 6000,
      channels: ["email"],
      notificationEmail: "traveler@example.com",
      cooldownHours: 24,
    });

    const result = service.evaluateAlert(alert, [sampleObservation]);
    expect(result.triggered).toBe(true);
    expect(result.event?.channel).toBe("email");
    expect(result.event?.deliveryStatus).toBe("unconfigured");

    const config = service.getNotificationConfigState();
    expect(config.emailAvailable).toBe(false);
    expect(config.emailConfigMessage).toContain("unconfigured");
  });

  it("should support pausing and resuming alerts", () => {
    const alert = service.createAlert({
      originAirport: "DEL",
      destinationAirport: "BOM",
      departureDate: "2026-11-30",
      tripType: "one_way",
      cabin: "economy",
      passengers: 1,
      currency: "INR",
      triggerType: "target_price",
      targetPrice: 6000,
      channels: ["in_app"],
    });

    // Pause alert
    service.pauseAlert(alert.id);
    expect(alert.status).toBe("paused");

    // Paused alert must not trigger
    const res = service.evaluateAlert(alert, [sampleObservation]);
    expect(res.triggered).toBe(false);
    expect(res.reason).toContain("Alert is not active");

    // Resume alert
    service.resumeAlert(alert.id);
    expect(alert.status).toBe("active");
  });

  it("should support deleting alerts", () => {
    const alert = service.createAlert({
      originAirport: "DEL",
      destinationAirport: "BOM",
      departureDate: "2026-11-30",
      tripType: "one_way",
      cabin: "economy",
      passengers: 1,
      currency: "INR",
      triggerType: "target_price",
      targetPrice: 6000,
      channels: ["in_app"],
    });

    expect(service.getAlert(alert.id)).toBeDefined();
    const deleted = service.deleteAlert(alert.id);
    expect(deleted).toBe(true);
    expect(service.getAlert(alert.id)).toBeUndefined();
  });
});

