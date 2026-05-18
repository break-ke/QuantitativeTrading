@echo off
chcp 65001 >nul
cd /d "%~dp0backend"
echo ========================================
echo   量化交易平台 - 后端 API
echo ========================================
echo.

.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload

pause
