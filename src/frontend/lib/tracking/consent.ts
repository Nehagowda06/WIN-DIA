/**
 * Marketing-consent storage (single source of truth).
 * Stored in localStorage as "granted" | "denied". Missing = undecided = NOT granted.
 * Every change dispatches the `windia-consent-change` event so the app reacts
 * immediately, with no page refresh.
 */

export const CONSENT_STORAGE_KEY = "windia_marketing_consent";
export const CONSENT_CHANGE_EVENT = "windia-consent-change";
/** Dispatch this event to re-open the consent banner (used by the footer link). */
export const CONSENT_OPEN_EVENT = "windia-open-consent";

export type ConsentStatus = "granted" | "denied";
/** null = not decided yet. */
export type StoredConsent = ConsentStatus | null;

export function parseConsent(raw: string | null | undefined): StoredConsent {
  return raw === "granted" || raw === "denied" ? raw : null;
}

export function readConsent(): StoredConsent {
  if (typeof window === "undefined") return null;
  try {
    return parseConsent(window.localStorage.getItem(CONSENT_STORAGE_KEY));
  } catch {
    return null; // storage blocked => behave as "not granted"
  }
}

export function writeConsent(status: ConsentStatus): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, status);
  } catch {
    // ignore: the event below still updates this tab
  }
  window.dispatchEvent(
    new CustomEvent(CONSENT_CHANGE_EVENT, { detail: { status } })
  );
}

/** For useSyncExternalStore: notifies on same-tab changes and on other tabs. */
export function subscribeConsent(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === CONSENT_STORAGE_KEY) onChange();
  };
  window.addEventListener(CONSENT_CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CONSENT_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
