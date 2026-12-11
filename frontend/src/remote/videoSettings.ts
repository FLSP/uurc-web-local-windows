import {
  STREAMER_FPS_VALUES,
  STREAMER_VIDEO_QUALITY_VALUES,
  type StreamerScreenResolutionInput,
} from "@uurc/shared/streamerProtocol";

/** 帧率（Hz），与 STREAMER_FPS_VALUES 一一对应。 */
export const VIDEO_FPS_OPTIONS = [30, 60, 90, 144] as const;
export type VideoFps = (typeof VIDEO_FPS_OPTIONS)[number];

/** 推流分辨率预设。"auto" 表示跟随被控端默认（沿用原有行为）。 */
export const VIDEO_RESOLUTION_OPTIONS = [
  { key: "auto", label: "自动", resolution: null },
  { key: "1280x720", label: "720p (1280×720)", resolution: { width: 1280, height: 720 } },
  { key: "1920x1080", label: "1080p (1920×1080)", resolution: { width: 1920, height: 1080 } },
  { key: "2560x1440", label: "1440p (2560×1440)", resolution: { width: 2560, height: 1440 } },
  { key: "3840x2160", label: "4K (3840×2160)", resolution: { width: 3840, height: 2160 } },
] as const satisfies readonly { key: string; label: string; resolution: StreamerScreenResolutionInput | null }[];
export type VideoResolutionKey = (typeof VIDEO_RESOLUTION_OPTIONS)[number]["key"];

/** 画质档位。"custom" 时使用 bitrateKbps 指定的自定义最大码率。 */
export const VIDEO_QUALITY_OPTIONS = [
  { key: "fast", label: "流畅", value: STREAMER_VIDEO_QUALITY_VALUES.VideoQuality_Fast },
  { key: "general", label: "标清", value: STREAMER_VIDEO_QUALITY_VALUES.VideoQuality_General },
  { key: "hd", label: "高清", value: STREAMER_VIDEO_QUALITY_VALUES.VideoQuality_HD },
  { key: "bluray", label: "蓝光", value: STREAMER_VIDEO_QUALITY_VALUES.VideoQuality_Bluray },
  { key: "custom", label: "自定义码率", value: STREAMER_VIDEO_QUALITY_VALUES.VideoQuality_Custom },
] as const;
export type VideoQualityKey = (typeof VIDEO_QUALITY_OPTIONS)[number]["key"];

export const VIDEO_BITRATE_MIN_KBPS = 1000;
export const VIDEO_BITRATE_MAX_KBPS = 50000;
export const VIDEO_BITRATE_STEP_KBPS = 500;

/**
 * 画面来源：
 * - virtual：使用虚拟屏，分辨率由控制端设定，不受被控电脑物理屏幕开关影响（默认）。
 * - physical：使用被控端物理屏幕，分辨率跟随该屏幕。
 */
export const VIDEO_SOURCE_OPTIONS = [
  { key: "virtual", label: "虚拟屏（推荐，分辨率可自由设置）" },
  { key: "physical", label: "物理屏（跟随被控端屏幕）" },
] as const;
export type VideoSourceKey = (typeof VIDEO_SOURCE_OPTIONS)[number]["key"];

export interface RemoteVideoSettings {
  fps: VideoFps;
  resolution: VideoResolutionKey;
  quality: VideoQualityKey;
  bitrateKbps: number;
  source: VideoSourceKey;
}

/** 默认值与改动前的硬编码行为一致：60fps、跟随本地分辨率、高清档位。 */
export const DEFAULT_REMOTE_VIDEO_SETTINGS: RemoteVideoSettings = {
  fps: 60,
  resolution: "auto",
  quality: "hd",
  bitrateKbps: 10000,
  source: "virtual",
};

/** 虚拟屏在"自动"分辨率时使用的默认尺寸。 */
const VIRTUAL_DISPLAY_AUTO_RESOLUTION = { width: 1920, height: 1080 };

export const VIDEO_SETTINGS_STORAGE_KEY = "uurc.videoSettings";

