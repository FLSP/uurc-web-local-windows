import { afterEach, describe, expect, it, vi } from "vitest";
import { CLIENT_VERSION_FALLBACK } from "@uurc/shared/clientVersion";

import { getClientVersion, refreshClientVersion } from "../src/uu/clientVersion.js";

describe("frontend client version", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("adopts the version reported by the backend", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ version: "4.50.1", source: "official" }))));
    expect(await refreshClientVersion()).toBe("4.50.1");
    expect(getClientVersion()).toBe("4.50.1");
  });

  it("requests a forced refresh when asked", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ version: "4.50.2" })));
    vi.stubGlobal("fetch", fetchMock);
    await refreshClientVersion({ force: true });
    expect(fetchMock).toHaveBeenCalledWith("/api/client-version?force=1");
  });

  it("keeps the current version when the backend is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("not found", { status: 404 })));
    const before = getClientVersion();
    expect(await refreshClientVersion()).toBe(before);
  });

  it("ignores malformed version values", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ version: "<script>" }))));
    expect(await refreshClientVersion()).not.toBe("<script>");
    expect(getClientVersion()).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("exposes a fallback version before any refresh", () => {
    expect(CLIENT_VERSION_FALLBACK).toMatch(/^\d+\.\d+\.\d+$/);
  });
});

describe("version rejection auto-retry", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("refreshes the version and retries once when the server says the client is too old", async () => {
    const { BrowserUuClient } = await import("../src/uu/uuClient.js");
    const sentVersions: string[] = [];
    const transport = {
      request: vi.fn(async (request: { headers: Record<string, string> }) => {
        sentVersions.push(request.headers["X-Param-VN"]);
        const rejected = sentVersions.length === 1;
        return {
          status: 200,
          headers: {},
          body: rejected ? { code: 1, msg: "控制端版本较低，请更新到最新版后再试" } : { code: 0, msg: "ok" },
        };
      }),
    };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ version: "4.60.0" }))));

    const client = new BrowserUuClient(transport as never);
    const result = await client.signedRequest({ method: "POST", path: "/api/v1/room/join/by_device/x", requireAuth: false });

    expect(transport.request).toHaveBeenCalledTimes(2);
    expect(sentVersions[1]).toBe("4.60.0");
    expect(result.body).toEqual({ code: 0, msg: "ok" });
  });

  it("does not retry when the official version has not changed", async () => {
    const { BrowserUuClient } = await import("../src/uu/uuClient.js");
    const transport = {
      request: vi.fn(async () => ({ status: 200, headers: {}, body: { code: 1, msg: "控制端版本较低" } })),
    };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ version: getClientVersion() }))));

    const client = new BrowserUuClient(transport as never);
    await client.signedRequest({ method: "POST", path: "/api/v1/room/join/by_device/x", requireAuth: false });

    expect(transport.request).toHaveBeenCalledTimes(1);
  });
});
