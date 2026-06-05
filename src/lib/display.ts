import type { ExchangeScopeValue } from "./validation";

export const EXCHANGE_STATUS_LABELS: Record<string, string> = {
  OPEN: "Open for sign-ups",
  MATCHED: "Matched",
  CLOSED: "Closed",
};

export const SHIPMENT_STATUS_LABELS: Record<string, string> = {
  PENDING: "Not sent yet",
  SHIPPED: "Shipped",
  RECEIVED: "Received",
};

/** Human-readable label for an exchange's scope, including a region suffix. */
export function scopeLabel(
  scope: ExchangeScopeValue,
  region?: string | null,
): string {
  if (scope === "LOCAL") return "Local";
  if (scope === "REGIONAL") return region ? `Regional · ${region}` : "Regional";
  return "International";
}

/** Short, locale-stable date formatting (avoids server/client mismatch). */
export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
