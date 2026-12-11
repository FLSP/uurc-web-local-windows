import { VERSION_NAME } from "./constants.js";

/** 官方下载页：页面的 JSON-LD 中为各平台客户端列出了 softwareVersion。 */
export const OFFICIAL_DOWNLOAD_PAGE_URL = "https://uuyc.163.com/download/";

/** 内置的兜底版本。运行时检测到的官方版本若更低，不会降级使用。 */
export const CLIENT_VERSION_FALLBACK = VERSION_NAME;

const VERSION_PATTERN = /^\d+\.\d+\.\d+$/;
const VERSION_REJECTED_PATTERN = /版本(较低|过低)/;

/**
 * 从官方下载页 HTML 中解析 Windows 客户端的 softwareVersion。
 * 页面中每个平台是一个不含嵌套花括号的 JSON-LD 对象，按 operatingSystem 精确匹配。
 */
export function parseOfficialWindowsVersion(html: string): string | null {
  const objects = html.match(/\{[^{}]*\}/g) ?? [];
  for (const object of objects) {
    if (!/"operatingSystem"\s*:\s*"Windows"/.test(object)) continue;
    const match = object.match(/"softwareVersion"\s*:\s*"([^"]+)"/);
    if (match && VERSION_PATTERN.test(match[1])) return match[1];
  }
  return null;
}

export function isValidClientVersion(value: unknown): value is string {
  return typeof value === "string" && VERSION_PATTERN.test(value);
}

/** 按数字段比较两个 x.y.z 版本：a > b 返回正数，相等返回 0，a < b 返回负数。 */
export function compareClientVersions(a: string, b: string): number {
  const left = a.split(".").map(Number);
  const right = b.split(".").map(Number);
  for (let index = 0; index < 3; index += 1) {
    const diff = (left[index] ?? 0) - (right[index] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** 服务端以"控制端版本较低"拒绝请求时返回 true。 */
export function isClientVersionRejection(message: string | null | undefined): boolean {
  return typeof message === "string" && VERSION_REJECTED_PATTERN.test(message);
}
