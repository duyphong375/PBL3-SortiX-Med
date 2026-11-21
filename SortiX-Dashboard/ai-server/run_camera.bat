@echo off
chcp 65001 >nul
title SortiX-Med - AI Camera Server (Port 8000)
setlocal
cd /d "%~dp0"

set "PY_EXE=python"
if exist ".venv\Scripts\python.exe" set "PY_EXE=.venv\Scripts\python.exe"

set "DEFAULT_IP=192.168.137.139"
set "ACTIVE_SRC_FILE=%~dp0.active_camera_source"
set "INITIAL_ARG=%~1"
if "%INITIAL_ARG%"=="" if defined CAMERA_SOURCE set "INITIAL_ARG=%CAMERA_SOURCE%"

:ASK_IP
set "CAM_INPUT="
if not "%INITIAL_ARG%"=="" (
    set "CAM_INPUT=%INITIAL_ARG%"
    set "INITIAL_ARG="
    goto CONNECT_CAM
)

set "SUGGESTED_IP="
for /f "delims=" %%D in ('"%PY_EXE%" camera_connector.py --default-ip 2^>nul') do set "SUGGESTED_IP=%%D"
if not defined SUGGESTED_IP set "SUGGESTED_IP=%DEFAULT_IP%"

set "LOCAL_IPS="
for /f "delims=" %%L in ('"%PY_EXE%" camera_connector.py --show-local-ips 2^>nul') do set "LOCAL_IPS=%%L"

echo.
echo ========================================================
echo   CẤU HÌNH IP CAMERA ĐIỆN THOẠI (DROIDCAM WI-FI)
echo ========================================================
if defined LOCAL_IPS echo   IP Wi-Fi/LAN máy tính : %LOCAL_IPS%
echo   IP mặc định/gần nhất  : %SUGGESTED_IP%
echo   - Nhập IP điện thoại  : ví dụ 192.168.1.15
echo   - Nhấn Enter ngay     : dùng %SUGGESTED_IP%
echo   - Nhập 0 hoặc 1       : Webcam laptop (0) / DroidCam USB (1)
echo   - Nhập Q              : Thoát
echo --------------------------------------------------------
set /p "CAM_INPUT=Nhập IP hoặc nguồn Camera: "
if defined CAM_INPUT set "CAM_INPUT=%CAM_INPUT:"=%"
if defined CAM_INPUT set "CAM_INPUT=%CAM_INPUT: =%"
if not defined CAM_INPUT set "CAM_INPUT=%SUGGESTED_IP%"
if /i "%CAM_INPUT%"=="q" exit /b 0
if /i "%CAM_INPUT%"=="quit" exit /b 0
if /i "%CAM_INPUT%"=="exit" exit /b 0

:CONNECT_CAM
echo.
if exist "%ACTIVE_SRC_FILE%" del /f /q "%ACTIVE_SRC_FILE%" >nul 2>nul
"%PY_EXE%" -u camera_connector.py --wait "%CAM_INPUT%" --out "%ACTIVE_SRC_FILE%"
set "WAIT_CODE=%ERRORLEVEL%"
if %WAIT_CODE% equ 42 goto ASK_IP
if %WAIT_CODE% equ 43 exit /b 0
if %WAIT_CODE% neq 0 (
    echo [LỖI] Không thể kiểm tra nguồn camera ^(mã lỗi %WAIT_CODE%^).
    pause
    goto ASK_IP
)

set "CAM_SRC="
if exist "%ACTIVE_SRC_FILE%" set /p CAM_SRC=<"%ACTIVE_SRC_FILE%"
if not defined CAM_SRC set "CAM_SRC=%CAM_INPUT%"

set "FREE_PORT_SCRIPT=%~dp0..\scripts\free-port.cjs"
if exist "%FREE_PORT_SCRIPT%" (
    where node >nul 2>nul
    if %ERRORLEVEL% equ 0 (
        node "%FREE_PORT_SCRIPT%" 8000
    )
)

if not defined CAMERA_ROTATE set "CAMERA_ROTATE=90"
set "CAMERA_STRICT_IP=1"

echo.
echo ========================================================
echo   KHỞI ĐỘNG SORTIX-MED AI CAMERA SERVER (YOLO + MQTT)
echo ========================================================
echo   Stream MJPEG : http://localhost:8000/video_feed
echo   Health Check : http://localhost:8000/health
echo   Camera nguồn : %CAM_SRC% (xoay %CAMERA_ROTATE% độ)
echo   Nhấn [H] hoặc [ESC] để HỦY và nhập lại IP mới.
echo   Nhấn Ctrl + C để dừng AI Camera Server.
echo ========================================================
echo.

"%PY_EXE%" -u server.py "%CAM_SRC%"
set "EXIT_CODE=%ERRORLEVEL%"

if %EXIT_CODE% equ 42 (
    echo.
    echo [THÔNG BÁO] Đã hủy phiên camera hiện tại. Mời nhập IP mới...
    goto ASK_IP
)

if %EXIT_CODE% neq 0 (
    echo.
    echo [LỖI] AI Camera Server kết thúc với mã lỗi %EXIT_CODE%.
    echo Nhấn [H] để nhập lại IP mới, hoặc [Q] để thoát...
    choice /c HQ /n >nul 2>nul
    if errorlevel 2 exit /b %EXIT_CODE%
    if errorlevel 1 goto ASK_IP
)

if not defined NO_PAUSE pause
exit /b %EXIT_CODE%
