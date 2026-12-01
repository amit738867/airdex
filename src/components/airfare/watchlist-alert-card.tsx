"use client";

import * as React from "react";
import { Bell, Check, AlertTriangle, Trash2, Pause, Play, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { PriceAlert, NotificationConfigState } from "@/server/alerts/types";

interface WatchlistAlertCardProps {
  originAirport: string;
  destinationAirport: string;
  departureDate: string;
  returnDate?: string | null;
  tripType: "round_trip" | "one_way";
  cabin: "economy" | "premium_economy" | "business" | "first";
  passengers: number;
  currentFare?: number;
  currency?: string;
}

export function WatchlistAlertCard({
  originAirport,
  destinationAirport,
  departureDate,
  returnDate,
  tripType,
  cabin,
  passengers,
  currentFare = 6000,
  currency = "INR",
}: WatchlistAlertCardProps) {
  const [alerts, setAlerts] = React.useState<PriceAlert[]>([]);
  const [configState, setConfigState] = React.useState<NotificationConfigState | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [creating, setCreating] = React.useState(false);
  const [triggerType, setTriggerType] = React.useState<"target_price" | "percentage_drop">("target_price");
  const [targetPrice, setTargetPrice] = React.useState<number>(Math.round(currentFare * 0.9));
  const [percentageDrop, setPercentageDrop] = React.useState<number>(10);
  const [email, setEmail] = React.useState<string>("");
  const [channels, setChannels] = React.useState<Array<"in_app" | "email">>(["in_app"]);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const currencySymbol = currency === "INR" ? "₹" : currency === "USD" ? "$" : `${currency} `;

  const loadAlerts = React.useCallback(async () => {
    try {
      const res = await fetch("/api/alerts");
      const data = await res.json();
      if (data.alerts) {
        // Filter alerts relevant to this route
        const routeAlerts = (data.alerts as PriceAlert[]).filter(
          (a) =>
            a.originAirport === originAirport &&
            a.destinationAirport === destinationAirport &&
            a.departureDate === departureDate
        );
        setAlerts(routeAlerts);
      }
      if (data.notificationConfig) {
        setConfigState(data.notificationConfig);
      }
    } catch (err) {
      console.warn("Failed to load alerts:", err);
    } finally {
      setLoading(false);
    }
  }, [originAirport, destinationAirport, departureDate]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      void loadAlerts();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadAlerts]);

  // Create alert handler
  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originAirport,
          destinationAirport,
          departureDate,
          returnDate,
          tripType,
          cabin,
          passengers,
          currency,
          triggerType,
          targetPrice: triggerType === "target_price" ? targetPrice : undefined,
          percentageDrop: triggerType === "percentage_drop" ? percentageDrop : undefined,
          baselinePrice: currentFare,
          channels,
          notificationEmail: channels.includes("email") && email ? email : undefined,
        }),
      });

      if (res.ok) {
        setCreating(false);
        setSuccessMessage("Alert saved. Evaluated on the server using strictly comparable observations.");
        setTimeout(() => setSuccessMessage(null), 4000);
        await loadAlerts();
      }
    } catch (err) {
      console.warn("Failed to create alert:", err);
    } finally {
      setLoading(false);
    }
  };

  // Toggle pause/resume
  const handleToggleStatus = async (alert: PriceAlert) => {
    try {
      const newStatus = alert.status === "active" ? "paused" : "active";
      await fetch(`/api/alerts/${alert.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      await loadAlerts();
    } catch (err) {
      console.warn("Failed to update alert:", err);
    }
  };

  // Delete alert
  const handleDeleteAlert = async (alertId: string) => {
    try {
      await fetch(`/api/alerts/${alertId}`, { method: "DELETE" });
      await loadAlerts();
    } catch (err) {
      console.warn("Failed to delete alert:", err);
    }
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-lg font-black tracking-[-0.03em] text-foreground flex items-center gap-2">
            <Bell className="size-5 text-primary" />
            Watch Route & Set Alerts
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Server-side evaluation on comparable cohorts. Never spammed.
          </p>
        </div>
        {!creating && (
          <Button
            size="sm"
            onClick={() => setCreating(true)}
            className="flex items-center gap-1.5"
          >
            <Plus className="size-3.5" />
            New Alert
          </Button>
        )}
      </div>

      {successMessage && (
        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-2.5 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <Check className="size-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Honest Delivery Configuration Status */}
      {configState && !configState.emailAvailable && (
        <div className="rounded-lg bg-surface-subtle border border-border p-2.5 text-[11px] text-muted flex items-start gap-2">
          <AlertTriangle className="size-3.5 text-warning shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-foreground">Delivery Status: </span>
            {configState.emailConfigMessage}
          </div>
        </div>
      )}

      {/* Create Alert Form */}
      {creating && (
        <form onSubmit={handleCreateAlert} className="space-y-3 pt-2 border-t border-border">
          <div className="text-xs font-semibold text-foreground">Alert Condition</div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => setTriggerType("target_price")}
              className={`p-2.5 rounded-lg border text-left transition-colors ${
                triggerType === "target_price"
                  ? "border-primary bg-primary/10 text-primary font-semibold"
                  : "border-border text-muted hover:border-border-strong"
              }`}
            >
              Target Price Drop
              <span className="block text-[10px] font-normal opacity-80">Trigger when fare reaches or drops below price</span>
            </button>
            <button
              type="button"
              onClick={() => setTriggerType("percentage_drop")}
              className={`p-2.5 rounded-lg border text-left transition-colors ${
                triggerType === "percentage_drop"
                  ? "border-primary bg-primary/10 text-primary font-semibold"
                  : "border-border text-muted hover:border-border-strong"
              }`}
            >
              Percentage Drop
              <span className="block text-[10px] font-normal opacity-80">Trigger on % drop from baseline ({currencySymbol}{currentFare.toLocaleString()})</span>
            </button>
          </div>

          {triggerType === "target_price" ? (
            <div>
              <label className="text-[11px] text-muted block mb-1">Target Price ({currency})</label>
              <input
                type="number"
                value={targetPrice}
                onChange={(e) => setTargetPrice(Number(e.target.value))}
                min={100}
                required
                className="w-full text-sm rounded-lg border border-border bg-surface px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <span className="text-[10px] text-muted mt-1 block">
                Current observed fare: {currencySymbol}{currentFare.toLocaleString()}
              </span>
            </div>
          ) : (
            <div>
              <label className="text-[11px] text-muted block mb-1">Percentage Drop (%)</label>
              <input
                type="number"
                value={percentageDrop}
                onChange={(e) => setPercentageDrop(Number(e.target.value))}
                min={1}
                max={90}
                required
                className="w-full text-sm rounded-lg border border-border bg-surface px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <span className="text-[10px] text-muted mt-1 block">
                Triggers when price drops below {currencySymbol}{Math.round(currentFare * (1 - percentageDrop / 100)).toLocaleString()}
              </span>
            </div>
          )}

          {/* Delivery Channels */}
          <div>
            <label className="text-[11px] text-muted block mb-1">Notification Channels</label>
            <div className="space-y-1.5 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={channels.includes("in_app")}
                  onChange={(e) => {
                    if (e.target.checked) setChannels((c) => [...c, "in_app"]);
                    else setChannels((c) => c.filter((x) => x !== "in_app"));
                  }}
                  className="rounded text-primary"
                />
                <span>In-app notifications (active)</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={channels.includes("email")}
                  onChange={(e) => {
                    if (e.target.checked) setChannels((c) => [...c, "email"]);
                    else setChannels((c) => c.filter((x) => x !== "email"));
                  }}
                  className="rounded text-primary"
                />
                <span>Email alerts {configState?.emailAvailable ? "(gateway ready)" : "(gateway unconfigured)"}</span>
              </label>
            </div>
          </div>

          {channels.includes("email") && (
            <div>
              <label className="text-[11px] text-muted block mb-1">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your.email@example.com"
                required={channels.includes("email")}
                className="w-full text-sm rounded-lg border border-border bg-surface px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setCreating(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={loading}>
              Save Alert
            </Button>
          </div>
        </form>
      )}

      {/* List Existing Alerts */}
      <div className="space-y-2 pt-1">
        {alerts.length === 0 && !creating ? (
          <p className="text-xs text-muted text-center py-2">
            No active alerts configured for this route yet.
          </p>
        ) : (
          alerts.map((alert) => (
            <div
              key={alert.id}
              className="flex items-center justify-between p-3 rounded-lg border border-border bg-surface-subtle/50 text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant={alert.status === "active" ? "brand" : "neutral"}>
                    {alert.status}
                  </Badge>
                  <span className="font-semibold text-foreground">
                    {alert.triggerType === "target_price"
                      ? `Target: ${currencySymbol}${(alert.targetPrice ?? 0).toLocaleString()}`
                      : `Drop >= ${alert.percentageDrop}%`}
                  </span>
                </div>
                <div className="text-[11px] text-muted flex items-center gap-3">
                  <span>Triggers: {alert.triggerCount}</span>
                  <span>Cooldown: {alert.cooldownHours}h</span>
                  <span>Channels: {alert.channels.join(", ")}</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  className="size-7 p-0"
                  onClick={() => handleToggleStatus(alert)}
                  title={alert.status === "active" ? "Pause alert" : "Resume alert"}
                >
                  {alert.status === "active" ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="size-7 p-0 text-red-500 hover:text-red-700"
                  onClick={() => handleDeleteAlert(alert.id)}
                  title="Delete alert"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
