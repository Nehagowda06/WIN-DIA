"use client";
import { useSyncExternalStore } from "react";
import { readConsent, subscribeConsent, type StoredConsent } from "./consent";

/** Live consent value. `null` on the server and before the visitor decides. */
export function useMarketingConsent(): StoredConsent {
  return useSyncExternalStore(subscribeConsent, readConsent, () => null);
}
