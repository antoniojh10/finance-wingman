"use client";

import { DownloadIcon, SmartphoneIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { isIos, isStandalone, type BeforeInstallPromptEvent } from "@/lib/pwa";

type Mode = "pending" | "installed" | "ios" | "generic";

/**
 * Guidance to install the app: a native prompt where the browser offers one,
 * manual steps on iOS, and a generic hint elsewhere. Shows a confirmation
 * once it runs as an installed app.
 */
export function InstallAppCard() {
  const t = useTranslations("settings");
  const [mode, setMode] = useState<Mode>("pending");
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    // Detection needs browser APIs, so it runs after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(isStandalone() ? "installed" : isIos() ? "ios" : "generic");

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setPromptEvent(null);
      setMode("installed");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!promptEvent) return;
    await promptEvent.prompt();
    await promptEvent.userChoice;
    // The event can only be used once.
    setPromptEvent(null);
  }

  if (mode === "pending") return null;
  const showPrompt = mode !== "installed" && promptEvent !== null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t("installTitle")}</h2>
        </CardTitle>
        <CardDescription>{t(mode === "installed" ? "installInstalled" : "installDescription")}</CardDescription>
      </CardHeader>
      {mode !== "installed" && (
        <CardContent>
          {showPrompt ? (
            <Button type="button" size="lg" className="w-full" onClick={install}>
              <DownloadIcon />
              {t("installButton")}
            </Button>
          ) : mode === "ios" ? (
            <p className="flex items-start gap-2.5 text-sm leading-relaxed">
              <SmartphoneIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              {t("installIos")}
            </p>
          ) : (
            <p className="text-sm leading-relaxed text-muted-foreground">{t("installGeneric")}</p>
          )}
        </CardContent>
      )}
    </Card>
  );
}
