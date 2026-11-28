import { afterEach, describe, expect, it, vi } from "vitest";

import { isIos, isStandalone } from "./pwa";

function mockMatchMedia(matches: boolean) {
  vi.stubGlobal("matchMedia", vi.fn().mockReturnValue({ matches }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, "standalone");
});

describe("isStandalone", () => {
  it("detects the standalone display mode", () => {
    mockMatchMedia(true);
    expect(isStandalone()).toBe(true);
  });

  it("detects iOS standalone", () => {
    mockMatchMedia(false);
    Object.defineProperty(navigator, "standalone", { value: true, configurable: true });
    expect(isStandalone()).toBe(true);
  });

  it("is false in a regular tab", () => {
    mockMatchMedia(false);
    expect(isStandalone()).toBe(false);
  });
});

describe("isIos", () => {
  it("matches iPhone user agents", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)");
    expect(isIos()).toBe(true);
  });

  it("does not match desktop Chrome", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (X11; Linux x86_64) Chrome/120");
    expect(isIos()).toBe(false);
  });
});
