# UU Remote Web（Windows 本地版）

UU 远程控制的本地 Web 客户端。首次运行前请安装 Node.js（建议使用 LTS 版本）。

## 使用方法

1. 在项目目录运行 `npm install`，安装依赖。
2. 双击 `uustart.bat`，或在终端运行 `npm run dev`。
3. 浏览器打开 <http://localhost:5173> 使用；后端服务默认运行在 `8787` 端口。

`uustart.bat` 会在后台启动服务，启动后不会保留命令行窗口。需要停止服务时，可在任务管理器中结束本项目启动的 Node.js 进程；如果希望在终端中查看日志并用 `Ctrl+C` 停止，请改用 `npm run dev`。开发与测试命令：`npm run build`、`npm test`。
