@echo off
setlocal
cd /d "%~dp0"
where.exe node.exe >nul 2>&1
if errorlevel 1 (
  echo Please install a current Node.js LTS version and try again.
  pause
  exit /b 1
)
node -e "fetch('http://127.0.0.1:47321/__local/map-config',{signal:AbortSignal.timeout(1000)}).then(response=>response.json()).then(config=>process.exit(config.app==='tutu-neighborhood'?0:1)).catch(()=>process.exit(1))"
if not errorlevel 1 (
  start "" "http://127.0.0.1:47321/"
  exit /b 0
)
if not exist "node_modules\vite\bin\vite.js" (
  call npm.cmd ci --no-audit --no-fund
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
echo Tutu Town: http://127.0.0.1:47321/ - Press Ctrl+C to stop.
call npm.cmd run dev -- --open
if errorlevel 1 pause
