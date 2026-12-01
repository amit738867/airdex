import type { CabinClass, TripType } from "@/domain/airfare/types";

export type AlertTriggerType = "target_price" | "percentage_drop";
export type AlertStatus = "active" | "paused" | "triggered" | "expired";
export type NotificationChannel = "in_app" | "email";

export interface PriceAlert {
  id: string;
  userId?: string;
  originAirport: string;
  destinationAirport: string;
  departureDate: string;
  returnDate?: string | null;
  tripType: TripType;
  cabin: CabinClass;
  passengers: number;
  currency: string;
  triggerType: AlertTriggerType;
  targetPrice?: number | null; // Used when triggerType === "target_price"
  percentageDrop?: number | null; // e.g. 10 for 10% drop relative to baseline
  baselinePrice?: number | null; // Reference price when alert was created
  status: AlertStatus;
  channels: NotificationChannel[];
  notificationEmail?: string | null;
  lastEvaluatedAt?: Date | null;
  lastTriggeredAt?: Date | null;
  triggerCount: number;
  cooldownHours: number; // Hours before the same alert can trigger again (idempotency/anti-spam)
  createdAt: Date;
  updatedAt: Date;
}

export interface AlertTriggerEvent {
  id: string;
  alertId: string;
  observedFare: number;
  targetOrBaselineFare: number;
  currency: string;
  triggeredAt: Date;
  channel: NotificationChannel;
  deliveryStatus: "delivered" | "failed" | "unconfigured";
  message: string;
  disclaimer: string;
}

export interface WatchlistItem {
  id: string;
  userId?: string;
  originAirport: string;
  destinationAirport: string;
  departureDate: string;
  returnDate?: string | null;
  tripType: TripType;
  cabin: CabinClass;
  passengers: number;
  label?: string | null;
  alertId?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationConfigState {
  inAppAvailable: boolean;
  emailAvailable: boolean;
  emailConfigMessage: string;
}

export interface AlertEvaluationResult {
  alertId: string;
  triggered: boolean;
  reason: string;
  observedFare?: number;
  event?: AlertTriggerEvent;
}

