@echo off
REM ============================================================
REM GeoCorp GIS - Run Script
REM Starts the application (frontend and/or backend)
REM ============================================================

echo ============================================
echo   GeoCorp GIS - Launcher
echo ============================================
echo.

REM Detect project structure
set "SCRIPT_DIR=%~dp0"
cd /d "%SCRIPT_DIR%"

if exist "%SCRIPT_DIR%geocorp" (
    REM Script is in parent folder
    set "FRONTEND_DIR=%SCRIPT_DIR%geocorp"
    set "BACKEND_DIR=%SCRIPT_DIR%geocorp\backend"
) else if exist "%SCRIPT_DIR%package.json" (
    REM Script is inside geocorp folder
    set "FRONTEND_DIR=%SCRIPT_DIR%"
    set "BACKEND_DIR=%SCRIPT_DIR%backend"
) else (
    echo [ERROR] Could not find project directories
    echo Please run this script from the project root or geocorp folder
    pause
    exit /b 1
)

echo [*] Frontend directory: %FRONTEND_DIR%
echo [*] Backend directory: %BACKEND_DIR%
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

REM Check if node_modules exists, install if not
if not exist "%FRONTEND_DIR%\node_modules" (
    echo     [INFO] Installing frontend dependencies...
    echo     Current directory: %FRONTEND_DIR%
    cd /d "%FRONTEND_DIR%"
    
    if not exist "package.json" (
        echo     [ERROR] package.json not found!
        pause
        exit /b 1
    )
    
    call npm install --legacy-peer-deps
    if %errorLevel% neq 0 (
        echo     [ERROR] Failed to install frontend dependencies
        echo     Try running: cd geocorp && npm install --legacy-peer-deps
        pause
        exit /b 1
    )
    echo     Frontend dependencies installed
)

cd /d "%FRONTEND_DIR%"
call npm run dev
goto :end

:backend
echo.
echo Starting Backend (NestJS Development Server)...
echo Backend will be available at: http://localhost:4000
echo API Docs at: http://localhost:4000/api/docs
echo.

REM Check if node_modules exists, install if not
if not exist "%BACKEND_DIR%\node_modules" (
    echo     [INFO] Installing backend dependencies...
    echo     Current directory: %BACKEND_DIR%
    cd /d "%BACKEND_DIR%"
    
    if not exist "package.json" (
        echo     [ERROR] package.json not found!
        pause
        exit /b 1
    )
    
    call npm install --legacy-peer-deps --ignore-scripts
    if %errorLevel% neq 0 (
        echo     [ERROR] Failed to install backend dependencies
        echo     Try running: cd geocorp\backend && npm install --legacy-peer-deps --ignore-scripts
        pause
        exit /b 1
    )
    echo     Backend dependencies installed
)

REM Check if package.json exists
if not exist "%BACKEND_DIR%\package.json" (
    echo     [ERROR] package.json not found in backend directory
    pause
    exit /b 1
)

cd /d "%BACKEND_DIR%"

REM List available scripts for debugging
echo     Available scripts in package.json:
for /f "tokens=1,2 delims=:" %%a in ('findstr /i "start:" package.json') do (
    echo       %%a: %%b
)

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
start "GeoCorp Frontend" cmd /k "cd /d "%FRONTEND_DIR%" && npm run dev"

REM Start backend in current window
cd /d "%BACKEND_DIR%"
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
