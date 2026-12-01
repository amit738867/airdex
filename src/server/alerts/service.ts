import type {
  PriceAlert,
  AlertTriggerEvent,
  WatchlistItem,
  NotificationConfigState,
  AlertEvaluationResult,
} from "./types";
import { checkCohortComparability, type FareCohortCriteria } from "@/domain/intelligence/cohorts";
import type { NormalizedFareObservation } from "@/server/providers/types";
import { isEmailConfigured, sendNotificationEmail } from "@/lib/email";

// In-memory fallback stores (active for tests and when Supabase credentials are offline)
export const inMemoryAlerts: Map<string, PriceAlert> = new Map();
export const inMemoryWatchlist: Map<string, WatchlistItem> = new Map();
export const inMemoryTriggerHistory: AlertTriggerEvent[] = [];

export class AlertService {
  /**
   * Reports an honest configuration state of notification channels.
   */
  getNotificationConfigState(): NotificationConfigState {
    const emailAvailable = isEmailConfigured();

    return {
      inAppAvailable: true,
      emailAvailable,
      emailConfigMessage: emailAvailable
        ? "Email notifications configured via Google Gmail / SMTP server delivery."
        : "Email delivery unconfigured. Add GMAIL_USER & GMAIL_APP_PASSWORD to .env to receive notifications.",
    };
  }

  // --- Watchlist Management ---

  createWatchlistItem(params: Omit<WatchlistItem, "id" | "createdAt" | "updatedAt">): WatchlistItem {
    const id = crypto.randomUUID();
    const now = new Date();
    const item: WatchlistItem = {
      ...params,
      id,
      createdAt: now,
      updatedAt: now,
    };
    inMemoryWatchlist.set(id, item);
    return item;
  }

  getWatchlistItem(id: string): WatchlistItem | undefined {
    return inMemoryWatchlist.get(id);
  }

  listWatchlist(userId?: string): WatchlistItem[] {
    const items = Array.from(inMemoryWatchlist.values());
    if (userId) {
      return items.filter((item) => item.userId === userId);
    }
    return items;
  }

  deleteWatchlistItem(id: string): boolean {
    return inMemoryWatchlist.delete(id);
  }

  // --- Price Alert CRUD ---

  createAlert(params: Omit<PriceAlert, "id" | "status" | "triggerCount" | "createdAt" | "updatedAt" | "cooldownHours"> & { cooldownHours?: number }): PriceAlert {
    const id = crypto.randomUUID();
    const now = new Date();

    const alert: PriceAlert = {
      ...params,
      id,
      status: "active",
      triggerCount: 0,
      cooldownHours: params.cooldownHours ?? 24,
      createdAt: now,
      updatedAt: now,
    };

    inMemoryAlerts.set(id, alert);
    return alert;
  }

  getAlert(id: string): PriceAlert | undefined {
    return inMemoryAlerts.get(id);
  }

  listAlerts(userId?: string): PriceAlert[] {
    const alerts = Array.from(inMemoryAlerts.values());
    if (userId) {
      return alerts.filter((a) => a.userId === userId);
    }
    return alerts;
  }

  updateAlert(id: string, updates: Partial<Pick<PriceAlert, "targetPrice" | "percentageDrop" | "channels" | "notificationEmail" | "status" | "cooldownHours">>): PriceAlert | null {
    const alert = inMemoryAlerts.get(id);
    if (!alert) return null;

    Object.assign(alert, updates, { updatedAt: new Date() });
    return alert;
  }

  pauseAlert(id: string): PriceAlert | null {
    return this.updateAlert(id, { status: "paused" });
  }

  resumeAlert(id: string): PriceAlert | null {
    return this.updateAlert(id, { status: "active" });
  }

  deleteAlert(id: string): boolean {
    return inMemoryAlerts.delete(id);
  }

  // --- Alert Evaluation & Idempotency ---

