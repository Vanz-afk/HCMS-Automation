@echo off
setlocal

set ROOT=%~dp0

echo Installing Playwright Chromium...
cd /d "%ROOT%backend"
call npx playwright install chromium

echo Installing frontend dependencies...
cd /d "%ROOT%frontend"
call npm install

echo Starting backend...
cd /d "%ROOT%backend"
start /B cmd /c "node server.js"

echo Starting frontend...
cd /d "%ROOT%frontend"
start /B cmd /c "npm run dev"

echo Starting browser via Playwright...
cd /d "%ROOT%"
start /B cmd /c "node openBrowser.js"

echo Everything running. Close this window to stop all processes.
pause
