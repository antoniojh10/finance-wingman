import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { renderWithIntl } from "@/test/render";

import { OfflineBanner } from "./offline-banner";

let offline = false;
let pathname = "/";

vi.mock("next/offline", () => ({ useOffline: () => offline }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

describe("OfflineBanner", () => {
  it("shows a status message while offline", () => {
    offline = true;
    pathname = "/transactions";
    renderWithIntl(<OfflineBanner />);
    expect(screen.getByRole("status")).toHaveTextContent("You're offline");
  });

  it("renders nothing while online", () => {
    offline = false;
    renderWithIntl(<OfflineBanner />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("stays hidden on the offline page itself", () => {
    offline = true;
    pathname = "/offline";
    renderWithIntl(<OfflineBanner />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
