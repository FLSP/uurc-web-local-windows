import { describe, expect, it } from "vitest";
import { STREAMER_FPS_VALUES, STREAMER_VIDEO_QUALITY_VALUES } from "@uurc/shared/streamerProtocol";
import {
  DEFAULT_REMOTE_VIDEO_SETTINGS,
  VIDEO_BITRATE_MAX_KBPS,
  VIDEO_BITRATE_MIN_KBPS,
  clampBitrateKbps,
  parseRemoteVideoSettings,
  toStreamerVideoParams,
} from "../src/remote/videoSettings.js";

describe("remote video settings", () => {
  it("defaults use the virtual display at 1080p60 with HD quality", () => {
    expect(toStreamerVideoParams(DEFAULT_REMOTE_VIDEO_SETTINGS)).toEqual({
      fps: STREAMER_FPS_VALUES.FPS_60,
      videoQuality: STREAMER_VIDEO_QUALITY_VALUES.VideoQuality_HD,
      chooseResolution: null,
      maxCustomBitrate: undefined,
      forceVirtualDisplay: true,
      virtualDisplayModes: [{ width: 1920, height: 1080, fps: 60 }],
      virtualDisplayInitResolution: { width: 1920, height: 1080 },
    });
  });

  it("maps a custom quality with resolution and clamped bitrate", () => {
    expect(
      toStreamerVideoParams({ fps: 144, resolution: "2560x1440", quality: "custom", bitrateKbps: 999999, source: "virtual" }),
    ).toMatchObject({
      fps: STREAMER_FPS_VALUES.FPS_144,
      videoQuality: STREAMER_VIDEO_QUALITY_VALUES.VideoQuality_Custom,
      chooseResolution: { width: 2560, height: 1440 },
      maxCustomBitrate: VIDEO_BITRATE_MAX_KBPS,
      forceVirtualDisplay: true,
      virtualDisplayModes: [{ width: 2560, height: 1440, fps: 144 }],
      virtualDisplayInitResolution: { width: 2560, height: 1440 },
    });
  });

  it("ignores the bitrate unless the custom quality is selected", () => {
    expect(
      toStreamerVideoParams({ fps: 30, resolution: "1280x720", quality: "fast", bitrateKbps: 8000, source: "virtual" }),
    ).toMatchObject({
      fps: STREAMER_FPS_VALUES.FPS_30,
      videoQuality: STREAMER_VIDEO_QUALITY_VALUES.VideoQuality_Fast,
      chooseResolution: { width: 1280, height: 720 },
      maxCustomBitrate: undefined,
    });
  });

  it("uses the physical display and leaves virtual display fields unset when selected", () => {
    expect(
      toStreamerVideoParams({ fps: 60, resolution: "auto", quality: "hd", bitrateKbps: 10000, source: "physical" }),
    ).toEqual({
      fps: STREAMER_FPS_VALUES.FPS_60,
      videoQuality: STREAMER_VIDEO_QUALITY_VALUES.VideoQuality_HD,
      chooseResolution: null,
      maxCustomBitrate: undefined,
      forceVirtualDisplay: false,
      virtualDisplayModes: undefined,
      virtualDisplayInitResolution: null,
    });
  });

  it("clamps and rounds bitrate values", () => {
    expect(clampBitrateKbps(10)).toBe(VIDEO_BITRATE_MIN_KBPS);
    expect(clampBitrateKbps(8260)).toBe(8500);
    expect(clampBitrateKbps(Number.NaN)).toBe(DEFAULT_REMOTE_VIDEO_SETTINGS.bitrateKbps);
  });

  it("falls back per field when stored settings are invalid", () => {
    expect(parseRemoteVideoSettings({ fps: 75, resolution: "8k", quality: "custom", bitrateKbps: "x", source: "nope" })).toEqual({
      fps: DEFAULT_REMOTE_VIDEO_SETTINGS.fps,
      resolution: DEFAULT_REMOTE_VIDEO_SETTINGS.resolution,
      quality: "custom",
      bitrateKbps: DEFAULT_REMOTE_VIDEO_SETTINGS.bitrateKbps,
      source: DEFAULT_REMOTE_VIDEO_SETTINGS.source,
    });
    expect(parseRemoteVideoSettings(null)).toEqual(DEFAULT_REMOTE_VIDEO_SETTINGS);
  });
});
