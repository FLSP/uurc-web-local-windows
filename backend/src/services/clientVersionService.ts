import {
  CLIENT_VERSION_FALLBACK,
  OFFICIAL_DOWNLOAD_PAGE_URL,
  compareClientVersions,
  isValidClientVersion,
  parseOfficialWindowsVersion,
} from "@uurc/shared";

type FetchLike = typeof fetch;

export type ClientVersionSource = "override" | "official" | "cache" | "fallback";

export interface ClientVersionInfo {
  version: string;
  source: ClientVersionSource;
  checkedAt: string | null;
}

export interface ClientVersionServiceOptions {
  fetcher?: FetchLike;
  now?: () => number;
  /** 成功检测后的缓存时长，默认 6 小时。 */
  ttlMs?: number;
  /** 检测失败后的退避时长，默认 10 分钟，避免反复请求官网。 */
  failureBackoffMs?: number;
  /** 强制刷新的最小间隔，默认 60 秒，防止前端被异常刷新打爆官网。 */
  forceMinIntervalMs?: number;
  fallbackVersion?: string;
  sourceUrl?: string;
  /** 通过环境变量 UU_CLIENT_VERSION 手动指定版本时使用。 */
  overrideVersion?: string;
  timeoutMs?: number;
}

const DEFAULT_TTL_MS = 6 * 60 * 60 * 1000;
const DEFAULT_FAILURE_BACKOFF_MS = 10 * 60 * 1000;
const DEFAULT_FORCE_MIN_INTERVAL_MS = 60 * 1000;
const DEFAULT_TIMEOUT_MS = 10_000;

/**
 * 自动跟随官网最新版本号的服务。
 * - 版本只会升高，不会低于内置的兜底版本。
 * - 检测失败时沿用上一次成功的结果，没有则使用兜底版本，不影响主流程。
 */
export class ClientVersionService {
  private readonly fetcher: FetchLike;
  private readonly now: () => number;
  private readonly ttlMs: number;
  private readonly failureBackoffMs: number;
  private readonly forceMinIntervalMs: number;
  private readonly fallbackVersion: string;
  private readonly sourceUrl: string;
  private readonly overrideVersion: string | undefined;
  private readonly timeoutMs: number;

  private detected: { version: string; checkedAt: number } | null = null;
  private lastAttemptAt: number | null = null;
  private lastAttemptFailed = false;
  private inFlight: Promise<void> | null = null;

  constructor(options: ClientVersionServiceOptions = {}) {
    this.fetcher = options.fetcher ?? fetch;
    this.now = options.now ?? Date.now;
    this.ttlMs = options.ttlMs ?? DEFAULT_TTL_MS;
    this.failureBackoffMs = options.failureBackoffMs ?? DEFAULT_FAILURE_BACKOFF_MS;
    this.forceMinIntervalMs = options.forceMinIntervalMs ?? DEFAULT_FORCE_MIN_INTERVAL_MS;
    this.fallbackVersion = options.fallbackVersion ?? CLIENT_VERSION_FALLBACK;
    this.sourceUrl = options.sourceUrl ?? OFFICIAL_DOWNLOAD_PAGE_URL;
    this.overrideVersion = isValidClientVersion(options.overrideVersion) ? options.overrideVersion : undefined;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  async getVersion({ force = false }: { force?: boolean } = {}): Promise<ClientVersionInfo> {
    if (this.overrideVersion) {
      return { version: this.overrideVersion, source: "override", checkedAt: null };
    }
    if (this.needsRefresh(force)) {
      await this.refresh();
    }
    return this.snapshot();
  }

  private needsRefresh(force: boolean): boolean {
    const now = this.now();
    if (this.inFlight) return false;
    if (this.lastAttemptAt === null) return true;
    const elapsed = now - this.lastAttemptAt;
    if (force) return elapsed >= this.forceMinIntervalMs;
    if (this.lastAttemptFailed) return elapsed >= this.failureBackoffMs;
    return !this.detected || now - this.detected.checkedAt >= this.ttlMs;
  }

  private refresh(): Promise<void> {
    if (!this.inFlight) {
      this.inFlight = this.fetchOfficialVersion().finally(() => {
        this.inFlight = null;
      });
    }
    return this.inFlight;
  }

  private async fetchOfficialVersion(): Promise<void> {
    this.lastAttemptAt = this.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await this.fetcher(this.sourceUrl, { signal: controller.signal });
      if (!response.ok) throw new Error(`official page returned HTTP ${response.status}`);
      const html = await response.text();
      const parsed = parseOfficialWindowsVersion(html);
      if (!parsed) throw new Error("Windows softwareVersion not found on official page");
      // 只取更高的版本，避免官网页面暂时回退导致降级。
      const version = compareClientVersions(parsed, this.fallbackVersion) >= 0 ? parsed : this.fallbackVersion;
      this.detected = { version, checkedAt: this.lastAttemptAt };
      this.lastAttemptFailed = false;
    } catch {
      this.lastAttemptFailed = true;
    } finally {
      clearTimeout(timeout);
    }
  }

  private snapshot(): ClientVersionInfo {
    if (this.detected && !this.lastAttemptFailed) {
      return {
        version: this.detected.version,
        source: "official",
        checkedAt: new Date(this.detected.checkedAt).toISOString(),
      };
    }
    if (this.detected) {
      return {
        version: this.detected.version,
        source: "cache",
        checkedAt: new Date(this.detected.checkedAt).toISOString(),
      };
    }
    return { version: this.fallbackVersion, source: "fallback", checkedAt: null };
  }
}
