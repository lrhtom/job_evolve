@echo off
chcp 65001 >nul
title eGate 3D闸机仿真服务 [关闭此窗口即自动停止服务]
cd /d "%~dp0"
echo ============================================================
echo   eGate 3D 智能闸机仿真系统正在启动...
echo   - 3D 控制台地址 : http://127.0.0.1:18080
echo   - TCP 网关监听  : 17001 / 18002 (支持 IPCDemo 直连)
echo   - 关闭本窗口即可立即停止全部仿真服务
echo ============================================================
echo.
python -u gate_bridge.py
if errorlevel 1 (
    echo.
    echo [错误] 服务异常退出，请检查端口或 Python 环境。
    pause
)
