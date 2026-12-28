"use client";
import { track } from "@vercel/analytics";

export type TelemetryEvent = {
  name: string;
  props?: Record<string, string | number | boolean>;
  at: string;
};

const STORAGE_KEY = "kaviq_conversion_events";

declare global {
  interface Window {
    gtag?: (cmd: string, eventName: string, params?: Record<string, unknown>) => void;
  }
}

/**
 * Emits privacy-friendly conversion events to Vercel Analytics, optional GA4, and the local Studio Admin log.
 */
export function trackEvent(name: string, props?: Record<string, string | number | boolean>) {
  if (typeof window === "undefined") return;
  try {
    track(name, props);
  } catch {
    // Vercel analytics script may be blocked by ad blockers; stay silent
  }
  try {
    window.gtag?.("event", name, props);
  } catch {
    // Ignore optional gtag errors
  }
  try {
    const entry: TelemetryEvent = { name, props, at: new Date().toISOString() };
    const existing = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "[]") as TelemetryEvent[];
    const next = [entry, ...existing].slice(0, 25);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent("kaviq-analytics", { detail: entry }));
  } catch {
    // Ignore sessionStorage quotas / private browsing restrictions
  }
}

export function readTrackedEvents(): TelemetryEvent[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "[]") as TelemetryEvent[];
  } catch {
    return [];
  }
}
