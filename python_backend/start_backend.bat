@echo off
cd /d "%~dp0"
echo Starting Backend...
:: Attempt to kill any process running on port 8000 to avoid conflicts
for /f "tokens=5" %%a in ('netstat -aon ^| find ":8000" ^| find "LISTENING"') do taskkill /f /pid %%a >nul 2>&1

:: Verify python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Python is not installed or not in PATH.
    pause
    exit /b
)

:: Install dependencies if needed (comment out if already installed to save time)
:: echo Installing dependencies...
:: pip install -r requirements.txt



:: Start the server
echo Starting Uvicorn server on port 8000...
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
pause


