import { expect, test } from "./fixtures";

// The service worker is registered by the production build only (the e2e
// server is the standalone build unless E2E_DEV is set).
test.describe("offline fallback", () => {
  test.skip(!!process.env.E2E_DEV, "the service worker is not registered under next dev");

  test("serves sw.js revalidated and scoped to the origin", async ({ request }) => {
    const response = await request.get("/sw.js");
    expect(response.ok()).toBe(true);
    expect(response.headers()["cache-control"]).toBe("no-cache");
    expect(response.headers()["service-worker-allowed"]).toBe("/");
  });

  test("shows the offline page when navigating without a connection, then recovers", async ({ page, context }) => {
    await page.goto("/");
    await expect(page.getByRole("navigation").first()).toBeVisible();

    // Wait for the worker to be active and controlling this page.
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

    await context.setOffline(true);
    await page.goto("/transactions").catch(() => {
      // A navigation answered by the worker may still be reported as aborted.
    });
    await expect(page.getByRole("heading", { name: "You're offline" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();

    await context.setOffline(false);
    await page.getByRole("button", { name: "Retry" }).click();
    await expect(page.getByRole("heading", { name: "You're offline" })).toBeHidden();
    await expect(page).toHaveURL(/\/transactions$/);
  });

  test("keeps only the offline page and its assets in Cache Storage", async ({ page }) => {
    await page.goto("/transactions");
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    // Navigate again so the worker refreshes its cache while data pages are being served.
    await page.goto("/accounts");

    const cached = await page.evaluate(async () => {
      const urls: string[] = [];
      for (const name of await caches.keys()) {
        for (const request of await (await caches.open(name)).keys()) urls.push(new URL(request.url).pathname);
      }
      return urls;
    });
    expect(cached).toContain("/offline");
    for (const pathname of cached) {
      expect(pathname === "/offline" || pathname.startsWith("/_next/static/")).toBe(true);
    }
  });
});