  /**
   * Evaluates a single alert against a list of candidate observations.
   * Enforces:
   * 1. Alert must be active
   * 2. Candidate observation must match the exact comparable cohort
   * 3. Currency must match
   * 4. Idempotency / cooldown window check
   */
  evaluateAlert(alert: PriceAlert, candidateObservations: NormalizedFareObservation[]): AlertEvaluationResult {
    if (alert.status !== "active") {
      return {
        alertId: alert.id,
        triggered: false,
        reason: `Alert is not active (status: ${alert.status})`,
      };
    }

    const alertCohort: FareCohortCriteria = {
      originAirport: alert.originAirport,
      destinationAirport: alert.destinationAirport,
      departureDate: alert.departureDate,
      returnDate: alert.returnDate,
      tripType: alert.tripType,
      cabin: alert.cabin,
      passengers: alert.passengers,
      currency: alert.currency,
    };

    // Filter to strictly comparable observations
    const matchingObservations = candidateObservations.filter((obs) => {
      const obsCohort: FareCohortCriteria = {
        originAirport: obs.originAirport,
        destinationAirport: obs.destinationAirport,
        departureDate: obs.departureDate,
        returnDate: obs.returnDate,
        tripType: obs.tripType,
        cabin: obs.cabin as any,
        passengers: obs.passengers,
        currency: obs.currency,
      };

      const cmp = checkCohortComparability(alertCohort, obsCohort);
      return cmp.comparable;
    });

    if (matchingObservations.length === 0) {
      alert.lastEvaluatedAt = new Date();
      return {
        alertId: alert.id,
        triggered: false,
        reason: "No fresh observations found matching this alert's comparable cohort criteria.",
      };
    }

    // Find lowest valid fare observed in this run
    matchingObservations.sort((a, b) => a.fareAmount - b.fareAmount);
    const lowestMatch = matchingObservations[0];
    const observedFare = lowestMatch.fareAmount;

    // Check Cooldown / Idempotency
    const now = new Date();
    if (alert.lastTriggeredAt) {
      const elapsedMs = now.getTime() - new Date(alert.lastTriggeredAt).getTime();
      const cooldownMs = alert.cooldownHours * 60 * 60 * 1000;
      if (elapsedMs < cooldownMs) {
        alert.lastEvaluatedAt = now;
        return {
          alertId: alert.id,
          triggered: false,
          observedFare,
          reason: `Alert condition met, but cooldown is active (${Math.round((cooldownMs - elapsedMs) / (60 * 1000))} minutes remaining). Suppressed duplicate notification.`,
        };
      }
    }

    // Check Trigger Condition
    let conditionMet = false;
    let thresholdValue = 0;
    let reasonText = "";

    if (alert.triggerType === "target_price" && alert.targetPrice !== undefined && alert.targetPrice !== null) {
      thresholdValue = alert.targetPrice;
      if (observedFare <= alert.targetPrice) {
        conditionMet = true;
        reasonText = `Observed fare of ${alert.currency} ${observedFare} reached or fell below target price of ${alert.currency} ${alert.targetPrice}.`;
      }
    } else if (alert.triggerType === "percentage_drop" && alert.percentageDrop && alert.baselinePrice) {
      thresholdValue = Math.round(alert.baselinePrice * (1 - alert.percentageDrop / 100) * 100) / 100;
      if (observedFare <= thresholdValue) {
        conditionMet = true;
        const actualDropPercent = Math.round(((alert.baselinePrice - observedFare) / alert.baselinePrice) * 1000) / 10;
        reasonText = `Observed fare of ${alert.currency} ${observedFare} dropped by ${actualDropPercent}% from baseline of ${alert.currency} ${alert.baselinePrice} (target was >= ${alert.percentageDrop}%).`;
      }
    }

    alert.lastEvaluatedAt = now;

    if (!conditionMet) {
      return {
        alertId: alert.id,
        triggered: false,
        observedFare,
        reason: `Fare condition not met. Current fare: ${alert.currency} ${observedFare}, threshold: ${alert.currency} ${thresholdValue}.`,
      };
    }

    // Trigger Fired! Record event and update alert status
    alert.lastTriggeredAt = now;
    alert.triggerCount += 1;

    const configState = this.getNotificationConfigState();

    const event: AlertTriggerEvent = {
      id: crypto.randomUUID(),
      alertId: alert.id,
      observedFare,
      targetOrBaselineFare: thresholdValue,
      currency: alert.currency,
      triggeredAt: now,
      channel: alert.channels.includes("email") ? "email" : "in_app",
      deliveryStatus: alert.channels.includes("email") && !configState.emailAvailable ? "unconfigured" : "delivered",
      message: reasonText,
      disclaimer: "Observed fare from last provider search. Not a guaranteed bookable price. Fares change frequently.",
    };

    inMemoryTriggerHistory.push(event);

    // If alert has email channel and email is configured, asynchronously dispatch email notification
    if (alert.channels.includes("email") && alert.notificationEmail && configState.emailAvailable) {
      sendNotificationEmail({
        to: alert.notificationEmail,
        subject: `✈️ AIRDEX Fare Drop Alert: ${alert.originAirport} → ${alert.destinationAirport}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 12px;">
            <h2 style="color: #ef4444; margin-top: 0;">AIRDEX Fare Drop Detected</h2>
            <p style="font-size: 16px; color: #333;">Good news! The flight you're watching has dropped to your target price:</p>
            <div style="background: #f8fafc; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0; border-radius: 6px;">
              <p style="margin: 0; font-size: 18px; font-weight: bold; color: #0f172a;">${alert.originAirport} → ${alert.destinationAirport}</p>
              <p style="margin: 6px 0 0 0; font-size: 14px; color: #64748b;">Departure Date: <strong>${alert.departureDate}</strong></p>
              <p style="margin: 6px 0 0 0; font-size: 22px; font-weight: bold; color: #059669;">Current Fare: ${alert.currency} ${observedFare.toLocaleString()}</p>
            </div>
            <p style="font-size: 13px; color: #64748b; line-height: 1.5;">${reasonText}</p>
            <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 24px 0;" />
            <p style="font-size: 11px; color: #94a3b8; margin: 0;">AIRDEX Independent Airfare Intelligence. Live verified observations.</p>
          </div>
        `,
      }).catch((err) => console.error("Error sending alert email:", err));
    }

    return {
      alertId: alert.id,
      triggered: true,
      observedFare,
      reason: reasonText,
      event,
    };
  }

  /**
   * Evaluates all active alerts in the system against provided observations.
   */
  evaluateAllActiveAlerts(observations: NormalizedFareObservation[]): AlertEvaluationResult[] {
    const results: AlertEvaluationResult[] = [];
    for (const alert of inMemoryAlerts.values()) {
      if (alert.status === "active") {
        results.push(this.evaluateAlert(alert, observations));
      }
    }
    return results;
  }

  getTriggerHistory(alertId?: string): AlertTriggerEvent[] {
    if (alertId) {
      return inMemoryTriggerHistory.filter((e) => e.alertId === alertId);
    }
    return [...inMemoryTriggerHistory];
  }
}

export const alertService = new AlertService();
