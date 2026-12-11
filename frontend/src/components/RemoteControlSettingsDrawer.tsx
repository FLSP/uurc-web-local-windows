import { CircleStop, LoaderCircle, Monitor, PlugZap } from "lucide-react";

import type { RemoteControlPageProps } from "../app/remoteControlPageProps.js";
import {
  VIDEO_BITRATE_MAX_KBPS,
  VIDEO_BITRATE_MIN_KBPS,
  VIDEO_BITRATE_STEP_KBPS,
  VIDEO_FPS_OPTIONS,
  VIDEO_QUALITY_OPTIONS,
  VIDEO_RESOLUTION_OPTIONS,
  VIDEO_SOURCE_OPTIONS,
  type RemoteVideoSettings,
  type VideoSourceKey,
  type VideoFps,
  type VideoQualityKey,
  type VideoResolutionKey,
} from "../remote/videoSettings.js";
import { ParticipantList } from "./ParticipantList.js";

export function RemoteControlSettingsDrawer({
  autoConnect,
  browserRtcReady,
  busy,
  connectionRouteMode,
  forceJoin,
  onAutoConnectChange,
  onConnectionRouteModeChange,
  onForceJoinChange,
  onSignalServerIndexChange,
  onSdpTransportModeChange,
  onVideoSettingsChange,
  onStartBrowserRemote,
  onStartSignalGateway,
  onStopSignalGateway,
  sdpTransportMode,
  selectedDevice,
  selectedParticipants,
  signalServerIndex,
  signalServerOptions,
  videoSettings,
}: Pick<
  RemoteControlPageProps,
  | "autoConnect"
  | "browserRtcReady"
  | "busy"
  | "connectionRouteMode"
  | "forceJoin"
  | "onAutoConnectChange"
  | "onConnectionRouteModeChange"
  | "onForceJoinChange"
  | "onSignalServerIndexChange"
  | "onSdpTransportModeChange"
  | "onVideoSettingsChange"
  | "onStartBrowserRemote"
  | "onStartSignalGateway"
  | "onStopSignalGateway"
  | "sdpTransportMode"
  | "selectedDevice"
  | "selectedParticipants"
  | "signalServerIndex"
  | "signalServerOptions"
  | "videoSettings"
>) {
  const updateVideoSettings = (patch: Partial<RemoteVideoSettings>) => onVideoSettingsChange({ ...videoSettings, ...patch });

  return (
    <details className="control-drawer">
      <summary>控制设置</summary>
      <label className="control-field auto-connect-field">
        <span className="control-field-label">进入设备自动连接</span>
        <input type="checkbox" checked={autoConnect} onChange={(event) => onAutoConnectChange(event.target.checked)} />
      </label>
      {selectedDevice ? (
        <div className="control-field">
          <span className="control-field-label">正在占用该设备的控制端</span>
          <ParticipantList participants={selectedParticipants} />
        </div>
      ) : null}
      {selectedDevice ? (
        <div className="control-field">
          <span className="control-field-label">加入模式</span>
          <fieldset className="join-mode-control" aria-label="加入模式">
            <label>
              <input type="radio" name="joinMode" checked={!forceJoin} onChange={() => onForceJoinChange(false)} />
              <span>普通加入</span>
            </label>
            <label>
              <input type="radio" name="joinMode" checked={forceJoin} onChange={() => onForceJoinChange(true)} />
              <span>接管控制</span>
            </label>
          </fieldset>
        </div>
      ) : null}

      <div className="control-field video-settings-field">
        <span className="control-field-label">画面参数</span>
        <label className="control-field select-field" htmlFor="video-source">
          <span className="control-field-label">画面来源</span>
          <select
            id="video-source"
            aria-label="画面来源"
            value={videoSettings.source}
            onChange={(event) => updateVideoSettings({ source: event.target.value as VideoSourceKey })}
          >
            {VIDEO_SOURCE_OPTIONS.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="control-field select-field" htmlFor="video-fps">
          <span className="control-field-label">帧率</span>
          <select
            id="video-fps"
            aria-label="帧率"
            value={videoSettings.fps}
            onChange={(event) => updateVideoSettings({ fps: Number(event.target.value) as VideoFps })}
          >
            {VIDEO_FPS_OPTIONS.map((fps) => (
              <option key={fps} value={fps}>
                {fps} fps
              </option>
            ))}
          </select>
        </label>
        <label className="control-field select-field" htmlFor="video-resolution">
          <span className="control-field-label">分辨率</span>
          <select
            id="video-resolution"
            aria-label="分辨率"
            value={videoSettings.resolution}
            onChange={(event) => updateVideoSettings({ resolution: event.target.value as VideoResolutionKey })}
          >
            {VIDEO_RESOLUTION_OPTIONS.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="control-field select-field" htmlFor="video-quality">
          <span className="control-field-label">画质档位</span>
          <select
            id="video-quality"
            aria-label="画质档位"
            value={videoSettings.quality}
            onChange={(event) => updateVideoSettings({ quality: event.target.value as VideoQualityKey })}
          >
            {VIDEO_QUALITY_OPTIONS.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        {videoSettings.quality === "custom" ? (
          <label className="control-field" htmlFor="video-bitrate">
            <span className="control-field-label">最大码率（kbps）</span>
            <input
              id="video-bitrate"
              aria-label="最大码率"
              type="number"
              min={VIDEO_BITRATE_MIN_KBPS}
              max={VIDEO_BITRATE_MAX_KBPS}
              step={VIDEO_BITRATE_STEP_KBPS}
              value={videoSettings.bitrateKbps}
              onChange={(event) => {
                const parsed = Number(event.target.value);
                if (Number.isFinite(parsed)) updateVideoSettings({ bitrateKbps: parsed });
              }}
            />
          </label>
        ) : null}
        <small className="control-field-hint">画面参数在下次连接时生效，修改后请重新连接。</small>
      </div>

      <details className="control-subdrawer">
        <summary>高级设置（调试用）</summary>
        <div className="transport-actions">
          <button onClick={onStartSignalGateway} disabled={busy !== null}>
            {busy === "signal-start" ? <LoaderCircle className="spin" size={17} /> : <PlugZap size={17} />}
            手动启动连接服务
          </button>
          <button onClick={onStopSignalGateway} disabled={busy !== null}>
            {busy === "signal-stop" ? <LoaderCircle className="spin" size={17} /> : <CircleStop size={17} />}
            手动断开连接
          </button>
          <button onClick={onStartBrowserRemote} disabled={!browserRtcReady}>
            {busy === "browser-remote-start" ? <LoaderCircle className="spin" size={17} /> : <Monitor size={17} />}
            手动启动画面
          </button>
        </div>
        {signalServerOptions.length > 0 ? (
          <label className="control-field select-field" htmlFor="signal-server-index">
            <span className="control-field-label">信令入口</span>
            <select
              id="signal-server-index"
              aria-label="信令入口"
              value={signalServerIndex}
              onChange={(event) => onSignalServerIndexChange(Number(event.target.value))}
            >
              {signalServerOptions.map((server, index) => (
                <option key={`${server}-${index}`} value={index}>
                  {server}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <div className="control-field">
          <span className="control-field-label">画面兼容性</span>
          <fieldset className="segmented-control" aria-label="画面协商">
            <label>
              <input type="radio" name="sdpTransportMode" checked={sdpTransportMode === "gzip"} onChange={() => onSdpTransportModeChange("gzip")} />
              <span>标准模式</span>
            </label>
            <label>
              <input type="radio" name="sdpTransportMode" checked={sdpTransportMode === "plain"} onChange={() => onSdpTransportModeChange("plain")} />
              <span>兼容模式</span>
            </label>
          </fieldset>
        </div>
        <div className="control-field">
          <span className="control-field-label">网络路径</span>
          <fieldset className="segmented-control" aria-label="网络路径">
            <label>
              <input type="radio" name="connectionRouteMode" checked={connectionRouteMode === "auto"} onChange={() => onConnectionRouteModeChange("auto")} />
              <span>自动路径</span>
            </label>
            <label>
              <input type="radio" name="connectionRouteMode" checked={connectionRouteMode === "relay"} onChange={() => onConnectionRouteModeChange("relay")} />
              <span>强制 UU 中转</span>
            </label>
          </fieldset>
        </div>
      </details>
    </details>
  );
}
