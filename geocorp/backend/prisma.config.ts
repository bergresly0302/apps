import 'dotenv/config'
import { defineConfig } from 'prisma7/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'

export default defineConfig({
  schema: './prisma/schema.prisma',
  migrate: {
    adapter: async () => {
      return new PrismaPg(new Pool({
        connectionString: process.env.DATABASE_URL,
      }))
    },
  },
})
