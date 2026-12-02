@echo off
setlocal
cd /d "%~dp0"
where.exe node.exe >nul 2>&1
if errorlevel 1 (
  echo Please install Node.js 22.12 or newer.
  pause
  exit /b 1
)
if exist src\main.ts (
  if not exist node_modules\vite\bin\vite.js (
    call npm.cmd ci --no-audit --no-fund
    if errorlevel 1 goto :failed
  )
  call npm.cmd run build
  if errorlevel 1 goto :failed
)
node server\start.mjs --lan
if errorlevel 1 goto :failed
exit /b 0
:failed
pause
exit /b 1