const FPS_TO_ENUM: Record<VideoFps, number> = {
  30: STREAMER_FPS_VALUES.FPS_30,
  60: STREAMER_FPS_VALUES.FPS_60,
  90: STREAMER_FPS_VALUES.FPS_90,
  144: STREAMER_FPS_VALUES.FPS_144,
};

export function clampBitrateKbps(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_REMOTE_VIDEO_SETTINGS.bitrateKbps;
  const stepped = Math.round(value / VIDEO_BITRATE_STEP_KBPS) * VIDEO_BITRATE_STEP_KBPS;
  return Math.min(VIDEO_BITRATE_MAX_KBPS, Math.max(VIDEO_BITRATE_MIN_KBPS, stepped));
}

/** 把界面设置映射为 buildDefaultStreamerConnectOptionsBase64 所需的参数。 */
export function toStreamerVideoParams(settings: RemoteVideoSettings): {
  fps: number;
  videoQuality: number;
  chooseResolution: StreamerScreenResolutionInput | null;
  maxCustomBitrate: number | undefined;
  forceVirtualDisplay: boolean;
  virtualDisplayModes: { width: number; height: number; fps: number }[] | undefined;
  virtualDisplayInitResolution: StreamerScreenResolutionInput | null;
} {
  const qualityOption = VIDEO_QUALITY_OPTIONS.find((option) => option.key === settings.quality) ?? VIDEO_QUALITY_OPTIONS[2];
  const resolutionOption = VIDEO_RESOLUTION_OPTIONS.find((option) => option.key === settings.resolution) ?? VIDEO_RESOLUTION_OPTIONS[0];
  const isCustom = qualityOption.key === "custom";
  const isVirtual = settings.source !== "physical";
  const fps = FPS_TO_ENUM[settings.fps] ?? STREAMER_FPS_VALUES.FPS_60;
  const virtualResolution = resolutionOption.resolution ?? VIRTUAL_DISPLAY_AUTO_RESOLUTION;
  return {
    fps,
    videoQuality: qualityOption.value,
    chooseResolution: resolutionOption.resolution ? { ...resolutionOption.resolution } : null,
    maxCustomBitrate: isCustom ? clampBitrateKbps(settings.bitrateKbps) : undefined,
    forceVirtualDisplay: isVirtual,
    virtualDisplayModes: isVirtual ? [{ ...virtualResolution, fps: settings.fps }] : undefined,
    virtualDisplayInitResolution: isVirtual ? { ...virtualResolution } : null,
  };
}

/** 读取本地保存的设置；字段缺失或非法时逐项回退到默认值。 */
export function parseRemoteVideoSettings(raw: unknown): RemoteVideoSettings {
  const source = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const fps = VIDEO_FPS_OPTIONS.find((value) => value === source.fps) ?? DEFAULT_REMOTE_VIDEO_SETTINGS.fps;
  const resolution =
    VIDEO_RESOLUTION_OPTIONS.find((option) => option.key === source.resolution)?.key ?? DEFAULT_REMOTE_VIDEO_SETTINGS.resolution;
  const quality = VIDEO_QUALITY_OPTIONS.find((option) => option.key === source.quality)?.key ?? DEFAULT_REMOTE_VIDEO_SETTINGS.quality;
  const bitrateKbps =
    typeof source.bitrateKbps === "number" ? clampBitrateKbps(source.bitrateKbps) : DEFAULT_REMOTE_VIDEO_SETTINGS.bitrateKbps;
  const videoSource =
    VIDEO_SOURCE_OPTIONS.find((option) => option.key === source.source)?.key ?? DEFAULT_REMOTE_VIDEO_SETTINGS.source;
  return { fps, resolution, quality, bitrateKbps, source: videoSource };
}

export function readRemoteVideoSettingsPref(): RemoteVideoSettings {
  try {
    const raw = globalThis.localStorage?.getItem(VIDEO_SETTINGS_STORAGE_KEY);
    return parseRemoteVideoSettings(raw ? JSON.parse(raw) : null);
  } catch {
    return DEFAULT_REMOTE_VIDEO_SETTINGS;
  }
}

export function writeRemoteVideoSettingsPref(settings: RemoteVideoSettings): void {
  try {
    globalThis.localStorage?.setItem(VIDEO_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // 忽略持久化失败（隐私模式等）。
  }
}
