@echo off
REM ============================================================
REM GeoCorp GIS Installer
REM Downloads and installs all dependencies and tools
REM ============================================================

echo ============================================
echo   GeoCorp GIS - Installer
echo ============================================
echo.

REM Get the directory where this script is located
set "SCRIPT_DIR=%~dp0"
cd /d "%SCRIPT_DIR%"

REM Detect if we're inside geocorp folder or in parent
if exist "%SCRIPT_DIR%geocorp" (
    REM Script is in parent folder (e.g., C:\GeoCorp-GIS\installer.bat)
    set "BASE_DIR=%SCRIPT_DIR%"
    set "FRONTEND_DIR=%SCRIPT_DIR%geocorp"
    set "BACKEND_DIR=%SCRIPT_DIR%geocorp\backend"
) else if exist "%SCRIPT_DIR%package.json" (
    REM Script is inside geocorp folder (e.g., C:\GeoCorp-GIS\geocorp\installer.bat)
    set "BASE_DIR=%SCRIPT_DIR%"
    for %%i in ("%SCRIPT_DIR%\.") do set "FRONTEND_DIR=%%~fi"
    set "BACKEND_DIR=%SCRIPT_DIR%backend"
) else (
    echo [ERROR] Could not determine project directory
    echo Expected either:
    echo   - installer.bat in project root (next to geocorp folder)
    echo   - installer.bat inside geocorp folder
    pause
    exit /b 1
)

echo [*] Project directory: %BASE_DIR%
echo [*] Frontend: %FRONTEND_DIR%
echo [*] Backend: %BACKEND_DIR%
echo.

REM Check if running as administrator
net session >nul 2>&1
if %errorLevel% == 0 (
    echo [*] Running as Administrator
) else (
    echo [!] Warning: Not running as Administrator
    echo     Some installations may fail without admin rights
)

echo.

REM ============================================================
REM Step 1: Check/Install Node.js
REM ============================================================
echo [1/6] Checking Node.js installation...

node --version >nul 2>&1
if %errorLevel% neq 0 (
    echo     Node.js not found. Downloading...
    
    REM Download Node.js LTS installer
    set NODE_URL=https://nodejs.org/dist/v20.18.1/node-v20.18.1-x64.msi
    set NODE_INSTALLER=node-installer.msi
    
    powershell -Command "Invoke-WebRequest -Uri '%NODE_URL%' -OutFile '%BASE_DIR%%NODE_INSTALLER%' -UseBasicParsing"
    
    if exist "%BASE_DIR%%NODE_INSTALLER%" (
        echo     Installing Node.js...
        start /wait msiexec /i "%BASE_DIR%%NODE_INSTALLER%" /quiet /log "%BASE_DIR%node-install.log"
        del "%BASE_DIR%%NODE_INSTALLER%"
        echo     Node.js installed successfully
        goto :reload
    ) else (
        echo     [ERROR] Failed to download Node.js installer
        goto :error
    )
) else (
    echo     Node.js is already installed
    node --version
)

echo.

REM ============================================================
REM Step 2: Check/Install Git (optional, for version control)
REM ============================================================
echo [2/6] Checking Git installation...

git --version >nul 2>&1
if %errorLevel% neq 0 (
    echo     Git not found. This is optional but recommended.
    echo     Skipping Git installation...
) else (
    echo     Git is installed
    git --version
)

echo.

REM ============================================================
REM Step 3: Install Frontend Dependencies
REM ============================================================
echo [3/6] Installing frontend dependencies...

if not exist "%FRONTEND_DIR%" (
    echo     [ERROR] Frontend directory not found: %FRONTEND_DIR%
    goto :error
)

cd /d "%FRONTEND_DIR%"

echo     Current directory: %CD%
echo     Checking for package.json...
if not exist "package.json" (
    echo     [ERROR] package.json not found!
    goto :error
)

if exist "node_modules" (
    echo     Frontend node_modules already exists, skipping...
) else (
    echo     Running: npm install --legacy-peer-deps
    call npm install --legacy-peer-deps
    
    if %errorLevel% neq 0 (
        echo     [WARNING] Frontend npm install had errors
        echo     You may need to run this manually:
        echo     cd geocorp && npm install --legacy-peer-deps
    ) else (
        echo     Frontend dependencies installed successfully
    )
)

echo.

REM ============================================================
REM Step 4: Install Backend Dependencies
REM ============================================================
echo [4/6] Installing backend dependencies...

if not exist "%BACKEND_DIR%" (
    echo     [ERROR] Backend directory not found: %BACKEND_DIR%
    goto :error
)

cd /d "%BACKEND_DIR%"

echo     Current directory: %CD%
echo     Checking for package.json...
if not exist "package.json" (
    echo     [ERROR] package.json not found!
    goto :error
)

