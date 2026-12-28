@echo off
setlocal
title Vesper House - local server
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get the LTS version from https://nodejs.org, then run this file again.
  start "" https://nodejs.org
  pause
  exit /b 1
)
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>20||(a===20&&b>=9)?0:1)"
if errorlevel 1 (
  echo Your Node.js is too old. This site needs version 20.9 or newer: https://nodejs.org
  pause
  exit /b 1
)

if not exist "node_modules\next\package.json" (
  echo First run: installing packages. This can take a few minutes.
  call npm install --no-audit --no-fund
  if errorlevel 1 goto failed
)
echo Building the site...
call npm run build
if errorlevel 1 goto failed

echo.
echo Opening http://localhost:3210
echo Keep this window open while you look at the site. Close it to stop the server.
echo.
start "" /min cmd /c "timeout /t 4 /nobreak >nul & start http://localhost:3210/?motion=on"
call npx next start -p 3210
pause
exit /b 0

:failed
echo.
echo Something went wrong. Copy the message above and send it to Claude.
pause
exit /b 1
