@echo off
chcp 65001 >nul
cd /d "%~dp0frontend"
echo ========================================
echo   量化交易平台 - 前端页面
echo ========================================
echo.

set NODE_OPTIONS=--max-old-space-size=2048
npx next dev -p 3000
