@echo off
REM Start script for Smart Document Assistant Backend (from root directory)

cd /d "%~dp0backend"
python app.py
pause

