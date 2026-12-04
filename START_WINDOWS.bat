@echo off
cd /d "%~dp0public"
where py >nul 2>&1 || (echo Install Python 3 with the Windows py launcher first. & pause & exit /b 1)
start "" "http://localhost:8176/"
py -3 -m http.server 8176 --bind 127.0.0.1
pause
