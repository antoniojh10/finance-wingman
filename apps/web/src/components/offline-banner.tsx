"use client";

import { useOffline } from "next/offline";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

/** Small notice while the connection is down; the offline page says it already. */
export function OfflineBanner() {
  const offline = useOffline();
  const pathname = usePathname();
  const t = useTranslations("offline");
  if (!offline || pathname === "/offline") return null;
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-50 bg-foreground px-4 py-2 text-center text-sm text-background">
      {t("banner")}
    </div>
  );
}
