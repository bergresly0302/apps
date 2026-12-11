@echo off
REM ============================================================
REM GeoCorp GIS Installer
REM Downloads and installs all dependencies and tools
REM ============================================================

echo ============================================
echo   GeoCorp GIS - Installer
echo ============================================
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
    
    powershell -Command "Invoke-WebRequest -Uri '%NODE_URL%' -OutFile '%NODE_INSTALLER%' -UseBasicParsing"
    
    if exist "%NODE_INSTALLER%" (
        echo     Installing Node.js...
        start /wait msiexec /i "%NODE_INSTALLER%" /quiet /log node-install.log
        del "%NODE_INSTALLER%"
        echo     Node.js installed successfully
    ) else (
        echo     [ERROR] Failed to download Node.js installer
        goto :error
    )
) else (
    echo     Node.js is already installed: %PROCESSOR_ARCHITECTURE%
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
    echo     Git is installed: 
    git --version
)

echo.

REM ============================================================
REM Step 3: Install Frontend Dependencies
REM ============================================================
echo [3/6] Installing frontend dependencies...

cd /d "%~dp0geocorp"

if exist "node_modules" (
    echo     Frontend node_modules already exists, skipping...
) else (
    echo     Running: npm install
    call npm install --legacy-peer-deps
    
    if %errorLevel% neq 0 (
        echo     [WARNING] Frontend npm install had errors
    ) else (
        echo     Frontend dependencies installed successfully
    )
)

echo.

REM ============================================================
REM Step 4: Install Backend Dependencies
REM ============================================================
echo [4/6] Installing backend dependencies...

cd /d "%~dp0geocorp\backend"

if exist "node_modules" (
    echo     Backend node_modules already exists, skipping...
) else (
    echo     Running: npm install --legacy-peer-deps --ignore-scripts
    call npm install --legacy-peer-deps --ignore-scripts
    
    if %errorLevel% neq 0 (
        echo     [WARNING] Backend npm install had errors
        echo     You may need to run: npm install --legacy-peer-deps
    ) else (
        echo     Backend dependencies installed successfully
    )
)

echo.

REM ============================================================
REM Step 5: Generate Prisma Client
REM ============================================================
echo [5/6] Generating Prisma client...

cd /d "%~dp0geocorp\backend"

echo     Running: npx prisma7 generate
call npx prisma7 generate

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

cd /d "%~dp0"

if not exist "run.bat" (
    echo     Creating run.bat...
    (
        echo @echo off
        echo REM ============================================================
        echo REM GeoCorp GIS - Run Script
        echo ============================================================
        echo.
        echo echo ============================================
        echo echo   GeoCorp GIS - Launcher
        echo echo ============================================
        echo echo.
        echo echo Choose an option:
        echo echo   [1] Start Frontend (Vite)
        echo echo   [2] Start Backend (NestJS)
        echo echo   [3] Start Both (Frontend + Backend)
        echo echo   [4] Exit
        echo echo.
        echo choice /C 1234 /M "Select option:"
        echo if errorLevel 4 goto :end
        echo if errorLevel 3 goto :both
        echo if errorLevel 2 goto :backend
        echo.
        echo :frontend
        echo 	cd /d "%%~dp0geocorp"
        echo 	call npm run dev
        echo 	goto :end
        echo.
        echo :backend
        echo 	cd /d "%%~dp0geocorp\backend"
        echo 	call npm run start:dev
        echo 	goto :end
        echo.
        echo :both
        echo 	echo Starting both frontend and backend...
        echo 	echo.
        echo 	echo Frontend will open at: http://localhost:5173
        echo 	echo Backend will start at: http://localhost:4000
        echo 	echo.
        echo 	start "" cmd /k "cd /d \"%%~dp0geocorp\" && npm run dev"
        echo 	cd /d "%%~dp0geocorp\backend"
        echo 	call npm run start:dev
        echo 	goto :end
        echo.
        echo :end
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
echo   1. Edit backend\.env file with your DATABASE_URL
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
