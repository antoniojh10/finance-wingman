import { describe, expect, it } from "vitest";

import nextConfig from "../next.config";

describe("next.config headers", () => {
  it("serves sw.js revalidated and allowed to control the whole origin", async () => {
    const rules = await nextConfig.headers?.();
    const rule = rules?.find((r) => r.source === "/sw.js");
    const headers = Object.fromEntries((rule?.headers ?? []).map((h) => [h.key, h.value]));
    expect(headers["Cache-Control"]).toBe("no-cache");
    expect(headers["Service-Worker-Allowed"]).toBe("/");
    expect(headers["Content-Type"]).toContain("javascript");
  });
});
