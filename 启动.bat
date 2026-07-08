@echo off
chcp 65001 >nul
title osu Pad+
color 1f

echo.
echo =============================================
echo   osu Pad+ 启动器
echo   Apple Pencil 触控板
echo =============================================
echo.

node --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未找到 Node.js
    echo 请先安装: https://nodejs.org
    pause
    exit /b 1
)

echo [OK] Node.js 已安装
echo.

if not exist "node_modules\socket.io" (
    echo [安装] 正在安装依赖...
    call npm install
)

echo [启动] 服务启动中...
echo.
echo 请在 iPad Safari 中打开显示的地址
echo.
echo =============================================
echo.

node server.js

echo.
pause