"use client";

import { useTranslations } from "next-intl";

import { AuthHeading, AuthLayout } from "@/components/auth-layout";
import { Button } from "@/components/ui/button";

/** Shown by the service worker when a page navigation fails: logo, message and Retry. */
export function OfflineScreen() {
  const t = useTranslations();
  return (
    <AuthLayout appName={t("common.appName")}>
      <AuthHeading title={t("offline.title")} description={t("offline.description")} />
      <Button type="button" size="lg" className="h-14 rounded-[18px]" onClick={() => window.location.reload()}>
        {t("offline.retry")}
      </Button>
    </AuthLayout>
  );
}
