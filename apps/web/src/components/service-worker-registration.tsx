"use client";

import { useEffect } from "react";

/**
 * Registers the offline-fallback service worker (public/sw.js). Production
 * only, so `next dev` and HMR are never intercepted.
 */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // The offline fallback is a progressive enhancement; the app works without it.
    });
  }, []);

  return null;
}
