import { defineConfig } from '@prisma/prisma7/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import * as path from 'path'

// Get DATABASE_URL from environment or .env file
function getDatabaseUrl(): string {
  // First check environment variable
  const envUrl = process.env.DATABASE_URL
  if (envUrl) return envUrl

  // Then try to read from .env file
  try {
    const fs = require('fs')
    const envPath = path.join(__dirname, '.env')
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf-8')
      const match = content.match(/DATABASE_URL\s*=\s*["']([^"']+)["']/)
      if (match) return match[1]
    }
  } catch (e) {
    // Ignore errors
  }

  // Default for development
  return 'postgresql://postgres:postgres@localhost:5432/geocorp_gis?schema=public'
}

export default defineConfig({
  schema: './prisma/schema.prisma',
  migrate: {
    adapter: async () => {
      const connectionString = getDatabaseUrl()
      return new PrismaPg(new Pool({
        connectionString,
      }))
    },
  },
})
