@echo off
REM ============================================================
REM GeoCorp GIS - Run Script
REM Starts the application (frontend and/or backend)
REM ============================================================

echo ============================================
echo   GeoCorp GIS - Launcher
echo ============================================
echo.

echo Choose an option:
echo   [1] Start Frontend (Vite) only
echo   [2] Start Backend (NestJS) only
echo   [3] Start Both (Frontend + Backend)
echo   [4] Open Frontend in Browser
echo   [5] Open Backend API Docs
echo   [6] Exit
echo.

choice /C 123456 /M "Select option (default: 3)"

if errorLevel 6 goto :end
if errorLevel 5 goto :apidocs
if errorLevel 4 goto :browser
if errorLevel 3 goto :both
if errorLevel 2 goto :backend
if errorLevel 1 goto :frontend

:frontend
echo.
echo Starting Frontend (Vite Development Server)...
echo Frontend will be available at: http://localhost:5173
echo.
cd /d "%~dp0geocorp"
call npm run dev
goto :end

:backend
echo.
echo Starting Backend (NestJS Development Server)...
echo Backend will be available at: http://localhost:4000
echo API Docs at: http://localhost:4000/api/docs
echo.
cd /d "%~dp0geocorp\backend"
call npm run start:dev
goto :end

:both
echo.
echo Starting BOTH Frontend and Backend...
echo.
echo Frontend: http://localhost:5173
echo Backend:  http://localhost:4000
echo API Docs: http://localhost:4000/api/docs
echo.
echo Press Ctrl+C to stop each server individually.
echo.

REM Start frontend in a new window
start "GeoCorp Frontend" cmd /k "cd /d \"%~dp0geocorp\" && npm run dev"

REM Start backend in current window
cd /d "%~dp0geocorp\backend"
call npm run start:dev
goto :end

:browser
echo.
echo Opening Frontend in default browser...
start http://localhost:5173
echo.
echo If the frontend is not running, start it first with option [1]
pause
goto :end

:apidocs
echo.
echo Opening Backend API Documentation...
start http://localhost:4000/api/docs
echo.
echo If the backend is not running, start it first with option [2]
pause
goto :end

:end
echo.
echo Thank you for using GeoCorp GIS!
echo.
pause
exit /b 0
