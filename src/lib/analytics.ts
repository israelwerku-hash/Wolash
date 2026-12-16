"use client";

import posthog from "posthog-js";

export type AnalyticsEventName =
  | "pair_created"
  | "partner_joined"
  | "study_completed"
  | "nudge_clicked"
  | "pro_clicked"
  | "pro_waitlist_joined";

export function trackEvent(
  event: AnalyticsEventName,
  properties?: Record<string, string | number | boolean | null | undefined>
) {
  if (typeof window === "undefined") return;
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
  try {
    posthog.capture(event, properties);
  } catch {
    // Non-blocking analytics
  }
}
