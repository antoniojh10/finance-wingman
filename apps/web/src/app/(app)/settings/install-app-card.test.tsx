import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { renderWithIntl } from "@/test/render";

import { InstallAppCard } from "./install-app-card";

const chromeUa = "Mozilla/5.0 (X11; Linux x86_64) Chrome/120";
const iphoneUa = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1";

function setup({ standalone = false, ua = chromeUa }: { standalone?: boolean; ua?: string } = {}) {
  vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches: standalone }));
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(ua);
}

function installPromptEvent() {
  const event = new Event("beforeinstallprompt", { cancelable: true }) as Event & { prompt: ReturnType<typeof vi.fn>; userChoice: Promise<unknown> };
  event.prompt = vi.fn().mockResolvedValue(undefined);
  event.userChoice = Promise.resolve({ outcome: "accepted" });
  return event;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("InstallAppCard", () => {
  it("offers the native install prompt when the browser provides one", async () => {
    setup();
    const user = userEvent.setup();
    renderWithIntl(<InstallAppCard />);
    const event = installPromptEvent();
    act(() => {
      window.dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(true);

    await user.click(await screen.findByRole("button", { name: "Install" }));
    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Install" })).not.toBeInTheDocument();
  });

  it("shows the installed state after appinstalled", async () => {
    setup();
    renderWithIntl(<InstallAppCard />);
    act(() => {
      window.dispatchEvent(installPromptEvent());
    });
    expect(await screen.findByRole("button", { name: "Install" })).toBeInTheDocument();
    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(screen.getByText("Finance Wingman is installed on this device.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Install" })).not.toBeInTheDocument();
  });

  it("explains Add to Home Screen on iOS", async () => {
    setup({ ua: iphoneUa });
    renderWithIntl(<InstallAppCard />);
    expect(await screen.findByText(/Add to Home Screen/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Install" })).not.toBeInTheDocument();
  });

  it("says it is installed when already running standalone", async () => {
    setup({ standalone: true });
    renderWithIntl(<InstallAppCard />);
    expect(await screen.findByText("Finance Wingman is installed on this device.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Install" })).not.toBeInTheDocument();
  });

  it("falls back to a generic hint in other browsers", async () => {
    setup();
    renderWithIntl(<InstallAppCard />);
    expect(await screen.findByText(/Open your browser menu/)).toBeInTheDocument();
  });

  it("is localized", async () => {
    setup();
    renderWithIntl(<InstallAppCard />, { locale: "es" });
    expect(await screen.findByRole("heading", { name: "Instalar la app" })).toBeInTheDocument();
  });
});
