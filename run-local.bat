@echo off
rem Pages now live in folders (about/index.html, etc.), so folder links like
rem ../about/ need a local web server to resolve. Prefer Python if available;
rem otherwise fall back to opening the homepage file directly.
cd /d "%~dp0"
where py >nul 2>nul && start "Pines and Pixels local server" py -m http.server 8000 && start "" http://localhost:8000/ && exit /b
where python >nul 2>nul && start "Pines and Pixels local server" python -m http.server 8000 && start "" http://localhost:8000/ && exit /b
start "" "%~dp0index.html"
