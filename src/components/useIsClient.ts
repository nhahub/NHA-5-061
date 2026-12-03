"use client";

// True only in the browser (false during server rendering), without a setState-in-effect.
// Used for things that depend on the visitor's time zone, like <input type="datetime-local">.
import { useSyncExternalStore } from "react";

/** Nothing to listen to: the answer never changes after the page loads. */
const subscribe = () => () => {};

/** true in the browser, false while rendering on the server. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
