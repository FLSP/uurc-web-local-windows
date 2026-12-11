import { CLIENT_VERSION_FALLBACK, isValidClientVersion } from "@uurc/shared/clientVersion";

// 当前生效的客户端版本号。启动时由后端从官网检测后更新；检测失败时保持兜底版本。
let activeVersion: string = CLIENT_VERSION_FALLBACK;

export function getClientVersion(): string {
  return activeVersion;
}

/**
 * 向后端请求最新版本号。
 * force=true 时后端会绕过缓存重新检测（用于服务端报"版本较低"之后）。
 * 任何失败都静默保留当前版本，不影响主流程。
 */
export async function refreshClientVersion({ force = false }: { force?: boolean } = {}): Promise<string> {
  try {
    const response = await fetch(force ? "/api/client-version?force=1" : "/api/client-version");
    if (!response.ok) return activeVersion;
    const body = (await response.json()) as { version?: unknown };
    if (isValidClientVersion(body.version)) {
      activeVersion = body.version;
    }
  } catch {
    // 网络或后端不可用时沿用当前版本。
  }
  return activeVersion;
}
