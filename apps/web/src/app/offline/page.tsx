import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { OfflineScreen } from "@/components/offline-screen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("offline");
  return { title: t("title") };
}

// Public and free of user data: the service worker stores this page.
export default function OfflinePage() {
  return <OfflineScreen />;
}
