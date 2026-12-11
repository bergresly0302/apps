# GeoCorp GIS Backend

PostgreSQL + NestJS backend for GeoCorp Geographic Information System.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (React)                         │
│  - Displays data from API                                        │
│  - Sends CRUD operations                                        │
│  - Real-time updates via WebSocket                              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ REST API + WebSocket
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Backend (NestJS)                             │
│  - Companies Module                                             │
│  - Attachments Module (with auto-matching)                      │
│  - Categories Module                                            │
│  - Statuses Module                                              │
│  - Import/Export Module                                         │
│  - Auth Module (JWT)                                            │
│  - Users Module                                                 │
│  - Audit Module                                                 │
│  - Sync Module (offline-to-online)                              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ Prisma ORM
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  Database (PostgreSQL)                          │
│  - Companies                                                    │
│  - Categories                                                   │
│  - Statuses                                                     │
│  - Attachments (photos, documents, logos)                       │
│  - Import/Export batches                                        │
│  - Users                                                        │
│  - Audit log                                                    │
│  - Sync queue                                                   │
│  - Attachment match config                                      │
└─────────────────────────────────────────────────────────────────┘
```

## Quick Start

### Prerequisites
- Node.js 20+
- PostgreSQL 16+
- npm or yarn

### Installation

```bash
# Install dependencies
cd backend
npm install

# Generate Prisma client
npx prisma generate

# Set up environment
cp .env.example .env
# Edit .env with your database credentials

# Run database migrations
npx prisma migrate dev

# Start development server
npm run start:dev
```

### Docker Setup

```bash
# Using docker-compose
cd backend
docker-compose up -d

# Or using individual containers
docker run -d --name geocorp-postgres -p 5432:5432 postgres:16-alpine
docker build -t geocorp-backend .
docker run -d --name geocorp-backend -p 4000:4000 \
  -e DATABASE_URL=postgresql://postgres:postgres@host.docker.internal:5432/geocorp_gis \
  geocorp-backend
```

## API Endpoints

### Companies
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/companies` | List all companies (paginated, filterable) |
| GET | `/companies/:id` | Get company by ID |
| POST | `/companies` | Create new company |
| PUT | `/companies/:id` | Update company |
| PATCH | `/companies/:id/archive` | Archive company |
| PATCH | `/companies/:id/restore` | Restore archived company |
| DELETE | `/companies/:id` | Delete company permanently |
| GET | `/companies/statistics` | Get company statistics |

### Attachments
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/companies/:companyId/photos` | Get company photos |
| POST | `/companies/:companyId/photos` | Upload photo |
| POST | `/photos/:photoId/primary` | Set primary photo |
| DELETE | `/photos/:photoId` | Delete photo |
| GET | `/companies/:companyId/logo` | Get company logo |
| POST | `/companies/:companyId/logo` | Upload logo |
| GET | `/companies/:companyId/documents` | Get company documents |
| POST | `/companies/:companyId/documents` | Upload document |
| DELETE | `/documents/:documentId` | Delete document |
| POST | `/companies/:companyId/scan` | Scan & match attachments |

### Categories
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/categories` | List all categories |
| GET | `/categories/:id` | Get category by ID |
| POST | `/categories` | Create category |
| PUT | `/categories/:id` | Update category |
| DELETE | `/categories/:id` | Delete category |

### Statuses
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/statuses` | List all statuses |
| GET | `/statuses/:id` | Get status by ID |

## Attachment Matching Configuration

The backend supports automatic attachment detection and matching based on configurable criteria:

### Configurable Fields
- **IP Address**: Match files containing company IP (e.g., `192.168.1.101`)
- **Port**: Match files containing port number (e.g., `_80_`)
- **Username**: Match files containing username
- **Password**: Match files containing password (disabled by default - sensitive)
- **Serial Number**: Match files containing serial number
- **Registration Code**: Match files containing registration code
- **Email**: Match files containing email or domain
- **Company Name**: Match files containing company name
- **City**: Match files containing city

### Combination Matching
When multiple fields are selected, **ALL** selected criteria must match for a file to be linked. This improves accuracy and prevents incorrect associations.

### Example
```
Company: Acme Corp
  IP: 192.168.1.101
  Port: 80
  Username: admin

Folder structure:
  All_images/
  └── 192.168.1.101_80_admin_12345/
      ├── 192.168.1.101_80_admin_12345_01.jpg
      └── 192.168.1.101_80_admin_12345_02.jpg

If matching by IP + Port + Username:
  → Both files match Acme Corp (all criteria match)

If matching by IP only:
  → Files with 192.168.1.101 match (regardless of port/username)
```

## Database Schema

See `prisma/schema.prisma` for the complete database schema.

### Key Tables
- **Company**: Main entity with all company data
- **Category**: Company classification
- **Status**: Company lifecycle status
- **AttachedFile**: Photos linked to companies
- **LogoFile**: Company logo
- **DocumentFile**: Documents linked to companies
- **ImportBatch**: Import operation tracking
- **ExportBatch**: Export operation tracking
- **User**: User accounts with roles
- **AuditEntry**: Audit trail
- **SyncQueue**: Offline-to-online sync queue
- **AttachmentMatchConfig**: User's attachment matching preferences

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 4000 |
| `NODE_ENV` | Environment | development |
| `FRONTEND_URL` | Frontend URL for CORS | http://localhost:3000 |
| `DATABASE_URL` | PostgreSQL connection string | - |
| `UPLOAD_DIR` | File upload directory | ./uploads |
| `JWT_SECRET` | JWT signing secret | - |
| `JWT_EXPIRATION` | JWT expiration | 7d |

## Security

- JWT authentication on all endpoints
- Password hashing with bcrypt
- CORS configuration
- Helmet security headers
- Input validation with class-validator
- File upload validation

## File Storage

### Local Storage (default)
Files stored in `./uploads/companies/{companyId}/{type}/`

### Cloud Storage (configurable)
- AWS S3
- Google Cloud Storage

Configure via environment variables and update the attachments service.

## Real-time Updates

WebSocket support for real-time updates:
- Company created/updated/deleted
- Attachment added/removed
- Import/export progress

## Offline Support

Sync queue for offline-to-online synchronization:
- Changes queued locally when offline
- Automatically synced when connection restored
- Conflict resolution (later implementation)

## Testing

```bash
# Unit tests
npm test

# E2E tests
npm run test:e2e
```

## Production Deployment

```bash
# Build production image
docker build -t geocorp-backend:latest .

# Run with production settings
docker run -d \
  --name geocorp-backend \
  -p 4000:4000 \
  -e NODE_ENV=production \
  -e DATABASE_URL=postgresql://... \
  -e JWT_SECRET=your-secret \
  -v uploads:/app/uploads \
  geocorp-backend:latest
```

## Monitoring

Health check endpoint: `GET /health`

Returns:
```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

## Development

### Database Migrations

```bash
# Create new migration
npx prisma migrate dev --name add_new_field

# Apply migrations to production
npx prisma migrate deploy

# Reset database (development only)
npx prisma migrate reset
```

### Prisma Studio

```bash
npx prisma studio
```

Opens a GUI at http://localhost:5555 for database exploration.

## License

MIT
