"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Current time that re-renders every `intervalMs` so timers and countdowns stay live.
 * SSR-safe: the server snapshot is 0 (screens using it render after client data loads).
 */
export function useNow(intervalMs = 1000) {
  const subscribe = useCallback(
    (cb: () => void) => {
      const id = setInterval(cb, intervalMs);
      return () => clearInterval(id);
    },
    [intervalMs],
  );
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / intervalMs) * intervalMs,
    () => 0,
  );
}
