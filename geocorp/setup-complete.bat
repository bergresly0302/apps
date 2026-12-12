@echo off
REM ============================================================
REM GeoCorp GIS - Complete Setup
REM Installs everything and gets the app running
REM ============================================================

echo ============================================
echo   GeoCorp GIS - Complete Setup
echo ============================================
echo.

set "SCRIPT_DIR=%~dp0"
cd /d "%SCRIPT_DIR%"

echo [*] Working directory: %SCRIPT_DIR%
echo.

REM ============================================================
REM Step 1: Install Frontend Dependencies
REM ============================================================
echo [========================================]
echo [1/3] Installing FRONTEND dependencies
echo [========================================]
echo.

cd /d "%SCRIPT_DIR%"

if not exist "package.json" (
    echo [ERROR] package.json not found in %SCRIPT_DIR%
    pause
    exit /b 1
)

echo     Running: npm install
call npm install

if %errorLevel% neq 0 (
    echo.
    echo [ERROR] Frontend installation failed
    echo Try running this manually:
    echo   cd %SCRIPT_DIR%
    echo   npm install
    pause
    exit /b 1
)

echo     ✓ Frontend dependencies installed
echo.

REM ============================================================
REM Step 2: Install Backend Dependencies
REM ============================================================
echo [========================================]
echo [2/3] Installing BACKEND dependencies
echo [========================================]
echo.

set "BACKEND_DIR=%SCRIPT_DIR%backend"

if not exist "%BACKEND_DIR%" (
    echo [ERROR] Backend directory not found: %BACKEND_DIR%
    pause
    exit /b 1
)

cd /d "%BACKEND_DIR%"

if not exist "package.json" (
    echo [ERROR] package.json not found in %BACKEND_DIR%
    pause
    exit /b 1
)

echo     Running: npm install --legacy-peer-deps
call npm install --legacy-peer-deps

if %errorLevel% neq 0 (
    echo.
    echo [ERROR] Backend installation failed
    echo Try running this manually:
    echo   cd %BACKEND_DIR%
    echo   npm install --legacy-peer-deps
    pause
    exit /b 1
)

echo     ✓ Backend dependencies installed
echo.

REM ============================================================
REM Step 3: Generate Prisma Client
REM ============================================================
echo [========================================]
echo [3/3] Generating Prisma client
echo [========================================]
echo.

if not exist "prisma\schema.prisma" (
    echo [ERROR] Prisma schema not found: prisma\schema.prisma
    pause
    exit /b 1
)

echo     Running: npx @prisma/prisma7 generate --schema prisma/schema.prisma
call npx @prisma/prisma7 generate --schema prisma/schema.prisma

if %errorLevel% neq 0 (
    echo.
    echo [WARNING] Prisma generation had issues
    echo This may be okay if you don't need the database yet
) else (
    echo     ✓ Prisma client generated
)

echo.
echo ============================================
echo   Setup Complete!
echo ============================================
echo.
echo Next steps:
echo   1. Configure database in backend\.env (if using backend)
echo   2. Run: run.bat to start the application
echo   3. Or run these commands manually:
echo.
echo   Frontend only:
echo     cd %SCRIPT_DIR%
echo     npm run dev
echo.
echo   Backend only:
echo     cd %BACKEND_DIR%
echo     npm run start:dev
echo.
echo   Both (from project root):
echo     cd %SCRIPT_DIR%
echo     start npm run dev
echo     cd backend
echo     npm run start:dev
echo.
pause
exit /b 0
