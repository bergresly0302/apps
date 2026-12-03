/* Password flows end-to-end: demo sign-in, change, forgot/reset, admin-created
   accounts, the legacy (non-secure context) hash round-trip + repair, and the
   record password field round-trip. */
import './test-node-env'
import {
  ensureSeededAccounts, authenticate, changePassword, requestPasswordReset,
  resetPassword, createManagedAccount, DEMO_LOGIN, hashPassword, verifyPassword, readAccounts,
} from '../src/lib/auth'
import { normalizeCompany } from '../src/lib/normalize'
import { SEED_FIELD_DEFS, readField, formatFieldValue } from '../src/lib/customFields'

const ACCOUNTS_KEY = 'geocorp.accounts.v2'
let failed = 0
const ok = (label: string, cond: boolean, extra = '') => {
  if (cond) console.log(`  OK ${label}`)
  else { failed++; console.log(`  FAIL ${label} ${extra}`) }
}

async function main() {
  /* 1 — demo sign-in */
  const accounts = await ensureSeededAccounts()
  ok('four demo accounts seeded', accounts.length === 4, `got ${accounts.length}`)
  ok('demo sign-in works', (await authenticate(DEMO_LOGIN.email, DEMO_LOGIN.password)).ok)
  ok('wrong password rejected', !(await authenticate(DEMO_LOGIN.email, 'wrong-password')).ok)

  /* 2 — change password */
  const elena = readAccounts().find((a) => a.email === DEMO_LOGIN.email)!
  const changed = await changePassword(elena.id, DEMO_LOGIN.password, 'NewPass1!')
  ok('change password accepted', changed.ok, JSON.stringify(changed))
  ok('new password signs in', (await authenticate(DEMO_LOGIN.email, 'NewPass1!')).ok)
  ok('old password rejected after change', !(await authenticate(DEMO_LOGIN.email, DEMO_LOGIN.password)).ok)

  /* 3 — forgot password → token → reset */
  const reset = requestPasswordReset(DEMO_LOGIN.email)
  ok('reset token issued', reset.ok)
  if (reset.ok) {
    const applied = await resetPassword(DEMO_LOGIN.email, reset.token, 'ResetPass1!')
    ok('reset accepted', applied.ok, JSON.stringify(applied))
    ok('reset password signs in', (await authenticate(DEMO_LOGIN.email, 'ResetPass1!')).ok)
  }

  /* 4 — administrator creates an account with a password */
  const managed = await createManagedAccount({
    name: 'Test User', email: 'test.user@acme-holding.com', password: 'Managed1!', roleId: 'company-editor',
  })
  ok('admin-created account signs in', managed.ok && (await authenticate('test.user@acme-holding.com', 'Managed1!')).ok)

  /* 5 — legacy scheme (no Web Crypto — e.g. a non-secure context): the hash
        must round-trip; the old random-salt variant could never verify. */
  const desc = Object.getOwnPropertyDescriptor(globalThis, 'crypto')!
  try {
    Object.defineProperty(globalThis, 'crypto', {
      configurable: true, writable: true,
      value: { subtle: undefined, getRandomValues: (globalThis.crypto as Crypto).getRandomValues.bind(globalThis.crypto) },
    })
    const legacy = await hashPassword('Legacy1!x')
    ok('non-secure context falls back to legacy', legacy.startsWith('legacy$'), legacy.slice(0, 20))
    ok('legacy hash verifies (fixed salt)', await verifyPassword('Legacy1!x', legacy))
    ok('wrong password fails legacy verify', !(await verifyPassword('nope', legacy)))
  } finally {
    Object.defineProperty(globalThis, 'crypto', desc)
  }

  /* 6 — repair: a demo account poisoned with an unverifiable legacy hash
        (the historical bug) is restored to the demo password on next sign-in. */
  const poisoned = readAccounts().map((a) =>
    a.email === orgLocalEmail() ? { ...a, passHash: 'legacy$deadbeef' } : a)
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(poisoned))
  await ensureSeededAccounts()
  ok('broken legacy demo hash is repaired on sign-in',
    (await authenticate(DEMO_LOGIN.email, DEMO_LOGIN.password)).ok)

  /* 7 — record password field: stored, read back, masked in the UI. */
  const def = SEED_FIELD_DEFS.find((d) => d.id === 'cf-password')!
  const company = normalizeCompany({ id: 'c-1', name: 'Acme Holding', password: 'S3cret!Pass' }, 'c-1')
  ok('normalize keeps the password', company.password === 'S3cret!Pass', String(company.password))
  ok('readField returns the password', readField(company, def) === 'S3cret!Pass')
  ok('display masks the password', formatFieldValue(def, 'S3cret!Pass') === '••••••••')

  if (failed) {
    console.log(`\nFAIL password flows: ${failed} check(s)`)
    process.exitCode = 1
  } else {
    console.log('\nPASS password flows: all checks')
  }
}

/* Elena's seeded address — mirrors orgEmail('elena') without exporting it. */
function orgLocalEmail(): string {
  return 'elena' + String.fromCharCode(64) + 'acme-holding' + '.' + 'com'
}

void main()
