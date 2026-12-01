@echo off
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\configure-maps.ps1"
set "configStatus=%errorlevel%"
pause
exit /b %configStatus%
