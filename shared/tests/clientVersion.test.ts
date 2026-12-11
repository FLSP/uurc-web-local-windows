import { describe, expect, it } from "vitest";

import {
  CLIENT_VERSION_FALLBACK,
  compareClientVersions,
  isClientVersionRejection,
  parseOfficialWindowsVersion,
} from "../src/clientVersion.js";

// 结构与官网下载页 JSON-LD 一致：Windows 在前，macOS 版本不同，用于确认只取 Windows。
const DOWNLOAD_PAGE = `
<script type="application/ld+json">[
{"@type":"SoftwareApplication","name":"网易UU远程 macOS 版客户端","operatingSystem":"macOS","softwareVersion":"4.48.4","dateModified":"2026-11-23"},
{"@type":"SoftwareApplication","name":"网易UU远程 Windows 版客户端","operatingSystem":"Windows","softwareVersion":"4.48.3","dateModified":"2026-11-23"}
]</script>
<p class="version"> 当前版本：V 4.48.3 </p>`;

describe("client version detection", () => {
  it("reads the Windows softwareVersion from the official download page", () => {
    expect(parseOfficialWindowsVersion(DOWNLOAD_PAGE)).toBe("4.48.3");
  });

  it("returns null when no Windows entry exists", () => {
    expect(parseOfficialWindowsVersion('{"operatingSystem":"macOS","softwareVersion":"4.48.4"}')).toBeNull();
    expect(parseOfficialWindowsVersion("<html>maintenance</html>")).toBeNull();
  });

  it("ignores malformed version strings", () => {
    expect(parseOfficialWindowsVersion('{"operatingSystem":"Windows","softwareVersion":"latest"}')).toBeNull();
  });

  it("compares versions numerically", () => {
    expect(compareClientVersions("4.48.3", "4.9.0")).toBeGreaterThan(0);
    expect(compareClientVersions("4.9.0", "4.48.3")).toBeLessThan(0);
    expect(compareClientVersions("4.48.3", "4.48.3")).toBe(0);
  });

  it("recognises the server's 'client version too low' rejection", () => {
    expect(isClientVersionRejection("控制端版本较低，请更新到最新版后再试")).toBe(true);
    expect(isClientVersionRejection("设备不在线")).toBe(false);
    expect(isClientVersionRejection(undefined)).toBe(false);
  });

  it("keeps a bundled fallback version", () => {
    expect(CLIENT_VERSION_FALLBACK).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
