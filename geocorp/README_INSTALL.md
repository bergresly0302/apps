# GeoCorp GIS - Windows Installation Guide

This guide explains how to use the batch files to install and run GeoCorp GIS on Windows.

## 📁 Files Included

| File | Purpose |
|------|---------|
| `installer.bat` | Downloads and installs all dependencies |
| `run.bat` | Launches the application (frontend/backend/both) |
| `setup-db.bat` | Initializes database and runs migrations |

---

## 🚀 Quick Start

### Option 1: Automatic Installation (Recommended)

1. **Double-click `installer.bat`**
   - Downloads Node.js if not installed
   - Installs all npm dependencies
   - Generates Prisma client
   - Creates run scripts

2. **Edit `backend\.env` file**
   - Open with Notepad
   - Set your `DATABASE_URL` (PostgreSQL connection string)

3. **Double-click `run.bat`**
   - Choose option 1, 2, or 3
   - Option 3 starts both frontend and backend

4. **Open your browser**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:4000
   - API Docs: http://localhost:4000/api/docs

---

### Option 2: Manual Installation

```powershell
# 1. Navigate to project folder
cd C:\Users\A7\Documents\GeoCorp-GIS\geocorp

# 2. Install frontend dependencies
cd geocorp
npm install --legacy-peer-deps

# 3. Install backend dependencies
cd backend
npm install --legacy-peer-deps --ignore-scripts

# 4. Install Prisma 7 CLI
npm install --save-dev @prisma/prisma7@7

# 5. Generate Prisma client
npx prisma7 generate

# 6. Create .env file
copy .env.example .env
# Edit .env and set DATABASE_URL

# 7. Run database migrations
npx prisma7 migrate dev

# 8. Start the application
# Frontend:
cd ..\geocorp
npm run dev

# Backend (in separate terminal):
cd ..\geocorp\backend
npm run start:dev
```

---

## 📋 Database Setup

### If you don't have PostgreSQL installed:

**Option A: Install PostgreSQL on Windows**
1. Download from https://www.postgresql.org/download/windows/
2. Install and create a database named `geocorp_gis`
3. Set password to `postgres` (or update .env)

**Option B: Use Docker (if Docker Desktop installed)**
```powershell
docker run -d --name postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16-alpine
```

**Option C: Use Cloud PostgreSQL**
- Supabase: https://supabase.com
- Neon: https://neon.tech
- Railway: https://railway.app
- Update `.env` with the connection string provided

### Run Database Setup Script

```powershell
cd C:\Users\A7\Documents\GeoCorp-GIS\geocorp
.\setup-db.bat
```

---

## 🔧 Troubleshooting

### npm install errors with bcrypt
```
npm install --legacy-peer-deps --ignore-scripts
```
The `--ignore-scripts` flag skips native module compilation.

### Prisma errors
```powershell
# Make sure you're in the backend folder
cd C:\Users\A7\Documents\GeoCorp-GIS\geocorp\backend

# Use prisma7 instead of prisma
npx prisma7 generate
npx prisma7 migrate dev
```

### Port already in use
```powershell
# Find what's using port 5173 (frontend)
netstat -ano | findstr :5173

# Find what's using port 4000 (backend)
netstat -ano | findstr :4000

# Kill the process (replace PID with actual number)
taskkill /PID <PID> /F
```

### Node.js not found
The `installer.bat` should download and install Node.js automatically. If it fails:
1. Download from https://nodejs.org/
2. Install with default options
3. Restart PowerShell
4. Run `node --version` to verify

---

## 🎯 What Each Script Does

### installer.bat
1. Checks for Node.js, installs if missing
2. Checks for Git (optional)
3. Installs frontend dependencies (`geocorp/`)
4. Installs backend dependencies (`geocorp/backend/`)
5. Generates Prisma client
6. Creates `run.bat` if it doesn't exist

### run.bat
- **Option 1**: Starts frontend only (`npm run dev` in geocorp/)
- **Option 2**: Starts backend only (`npm run start:dev` in geocorp/backend/)
- **Option 3**: Starts both (frontend in new window, backend in current)
- **Option 4**: Opens frontend in browser
- **Option 5**: Opens backend API docs in browser

### setup-db.bat
1. Checks PostgreSQL connection
2. Creates .env file if missing
3. Generates Prisma client if needed
4. Runs `npx prisma7 migrate dev` to create database tables

---

## 📂 Project Structure

```
GeoCorp-GIS/
├── geocorp/
│   ├── src/              # Frontend React application
│   ├── package.json      # Frontend dependencies
│   ├── vite.config.ts    # Vite configuration
│   └── index.html        # Entry point
│
├── backend/
│   ├── src/              # Backend NestJS application
│   │   ├── main.ts      # Entry point
│   │   ├── app.module.ts # Root module
│   │   └── ...          # All modules (companies, attachments, etc.)
│   ├── prisma/
│   │   └── schema.prisma # Database schema
│   ├── prisma.config.ts  # Prisma 7 configuration
│   ├── package.json     # Backend dependencies
│   ├── tsconfig.json    # TypeScript configuration
│   ├── .env.example     # Environment template
│   └── Dockerfile       # Docker configuration
│
├── installer.bat        # Automatic installer
├── run.bat              # Application launcher
├── setup-db.bat         # Database setup
└── README_INSTALL.md    # This file
```

---

## 🌐 Default URLs

| Service | URL |
|---------|-----|
| Frontend (Vite) | http://localhost:5173 |
| Backend API | http://localhost:4000 |
| API Documentation | http://localhost:4000/api/docs |
| Database (PostgreSQL) | localhost:5432 |

---

## 📝 Notes

1. **Administrator privileges** may be required for some installations
2. **Antivirus software** may block script execution - allow if prompted
3. **First run** may take several minutes to install all dependencies
4. **Backend requires PostgreSQL** - either local or cloud
5. **Frontend works without backend** for development/testing

---

## 🆘 Need Help?

If you encounter issues:

1. Check the console output for error messages
2. Verify Node.js is installed: `node --version`
3. Verify npm is installed: `npm --version`
4. Check PostgreSQL is running: `pg_isready` or try connecting with a database client
5. Review the `.env` file for correct configuration

For more help, see the main README.md or create an issue.
