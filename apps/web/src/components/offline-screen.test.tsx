import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { renderWithIntl } from "@/test/render";

import { OfflineScreen } from "./offline-screen";

describe("OfflineScreen", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows the message and reloads the page on Retry", async () => {
    const reload = vi.fn();
    vi.stubGlobal("location", { ...window.location, reload });
    renderWithIntl(<OfflineScreen />);

    expect(screen.getByRole("heading", { name: "You're offline" })).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Retry" }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("is localized", () => {
    renderWithIntl(<OfflineScreen />, { locale: "es" });
    expect(screen.getByRole("heading", { name: "Sin conexión" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
  });
});
