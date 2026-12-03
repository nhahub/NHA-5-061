"use client";

// The unread notifications count, shared by every component that shows it (navbar bell,
// app sidebar, top bar), so the page asks the server once, not once per component.
// Starts with the count rendered on the server, then checks GET /api/notifications?countOnly=1
// every 30 seconds, when the tab becomes visible, and right after notifications are marked read.
import { useEffect, useSyncExternalStore } from "react";
import { NOTIFICATIONS_CHANGED } from "@/components/notification-events";

/** How often to ask the server (30 seconds). */
const REFRESH_MS = 30_000;

/** The shared state (one copy for the whole page). */
let count = 0;
let seeded = false;
let stopped = false;
const listeners = new Set<() => void>();

/** Change the count and tell every component that shows it. */
function set(next: number) {
  if (next === count) return;
  count = next;
  listeners.forEach((l) => l());
}

/** Ask the server for the current count. */
async function refresh() {
  if (stopped || document.visibilityState === "hidden") return; // don't poll in background tabs
  try {
    const res = await fetch("/api/notifications?countOnly=1", { cache: "no-store" });
    if (res.status === 401 || res.status === 403) {
      stopped = true; // logged out or suspended: stop asking
      return;
    }
    if (res.ok) set((await res.json()).unreadCount);
  } catch {
    // offline: try again next time
  }
}

/** The repeating 30-second check (runs only while something shows the count). */
let timer: ReturnType<typeof setInterval> | null = null;

/** A component starts showing the count. Returns the function that stops it. */
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    stopped = false;
    timer = setInterval(refresh, REFRESH_MS);
    window.addEventListener(NOTIFICATIONS_CHANGED, refresh);
    document.addEventListener("visibilitychange", refresh);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      if (timer) clearInterval(timer);
      timer = null;
      window.removeEventListener(NOTIFICATIONS_CHANGED, refresh);
      document.removeEventListener("visibilitychange", refresh);
    }
  };
}

/** `initial` is the server's count; a fresher server count (after a page refresh) replaces ours. */
export function useUnreadCount(initial: number) {
  useEffect(() => {
    seeded = true;
    set(initial);
  }, [initial]);
  return useSyncExternalStore(
    subscribe,
    () => (seeded ? count : initial),
    () => initial,
  );
}
