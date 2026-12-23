@echo off
setlocal
cd /d "%~dp0"
title VANTERA

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get version 22.23.4 or newer from https://nodejs.org and run this file again.
  pause
  exit /b 1
)

node -e "const [a,b,c]=process.versions.node.split('.').map(Number);process.exit(a>22||a===22&&(b>23||b===23&&c>=4)?0:1)"
if errorlevel 1 (
  echo Your Node.js is too old for this project:
  node -v
  echo Install version 22.23.4 or newer from https://nodejs.org and run this file again.
  pause
  exit /b 1
)

rem a finished install always leaves these two behind; anything else is started again
if exist "node_modules\.package-lock.json" if exist "node_modules\astro\package.json" goto run
echo Installing the libraries. This happens once and needs an internet connection.
call npm ci --no-fund --no-audit
if errorlevel 1 (
  echo.
  echo The install did not finish. Check the internet connection and run this file again.
  pause
  exit /b 1
)

:run
echo Starting VANTERA. Keep this window open while you look at the site.
call npm run dev -- --open
if errorlevel 1 (
  echo.
  echo The site stopped with an error. The message above says why.
)
pause
