@echo off
chcp 65001 >nul
title osu Pad+

echo.
echo =============================================
echo   osu Pad+  (Apple Pencil Trackpad)
echo =============================================
echo.

node --version >nul 2>&1
if errorlevel 1 (
    echo [Error] Node.js not found
    echo Please install: https://nodejs.org
    pause
    exit /b 1
)

echo [OK] Node.js found

if not exist "node_modules\socket.io" (
    echo [Install] Installing dependencies...
    call npm install
    if errorlevel 1 (
        echo [Error] Install failed
        pause
        exit /b 1
    )
)

echo.
echo [Start] Server starting...
echo.
echo =============================================
echo.

:: Keep window open with pause on error or Ctrl+C
node server.js
if errorlevel 1 (
    echo.
    echo [Error] Server stopped with error
    pause
)