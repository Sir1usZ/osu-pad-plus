# osu Pad+

将 iPad + Apple Pencil 作为电脑的触控板使用。

## 环境要求

- Node.js（推荐 LTS 版本）：https://nodejs.org
- iPad 与电脑在同一 WiFi 局域网

## 快速启动

双击 `启动.bat`，或在命令行运行：

```
node server.js
```

## iPad 连接

1. 程序启动后，记录显示的地址，如 `http://192.168.1.100:3000`
2. 在 iPad Safari 中打开该地址
3. 使用 Apple Pencil 在 iPad 屏幕上操作

## 功能

- Apple Pencil / 手指移动 → 鼠标移动
- 抬起（点击）→ 鼠标左键点击

> 提示：服务默认监听 `3000` 端口，可用环境变量 `PORT` 修改，例如 `PORT=4000 node server.js`。

## 文件说明

- `启动.bat` / `start.bat` - 双击启动（自动检查 Node.js 并安装依赖）
- `server.js` - 服务器主程序（Express + Socket.IO，通过 PowerShell 控制鼠标）
- `public/index.html` - iPad 端触控板页面
- `package.json` - 依赖与启动脚本

## 工作原理

服务器用一个常驻的 PowerShell 进程接收移动指令并驱动系统光标；iPad 端通过 Socket.IO 把触控增量（dx/dy）发送到电脑。