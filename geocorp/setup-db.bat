@echo off
REM ============================================================
REM GeoCorp GIS - Database Setup Script
REM Initializes PostgreSQL database and runs migrations
REM ============================================================

echo ============================================
echo   GeoCorp GIS - Database Setup
echo ============================================
echo.

REM Detect project structure
set "SCRIPT_DIR=%~dp0"
cd /d "%SCRIPT_DIR%"

if exist "%SCRIPT_DIR%geocorp" (
    REM Script is in parent folder
    set "BACKEND_DIR=%SCRIPT_DIR%geocorp\backend"
) else if exist "%SCRIPT_DIR%package.json" (
    REM Script is inside geocorp folder
    set "BACKEND_DIR=%SCRIPT_DIR%backend"
) else (
    echo [ERROR] Could not find backend directory
    echo Please run this script from the project root or geocorp folder
    pause
    exit /b 1
)

echo [*] Backend directory: %BACKEND_DIR%
echo.

cd /d "%BACKEND_DIR%"

echo [1/4] Checking PostgreSQL connection...

REM Try to connect to PostgreSQL
pg_isready -h localhost -p 5432 >nul 2>&1
if %errorLevel% equ 0 (
    echo     PostgreSQL is running on localhost:5432
) else (
    echo     [WARNING] PostgreSQL not detected on localhost:5432
    echo     You need PostgreSQL running before proceeding
    echo.
    echo     Options:
    echo       1. Install PostgreSQL from https://www.postgresql.org/download/windows/
    echo       2. Use Docker: docker run -d --name postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16-alpine
    echo       3. Use a cloud PostgreSQL service (Supabase, Neon, Railway, etc.)
    echo.
    choice /C YN /M "Do you want to continue anyway? (Y/N)"
    if errorLevel 2 goto :end
)

echo.

REM Check if .env file exists
echo [2/4] Checking configuration...

if exist ".env" (
    echo     .env file found
    type .env | findstr DATABASE_URL >nul 2>&1
    if %errorLevel% equ 0 (
        echo     DATABASE_URL is configured
    ) else (
        echo     [WARNING] DATABASE_URL not found in .env
        echo     Please edit .env and add:
        echo     DATABASE_URL="postgresql://postgres:password@localhost:5432/geocorp_gis?schema=public"
        choice /C YN /M "Continue anyway? (Y/N)"
        if errorLevel 2 goto :end
    )
) else (
    echo     [INFO] No .env file found
    echo     Creating .env from .env.example...
    
    if exist ".env.example" (
        copy /Y ".env.example" ".env" >nul
        echo     .env created
    ) else (
        echo     Creating .env with default values...
        (
            echo # GeoCorp GIS Backend Environment Variables
            echo.
            echo # Server Configuration
            echo PORT=4000
            echo NODE_ENV=development
            echo FRONTEND_URL=http://localhost:5173
            echo.
            echo # Database Configuration
            echo DATABASE_URL="postgresql://postgres:postgres@localhost:5432/geocorp_gis?schema=public"
            echo.
            echo # JWT Configuration
            echo JWT_SECRET=change-this-in-production
            echo JWT_EXPIRATION=7d
            echo.
            echo # Upload Configuration
            echo UPLOAD_DIR=./uploads
        ) > .env
        echo     .env created with default values
    )
)

echo.

REM Check if Prisma client is generated
echo [3/4] Checking Prisma client...

if exist "node_modules\@prisma\client" (
    echo     Prisma client found in node_modules
) else if exist "node_modules\.prisma\client" (
    echo     Prisma client found in node_modules/.prisma
) else (
    echo     [INFO] Prisma client not found, generating...
    echo     Current directory: %CD%
    
    if exist "prisma\schema.prisma" (
        echo     Schema file found: prisma\schema.prisma
    ) else (
        echo     [ERROR] Schema file not found!
        goto :end
    )
    
    echo     Running: npx @prisma/prisma7 generate --schema prisma/schema.prisma
    call npx @prisma/prisma7 generate --schema prisma/schema.prisma
    if %errorLevel% neq 0 (
        echo     [WARNING] Prisma generate failed, continuing anyway...
        echo     You can try: npx @prisma/prisma7 generate --schema prisma/schema.prisma
    ) else (
        echo     Prisma client generated
    )
)

echo.

REM Run migrations
echo [4/4] Running database migrations...

echo     Current directory: %CD%
echo     Running: npx @prisma/prisma7 migrate dev --schema prisma/schema.prisma
call npx @prisma/prisma7 migrate dev --schema prisma/schema.prisma

if %errorLevel% equ 0 (
    echo.
    echo ============================================
    echo   Database Setup Complete!
    echo ============================================
    echo.
    echo Database tables created successfully.
    echo You can now run the application with: run.bat
    echo.
) else (
    echo.
    echo [ERROR] Migration failed
    echo.
    echo Possible solutions:
    echo   1. Make sure PostgreSQL is running on localhost:5432
    echo   2. Check DATABASE_URL in .env file
    echo   3. Ensure database user has proper permissions
    echo   4. Try: npx @prisma/prisma7 db push --schema prisma/schema.prisma (for development)
    echo   5. Run setup manually:
    echo      cd geocorp\backend
    echo      npx @prisma/prisma7 migrate dev --schema prisma/schema.prisma
    echo.
)

:end
pause
exit /b 0
