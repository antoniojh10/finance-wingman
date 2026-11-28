import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ServiceWorkerRegistration } from "./service-worker-registration";

function stubServiceWorker() {
  const register = vi.fn().mockResolvedValue({});
  Object.defineProperty(navigator, "serviceWorker", { value: { register }, configurable: true });
  return register;
}

describe("ServiceWorkerRegistration", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    Reflect.deleteProperty(navigator, "serviceWorker");
  });

  it("registers /sw.js in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const register = stubServiceWorker();
    render(<ServiceWorkerRegistration />);
    expect(register).toHaveBeenCalledWith("/sw.js", { scope: "/", updateViaCache: "none" });
  });

  it("does nothing outside production", () => {
    vi.stubEnv("NODE_ENV", "development");
    const register = stubServiceWorker();
    render(<ServiceWorkerRegistration />);
    expect(register).not.toHaveBeenCalled();
  });

  it("ignores a failed registration", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const register = stubServiceWorker();
    register.mockRejectedValue(new Error("blocked"));
    expect(() => render(<ServiceWorkerRegistration />)).not.toThrow();
    await Promise.resolve();
  });
});
