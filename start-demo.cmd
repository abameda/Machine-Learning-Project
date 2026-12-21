@echo off
rem Kalam Data launcher: first run sets everything up, every run serves the app and opens it.
setlocal
cd /d "%~dp0"
set "PORT=8765"
set "URL=http://127.0.0.1:%PORT%/"
set "PY=.venv\Scripts\python.exe"

rem Already running? Just open it.
powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing '%URL%api/health' -TimeoutSec 2 | Out-Null; exit 0 } catch { exit 1 }"
if not errorlevel 1 (
  echo Kalam Data is already running at %URL%
  start "" "%URL%"
  exit /b 0
)

rem 1. Python environment (first run only; needs internet once).
if not exist "%PY%" (
  echo [Kalam Data] First run: creating the Python environment...
  where py >nul 2>nul && (py -3 -m venv .venv) || (python -m venv .venv)
  if not exist "%PY%" goto :nopython
  "%PY%" -m pip install --upgrade pip
  "%PY%" -m pip install -r requirements.txt || goto :fail
)

rem 2. Front-end bundle (first run only; needs Node.js once). dist\ is then served offline.
if not exist "web\dist\index.html" (
  echo [Kalam Data] First run: building the web interface...
  where npm >nul 2>nul || goto :nonode
  pushd web
  call npm ci || (popd & goto :fail)
  call npm run build || (popd & goto :fail)
  popd
)

rem 3. Open the browser once the models are trained and the server answers.
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "for ($i = 0; $i -lt 240; $i++) { try { Invoke-WebRequest -UseBasicParsing '%URL%api/health' -TimeoutSec 1 | Out-Null; Start-Process '%URL%'; exit } catch { Start-Sleep -Milliseconds 500 } }"

echo.
echo   Kalam Data is starting at %URL%  (training the eight models takes about 20 seconds)
echo   Keep this window open during the demo. Close it, or press Ctrl+C, to stop.
echo.
"%PY%" -m uvicorn api.main:app --host 127.0.0.1 --port %PORT%
exit /b %errorlevel%

:nopython
echo Python 3.11 or newer was not found. Install it from https://www.python.org/downloads/ and run this again.
pause
exit /b 1

:nonode
echo Node.js was not found, and the web interface has not been built yet.
echo Install Node.js 20+ from https://nodejs.org/ and run this again.
pause
exit /b 1

:fail
echo Setup failed. Read the messages above, fix the problem, and run start-demo.cmd again.
pause
exit /b 1
