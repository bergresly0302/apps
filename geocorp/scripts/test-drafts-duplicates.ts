/**
 * Autosaved drafts (src/lib/drafts.ts) and duplicate warnings
 * (src/lib/duplicates.ts):
 *   - a draft survives a "reload" (read back from browser storage)
 *   - drafts are per member and per record
 *   - storage full → a lighter draft (without inline pictures) is kept
 *   - expired drafts are dropped
 *   - same name + city / same registration code → warning; self, archived and
 *     different cities are not duplicates; Arabic diacritics/spacing ignored
 * Run: npx tsx scripts/test-drafts-duplicates.ts
 */
import './test-node-env'
import { clearDraft, pruneDrafts, readDraft, writeDraft } from '../src/lib/drafts'
import { findDuplicate } from '../src/lib/duplicates'
import type { Company } from '../src/lib/types'

let failed = 0
let passed = 0
const ok = (label: string, cond: boolean, extra = '') => {
  if (cond) { passed++; console.log(`  OK ${label}`) } else { failed++; console.log(`  FAIL ${label} ${extra}`) }
}
const signIn = (id: string) => localStorage.setItem('geocorp.session.v1', JSON.stringify({ accountId: id, email: `${id}@x.org`, name: id, roleId: 'admin', at: new Date().toISOString() }))

console.log('Drafts')
signIn('acc-1')
writeDraft('company', 'new', { values: { name: 'Nile Trading' } })
ok('a draft is read back after a reload', readDraft<{ values: { name: string } }>('company', 'new')?.data.values.name === 'Nile Trading')
ok('another record has no draft', readDraft('company', 'c-42') === null)
signIn('acc-2')
ok('another member does not see it', readDraft('company', 'new') === null)
signIn('acc-1')
clearDraft('company', 'new')
ok('saving / discarding removes it', readDraft('company', 'new') === null)

/* Storage full for big values: the lighter version is stored. */
const realSet = localStorage.setItem.bind(localStorage)
localStorage.setItem = (k: string, v: string) => { if (v.length > 2000) throw new Error('QuotaExceededError'); realSet(k, v) }
const heavy = { values: { name: 'Delta' }, photos: [{ src: 'data:image/png;base64,' + 'A'.repeat(5000) }, { src: '/api/files/' + 'a'.repeat(64) }] }
const stored = writeDraft('company', 'c-1', heavy, { lighten: (d) => ({ ...d, photos: d.photos.filter((p) => !p.src.startsWith('data:')) }) })
localStorage.setItem = realSet
const back = readDraft<typeof heavy>('company', 'c-1')
ok('storage full → typed values still kept', stored && back?.data.values.name === 'Delta')
ok('…without the inline picture, keeping server pictures', back?.data.photos.length === 1 && back.data.photos[0].src.startsWith('/api/files/'))

/* Expiry. */
localStorage.setItem('geocorp.draft.company.acc-1.old.v1', JSON.stringify({ at: new Date(Date.now() - 31 * 86_400_000).toISOString(), data: {} }))
ok('expired drafts are pruned', pruneDrafts() >= 1 && readDraft('company', 'old') === null)
ok('fresh drafts are kept by pruning', readDraft('company', 'c-1') !== null)

console.log('Duplicates')
const co = (id: string, name: string, city: string, registerCode = '', archived = false) => ({ id, name, city, registerCode, archived } as unknown as Company)
const list = [co('a', 'Nile Trading', 'Cairo', 'REG-EG-1001'), co('b', 'شركة النيل', 'القاهرة'), co('c', 'Old Co', 'Giza', 'REG-X', true)]
ok('same name + city → warning', findDuplicate(list, { name: ' nile  trading ', city: 'CAIRO' })?.company.id === 'a')
ok('same name, other city → no warning', findDuplicate(list, { name: 'Nile Trading', city: 'Alexandria' }) === null)
ok('same registration code → warning (reason register)', findDuplicate(list, { name: 'Other', registerCode: 'reg-eg-1001' })?.reason === 'register')
ok('the record itself is not its duplicate', findDuplicate(list, { name: 'Nile Trading', city: 'Cairo', registerCode: 'REG-EG-1001' }, 'a') === null)
ok('archived records are ignored', findDuplicate(list, { name: 'Old Co', city: 'Giza', registerCode: 'REG-X' }) === null)
ok('Arabic diacritics are ignored', findDuplicate(list, { name: 'شَرِكة النيل', city: 'القاهرة' })?.company.id === 'b')
ok('empty name → nothing to compare', findDuplicate(list, { name: '', city: 'Cairo' }) === null)

console.log(failed ? `${failed} FAILED, ${passed} passed` : `ALL PASS (${passed} checks)`)
process.exit(failed ? 1 : 0)
