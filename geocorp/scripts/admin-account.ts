/**
 * Administrator recovery — run on the computer that hosts the GeoCorp server:
 *
 *   npm run admin -- --email you@example.org --password 'New#Pass2026' [--name "Your name"]
 *
 * Creates the administrator, or turns an existing account into an active
 * administrator with this new password (its other devices are signed out).
 * Use it when nobody can sign in as an administrator any more. It works on
 * the data/ folder directly and is not reachable from the network.
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { upsertAdministrator } from './account-store'

const args = process.argv.slice(2)
const arg = (name: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined }
const email = arg('email')
const password = arg('password')
if (!email || !password) {
  console.error('Usage: npm run admin -- --email you@example.org --password \'New#Pass2026\' [--name "Your name"]')
  process.exit(2)
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
try {
  const { account, created } = upsertAdministrator(root, { email, password, name: arg('name') })
  console.log(`${created ? 'Created' : 'Updated'} administrator ${account.email} (${account.name}). Sign in with this e-mail and the new password.`)
} catch (e) {
  console.error((e as Error).message)
  process.exit(1)
}
