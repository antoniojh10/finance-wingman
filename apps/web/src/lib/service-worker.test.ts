// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";

import { beforeEach, describe, expect, it, vi } from "vitest";

const source = readFileSync(path.join(process.cwd(), "public/sw.js"), "utf8");
const ORIGIN = "https://app.test";
const OFFLINE_HTML = '<html><script src="/_next/static/chunks/a.js"></script><link href="/_next/static/css/b.css"></html>';

type Handler = (event: Record<string, unknown>) => void;

function fakeCaches() {
  const stores = new Map<string, Map<string, Response>>();
  const keyOf = (input: string | Request) => new URL(typeof input === "string" ? input : input.url, ORIGIN).toString();
  const open = async (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name)!;
    return {
      put: async (input: string | Request, response: Response) => void store.set(keyOf(input), response),
      keys: async () => [...store.keys()].map((url) => new Request(url)),
      delete: async (input: string | Request) => store.delete(keyOf(input)),
    };
  };
  return {
    stores,
    open,
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
    match: async (input: string | Request) => {
      for (const store of stores.values()) {
        const hit = store.get(keyOf(input));
        if (hit) return hit.clone();
      }
      return undefined;
    },
  };
}

// Loads public/sw.js against a fake worker scope.
function loadWorker(network: (url: string, init?: RequestInit) => Promise<Response>) {
  const handlers: Record<string, Handler> = {};
  const caches = fakeCaches();
  const fetchMock = vi.fn((input: string | Request, init?: RequestInit) =>
    network(typeof input === "string" ? new URL(input, ORIGIN).toString() : input.url, init),
  );
  const self = {
    location: new URL(ORIGIN),
    skipWaiting: vi.fn(async () => {}),
    clients: { claim: vi.fn(async () => {}) },
    addEventListener: (type: string, handler: Handler) => (handlers[type] = handler),
  };
  new Function("self", "caches", "fetch", source)(self, caches, fetchMock);

  async function dispatch(type: string, extra: Record<string, unknown> = {}) {
    const waits: Promise<unknown>[] = [];
    let response: Promise<Response> | undefined;
    handlers[type]({
      ...extra,
      waitUntil: (p: Promise<unknown>) => waits.push(p),
      respondWith: (p: Promise<Response>) => (response = p),
    });
    await Promise.all(waits);
    return response;
  }
  const fetchEvent = (url: string, { method = "GET", mode = "cors" } = {}) => ({
    request: { url, method, mode },
  });
  return { caches, self, fetchMock, dispatch, fetchEvent };
}

const online = async (url: string) => {
  if (url === `${ORIGIN}/offline`) return new Response(OFFLINE_HTML, { status: 200 });
  if (url.includes("/_next/static/")) return new Response("asset", { status: 200 });
  return new Response("<html>account data</html>", { status: 200 });
};
const down = async () => {
  throw new TypeError("Failed to fetch");
};

async function cachedUrls(caches: ReturnType<typeof fakeCaches>) {
  return [...[...caches.stores.values()].flatMap((store) => [...store.keys()])].sort();
}

describe("service worker", () => {
  let worker: ReturnType<typeof loadWorker>;

  beforeEach(() => {
    worker = loadWorker(online);
  });

  it("precaches only /offline and the static assets it references, then takes over", async () => {
    await worker.dispatch("install");
    expect(await cachedUrls(worker.caches)).toEqual([
      `${ORIGIN}/_next/static/chunks/a.js`,
      `${ORIGIN}/_next/static/css/b.css`,
      `${ORIGIN}/offline`,
    ]);
    expect(worker.self.skipWaiting).toHaveBeenCalled();
  });

  it("fails the install without touching the cache when an asset is unavailable", async () => {
    worker = loadWorker(async (url) => (url.endsWith("b.css") ? new Response("", { status: 404 }) : online(url)));
    await expect(worker.dispatch("install")).rejects.toThrow();
    expect(await cachedUrls(worker.caches)).toEqual([]);
  });

  it("deletes old caches and claims clients on activate", async () => {
    await worker.dispatch("install");
    await (await worker.caches.open("wingman-offline-v0")).put("/offline", new Response("old"));
    await worker.dispatch("activate");
    expect(await worker.caches.keys()).toEqual(["wingman-offline-v1"]);
    expect(worker.self.clients.claim).toHaveBeenCalled();
  });

  it("serves /offline when a navigation fails and never caches the page it fetched", async () => {
    await worker.dispatch("install");
    const before = await cachedUrls(worker.caches);

    const ok = await worker.dispatch("fetch", worker.fetchEvent(`${ORIGIN}/transactions`, { mode: "navigate" }));
    expect(await (await ok)!.text()).toBe("<html>account data</html>");
    expect(await cachedUrls(worker.caches)).toEqual(before);

    worker = loadWorker(down);
    await (await worker.caches.open("wingman-offline-v1")).put("/offline", new Response(OFFLINE_HTML));
    const offline = await worker.dispatch("fetch", worker.fetchEvent(`${ORIGIN}/transactions`, { mode: "navigate" }));
    expect(await (await offline)!.text()).toBe(OFFLINE_HTML);
  });

  it("does not replace server errors with the offline page", async () => {
    worker = loadWorker(async () => new Response("boom", { status: 500 }));
    const response = await worker.dispatch("fetch", worker.fetchEvent(`${ORIGIN}/`, { mode: "navigate" }));
    expect((await response)!.status).toBe(500);
  });

  it.each([
    ["an API call", `${ORIGIN}/api/v1/transactions`, {}],
    ["an RSC request", `${ORIGIN}/transactions?_rsc=abc`, {}],
    ["a Server Action", `${ORIGIN}/transactions`, { method: "POST" }],
    ["a cross-origin request", "https://other.test/x.js", {}],
    ["an uncached static asset path outside the build", `${ORIGIN}/icon-192.png`, {}],
  ])("leaves %s to the network and caches nothing", async (_name, url, options) => {
    const response = await worker.dispatch("fetch", worker.fetchEvent(url, options));
    expect(response).toBeUndefined();
    expect(worker.fetchMock).not.toHaveBeenCalled();
    expect(await cachedUrls(worker.caches)).toEqual([]);
  });

  it("serves precached build assets offline", async () => {
    await worker.dispatch("install");
    const offline = loadWorker(down);
    await (await offline.caches.open("wingman-offline-v1")).put("/_next/static/chunks/a.js", new Response("asset"));
    const response = await offline.dispatch("fetch", offline.fetchEvent(`${ORIGIN}/_next/static/chunks/a.js`));
    expect(await (await response)!.text()).toBe("asset");
  });

  it("does not store other build assets it merely proxies", async () => {
    await worker.dispatch("install");
    const before = await cachedUrls(worker.caches);
    const response = await worker.dispatch("fetch", worker.fetchEvent(`${ORIGIN}/_next/static/chunks/other.js`));
    expect(await (await response)!.text()).toBe("asset");
    expect(await cachedUrls(worker.caches)).toEqual(before);
  });
});
