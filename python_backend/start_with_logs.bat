@echo off
cd /d "%~dp0"
echo Starting backend with logging...
python -m uvicorn main:app --host 127.0.0.1 --port 8000 2>&1 | tee server_startup.log
pause
