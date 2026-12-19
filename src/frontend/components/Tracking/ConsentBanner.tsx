"use client";
/**
 * Marketing-consent banner. Accept and Decline carry equal weight.
 * Shown until the visitor chooses, and re-opened by the footer's
 * "Cookie preferences" link (CONSENT_OPEN_EVENT). Never shown in /admin.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import {
  CONSENT_OPEN_EVENT,
  writeConsent,
} from "@/src/frontend/lib/tracking/consent";
import { useMarketingConsent } from "@/src/frontend/lib/tracking/useMarketingConsent";
import styles from "./ConsentBanner.module.css";

const noopSubscribe = () => () => {};

export default function ConsentBanner() {
  // false on the server / during hydration, true afterwards: prevents the banner
  // flashing for visitors who already made a choice.
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const pathname = usePathname();
  const consent = useMarketingConsent();
  const [reopened, setReopened] = useState(false);

  useEffect(() => {
    const open = () => setReopened(true);
    window.addEventListener(CONSENT_OPEN_EVENT, open);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, open);
  }, []);

  if (!hydrated) return null;
  if (pathname?.startsWith("/admin")) return null;
  // `consent` is null before the visitor decides.
  if (consent !== null && !reopened) return null;

  const choose = (status: "granted" | "denied") => {
    writeConsent(status);
    setReopened(false);
  };

  return (
    <div className={styles.banner} role="dialog" aria-label="Cookie preferences">
      <p className={styles.text}>
        We use marketing cookies (Meta Pixel) to measure our ads and show you
        relevant offers. They are only used if you accept, and you can change
        your choice anytime from &ldquo;Cookie preferences&rdquo; in the footer.
      </p>
      <div className={styles.actions}>
        <button type="button" className={`${styles.btn} ${styles.decline}`} onClick={() => choose("denied")}>
          Decline
        </button>
        <button type="button" className={`${styles.btn} ${styles.accept}`} onClick={() => choose("granted")}>
          Accept
        </button>
      </div>
    </div>
  );
}