if exist "node_modules" (
    echo     Backend node_modules already exists, skipping...
) else (
    echo     Running: npm install --legacy-peer-deps --ignore-scripts
    call npm install --legacy-peer-deps --ignore-scripts
    
    if %errorLevel% neq 0 (
        echo     [WARNING] Backend npm install had errors
        echo     You may need to run this manually:
        echo     cd geocorp\backend && npm install --legacy-peer-deps --ignore-scripts
    ) else (
        echo     Backend dependencies installed successfully
    )
)

echo.

REM ============================================================
REM Step 5: Generate Prisma Client
REM ============================================================
echo [5/6] Generating Prisma client...

cd /d "%BACKEND_DIR%"

echo     Current directory: %CD%
if exist "prisma\schema.prisma" (
    echo     Schema file found: prisma\schema.prisma
    echo     Running: npx @prisma/prisma7 generate --schema prisma/schema.prisma
    call npx @prisma/prisma7 generate --schema prisma/schema.prisma
) else (
    echo     [ERROR] Schema file not found: prisma\schema.prisma
    goto :error
)

if %errorLevel% neq 0 (
    echo     [INFO] Prisma generation may require DATABASE_URL in .env
    echo     Creating .env file from example...
    
    if not exist ".env" (
        if exist ".env.example" (
            copy /Y ".env.example" ".env" >nul
            echo     Created .env file
        ) else (
            echo     [WARNING] No .env.example found
        )
    )
) else (
    echo     Prisma client generated successfully
)

echo.

REM ============================================================
REM Step 6: Create Run Scripts
REM ============================================================
echo [6/6] Creating run scripts...

cd /d "%BASE_DIR%"

if not exist "run.bat" (
    echo     Creating run.bat in %BASE_DIR%...
    (
        echo @echo off
        echo REM ============================================================
        echo REM GeoCorp GIS - Run Script
        echo ============================================================
        echo.
        echo echo ============================================
        echo echo   GeoCorp GIS - Launcher
        echo ============================================"\
        echo.
        echo echo Choose an option:
        echo echo   [1] Start Frontend (Vite) only
        echo echo   [2] Start Backend (NestJS) only
        echo echo   [3] Start Both (Frontend + Backend)
        echo echo   [4] Open Frontend in Browser
        echo echo   [5] Open Backend API Docs
        echo echo   [6] Exit
        echo echo.
        echo choice /C 123456 /M "Select option (default: 3)"
        echo if errorLevel 6 goto :end
        echo if errorLevel 5 goto :apidocs
        echo if errorLevel 4 goto :browser
        echo if errorLevel 3 goto :both
        echo if errorLevel 2 goto :backend
        echo if errorLevel 1 goto :frontend
        echo.
        echo :frontend
        echo 	cd /d "%FRONTEND_DIR%"
        echo 	call npm run dev
        echo 	goto :end
        echo.
        echo :backend
        echo 	cd /d "%BACKEND_DIR%"
        echo 	call npm run start:dev
        echo 	goto :end
        echo.
        echo :both
        echo 	echo.
        echo 	echo Starting BOTH Frontend and Backend...
        echo 	echo.
        echo 	echo Frontend: http://localhost:5173
        echo 	echo Backend:  http://localhost:4000
        echo 	echo API Docs: http://localhost:4000/api/docs
        echo 	echo.
        echo 	echo Press Ctrl+C to stop each server individually.
        echo 	echo.
        echo 	start "GeoCorp Frontend" cmd /k "cd /d "%FRONTEND_DIR%" && npm run dev"
        echo 	cd /d "%BACKEND_DIR%"
        echo 	call npm run start:dev
        echo 	goto :end
        echo.
        echo :browser
        echo 	echo.
        echo 	echo Opening Frontend in default browser...
        echo 	start http://localhost:5173
        echo 	echo.
        echo 	echo If the frontend is not running, start it first with option [1]
        echo 	pause
        echo 	goto :end
        echo.
        echo :apidocs
        echo 	echo.
        echo 	echo Opening Backend API Documentation...
        echo 	start http://localhost:4000/api/docs
        echo 	echo.
        echo 	echo If the backend is not running, start it first with option [2]
        echo 	pause
        echo 	goto :end
        echo.
        echo :end
        echo 	echo.
        echo 	echo Thank you for using GeoCorp GIS!
        echo 	echo.
        echo 	pause
    ) > run.bat
    echo     run.bat created successfully
) else (
    echo     run.bat already exists
)

echo.

REM ============================================================
REM Installation Complete
REM ============================================================
echo ============================================
echo   Installation Complete!
echo ============================================
echo.
echo Next steps:
echo   1. Edit backend\.env file with your DATABASE_URL (if needed)
echo   2. Run: run.bat to start the application
echo   3. Or run these commands manually:
echo      - Frontend: cd geocorp && npm run dev
echo      - Backend:  cd geocorp\backend && npm run start:dev
echo.
echo Frontend will be available at: http://localhost:5173
echo Backend will be available at: http://localhost:4000
echo.
pause
goto :end

:error
echo.
echo [ERROR] Installation failed
echo Please check the error messages above
pause
exit /b 1

:end
exit /b 0
