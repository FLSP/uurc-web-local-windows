import { describe, expect, it, vi } from "vitest";

import { ClientVersionService } from "../src/services/clientVersionService.js";

const PAGE = (version: string) =>
  `{"@type":"SoftwareApplication","name":"网易UU远程 Windows 版客户端","operatingSystem":"Windows","softwareVersion":"${version}"}`;

function pageFetcher(versions: string[]) {
  let index = 0;
  return vi.fn(async () => {
    const version = versions[Math.min(index, versions.length - 1)];
    index += 1;
    if (version === "ERROR") throw new Error("network down");
    return new Response(PAGE(version), { status: 200 });
  });
}

describe("ClientVersionService", () => {
  it("uses the official version when detection succeeds", async () => {
    const service = new ClientVersionService({ fetcher: pageFetcher(["4.50.1"]), fallbackVersion: "4.48.3" });
    expect(await service.getVersion()).toMatchObject({ version: "4.50.1", source: "official" });
  });

  it("never downgrades below the bundled fallback", async () => {
    const service = new ClientVersionService({ fetcher: pageFetcher(["4.40.0"]), fallbackVersion: "4.48.3" });
    expect(await service.getVersion()).toMatchObject({ version: "4.48.3", source: "official" });
  });

  it("falls back when the official page cannot be read", async () => {
    const service = new ClientVersionService({ fetcher: pageFetcher(["ERROR"]), fallbackVersion: "4.48.3" });
    expect(await service.getVersion()).toMatchObject({ version: "4.48.3", source: "fallback" });
  });

  it("keeps the last good version when a later refresh fails", async () => {
    let now = 0;
    const fetcher = pageFetcher(["4.50.1", "ERROR"]);
    const service = new ClientVersionService({
      fetcher,
      now: () => now,
      ttlMs: 1000,
      failureBackoffMs: 1000,
      forceMinIntervalMs: 1000,
      fallbackVersion: "4.48.3",
    });
    await service.getVersion();
    now = 2000;
    expect(await service.getVersion({ force: true })).toMatchObject({ version: "4.50.1", source: "cache" });
  });

  it("caches results within the TTL", async () => {
    let now = 0;
    const fetcher = pageFetcher(["4.50.1"]);
    const service = new ClientVersionService({ fetcher, now: () => now, ttlMs: 1000, fallbackVersion: "4.48.3" });
    await service.getVersion();
    now = 500;
    await service.getVersion();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("rate-limits forced refreshes", async () => {
    let now = 0;
    const fetcher = pageFetcher(["4.50.1"]);
    const service = new ClientVersionService({ fetcher, now: () => now, forceMinIntervalMs: 60_000, fallbackVersion: "4.48.3" });
    await service.getVersion();
    now = 10_000;
    await service.getVersion({ force: true });
    expect(fetcher).toHaveBeenCalledTimes(1);
    now = 70_000;
    await service.getVersion({ force: true });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("honours the UU_CLIENT_VERSION override without fetching", async () => {
    const fetcher = pageFetcher(["4.50.1"]);
    const service = new ClientVersionService({ fetcher, overrideVersion: "4.99.0", fallbackVersion: "4.48.3" });
    expect(await service.getVersion()).toMatchObject({ version: "4.99.0", source: "override" });
    expect(fetcher).not.toHaveBeenCalled();
  });
});
