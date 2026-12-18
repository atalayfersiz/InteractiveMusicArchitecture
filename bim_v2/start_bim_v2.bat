@echo off
setlocal
cd /d "%~dp0"

echo ========================================================================
echo   Interactive Music Architecture // BIM v2 (Direct IFC Studio)
echo ========================================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js was not found in PATH.
  echo Please install Node.js 18+ from https://nodejs.org/ and re-run this script.
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo [1/2] Installing dependencies and staging web-ifc WASM + LMMS stems...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
)

echo [2/2] Starting BIM v2 Studio dev server on http://localhost:5173 ...
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:5173"
call npm run dev -- --port 5173
pause
