import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import manifest from "./manifest";

describe("manifest", () => {
  const m = manifest();

  it("describes a standalone app", () => {
    expect(m.name).toBe("Finance Wingman");
    expect(m.short_name).toBe("Wingman");
    expect(m.start_url).toBe("/");
    expect(m.scope).toBe("/");
    expect(m.display).toBe("standalone");
    expect(m.background_color).toBe("#f4f5fb");
    expect(m.theme_color).toBe("#f4f5fb");
  });

  it("declares 192, 512 and maskable icons that exist in public/", () => {
    const icons = m.icons ?? [];
    expect(icons.find((i) => i.sizes === "192x192")?.type).toBe("image/png");
    expect(icons.find((i) => i.sizes === "512x512" && !i.purpose)).toBeDefined();
    expect(icons.find((i) => i.sizes === "512x512" && i.purpose === "maskable")).toBeDefined();
    for (const icon of icons) {
      expect(existsSync(join(process.cwd(), "public", icon.src))).toBe(true);
    }
  });
});
