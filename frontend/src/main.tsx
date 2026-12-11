import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./App.js";
import { refreshClientVersion } from "./uu/clientVersion.js";

// 启动时从后端（官网检测）获取最新控制端版本号；失败则使用内置版本。
void refreshClientVersion();

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
