
import posthog from "posthog-js";

export function initAnalytics() {
  const key = (window as any).POSTHOG_API_KEY || import.meta.env.VITE_POSTHOG_API_KEY;
  const host = (window as any).POSTHOG_HOST || import.meta.env.VITE_POSTHOG_HOST || "https://us.i.posthog.com";
  if (!key) {
    console.warn("[analytics] Missing PostHog key (VITE_POSTHOG_API_KEY). Analytics disabled.");
    return;
  }
  posthog.init(key, { api_host: host, capture_pageview: true, capture_pageleave: true });
}

export { posthog };
