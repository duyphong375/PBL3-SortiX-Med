@echo off
chcp 65001 >nul
title SortiX-Med - Chi Chay AI Camera Server (Port 8000)
setlocal
for %%I in ("%~dp0..") do set "ROOT_DIR=%%~fI"
set "DASHBOARD_DIR=%ROOT_DIR%\SortiX-Dashboard"
set "AI_SERVER_DIR=%DASHBOARD_DIR%\ai-server"

if not exist "%AI_SERVER_DIR%\server.py" (
    echo [LỖI] Không tìm thấy AI Camera Server tại: "%AI_SERVER_DIR%\server.py"
    pause
    exit /b 1
)

echo =====================================================================
echo    SORTIX-MED: KHỞI ĐỘNG AI CAMERA SERVER (YOLO11 + STREAM :8000)
echo =====================================================================
echo.
echo Đang giải phóng cổng 8000 nếu bị kẹt...
cd /d "%DASHBOARD_DIR%"
if exist "scripts\free-port.cjs" node scripts/free-port.cjs 8000

cd /d "%AI_SERVER_DIR%"
set "NO_PAUSE=1"
call "%AI_SERVER_DIR%\run_camera.bat" %*
set "EXIT_CODE=%ERRORLEVEL%"

if %EXIT_CODE% neq 0 (
    echo.
    pause
)
exit /b %EXIT_CODE%
