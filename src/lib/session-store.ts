"use client";

import { useSyncExternalStore } from "react";

/**
 * sessionStorage as a React external store: one guest seat + cart per browser tab,
 * SSR-safe (server snapshot is null) and shared across components without effects.
 */
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

export function readSession(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null; // storage unavailable (private mode / blocked)
  }
}

export function writeSession(key: string, value: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function useSessionValue(key: string) {
  return useSyncExternalStore(
    subscribe,
    () => readSession(key),
    () => null,
  );
}

const noopSubscribe = () => () => {};

/** false during SSR + hydration, true once running in the browser. */
export function useIsClient() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

export function useOrigin() {
  return useSyncExternalStore(
    noopSubscribe,
    () => window.location.origin,
    () => "",
  );
}
