"use client";
/**
 * Mounted once in the root layout (via Providers). Responsibilities:
 *  - load the Pixel when (and only when) marketing consent is "granted";
 *  - revoke it when consent is withdrawn;
 *  - send ONE PageView per distinct pathname (initial load, Next.js client-side
 *    navigation, back/forward, and "consent accepted after the page was opened").
 * It renders nothing.
 */
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useMarketingConsent } from "@/src/frontend/lib/tracking/useMarketingConsent";
import { loadPixel, revokePixel, trackPageView } from "@/src/frontend/lib/tracking/metaPixel";
import { isTrackingExcludedPath } from "@/src/frontend/lib/tracking/eventData";

export default function MetaPixel() {
  const pathname = usePathname();
  const consent = useMarketingConsent();
  const lastPageViewPath = useRef<string | null>(null);

  // Consent -> load / revoke
  useEffect(() => {
    if (consent === "granted") loadPixel();
    else revokePixel();
  }, [consent]);

  // PageView: once per pathname while consent is granted.
  useEffect(() => {
    if (consent !== "granted") return;
    if (isTrackingExcludedPath(pathname)) {
      // Leaving a tracked page for an excluded one: forget it so that coming
      // back is counted as a new view.
      lastPageViewPath.current = null;
      return;
    }
    if (lastPageViewPath.current === pathname) return; // already counted
    lastPageViewPath.current = pathname;
    trackPageView();
  }, [pathname, consent]);

  return null;
}
