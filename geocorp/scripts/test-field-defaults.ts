/**
 * §12 — Field default values: parsing, coercion, choice validation.
 * Run with: npx tsx scripts/test-field-defaults.ts
 */
import assert from 'node:assert'
import { loadLanguage } from '../src/lib/i18n'
import { categoryLabelForLanguage } from '../src/lib/categoryLabels'
import { SEED_FIELD_DEFS } from '../src/lib/customFields'
import {
  defaultFromDef,
  defaultToStored,
  hasDisplayValue,
  makeField,
  liveStatusDefinitions,
  statusChoices,
  localizedOptionLabel,
  type FieldDraft,
} from '../src/lib/customFields'

await loadLanguage('ar')

let passed = 0
const ok = (label: string, fn: () => void) => {
  fn()
  passed += 1
  console.log(`  OK ${label}`)
}

ok('no default → null', () => {
  assert.equal(defaultFromDef({ type: 'short_text' }), null)
  assert.equal(defaultFromDef({ type: 'short_text', defaultValue: '' }), null)
})

ok('text stays text; numbers coerce to numbers', () => {
  assert.equal(defaultFromDef({ type: 'short_text', defaultValue: 'Acme' }), 'Acme')
  assert.equal(defaultFromDef({ type: 'integer', defaultValue: '12' }), 12)
  assert.equal(defaultFromDef({ type: 'decimal', defaultValue: '12.5' }), 12.5)
})

ok('boolean and multi defaults take their control shapes', () => {
  assert.equal(defaultFromDef({ type: 'boolean', defaultValue: 'true' }), true)
  assert.equal(defaultFromDef({ type: 'boolean', defaultValue: 'false' }), false)
  assert.deepEqual(defaultFromDef({ type: 'multiselect', defaultValue: 'a, b , c' }), ['a', 'b', 'c'])
})

ok('company data views show populated text and valid false/zero values but omit blanks', () => {
  assert.equal(hasDisplayValue('  Acme Corporation  '), true)
  assert.equal(hasDisplayValue('   '), false)
  assert.equal(hasDisplayValue(null), false)
  assert.equal(hasDisplayValue(''), false)
  assert.equal(hasDisplayValue(0), true)
  assert.equal(hasDisplayValue(false), true)
  assert.equal(hasDisplayValue([]), false)
  assert.equal(hasDisplayValue(['Region A']), true)
})

ok('control values coerce back to stored text', () => {
  assert.equal(defaultToStored('short_text', 'Acme'), 'Acme')
  assert.equal(defaultToStored('integer', 12), '12')
  assert.equal(defaultToStored('boolean', true), 'true')
  assert.equal(defaultToStored('boolean', false), undefined)
  assert.equal(defaultToStored('multiselect', ['a', 'b']), 'a, b')
  assert.equal(defaultToStored('short_text', null), undefined)
  assert.equal(defaultToStored('short_text', ''), undefined)
})

ok('makeField keeps a valid choice default and drops an invalid one', () => {
  const base: FieldDraft = { label: 'Tier', type: 'select', options: ['Gold', 'Silver'], required: false, help: '' }
  const kept = makeField({ ...base, defaultValue: 'Gold' }, [])
  assert.equal(kept.defaultValue, 'Gold')
  const dropped = makeField({ ...base, defaultValue: 'Bronze' }, [])
  assert.equal(dropped.defaultValue, undefined)
})

ok('renamed configured statuses preserve ids and surface live labels across consumers', () => {
  const defs = [{
    id: 'status-field', key: 'statusId', label: 'Status', type: 'select' as const, target: 'company' as const,
    options: ['In progress', 'On hold'], optionValues: { 'In progress': 'active', 'On hold': 'paused' }, required: false,
  }]
  const choices = statusChoices(defs, [{ id: 'active', name: 'Active' }, { id: 'paused', name: 'Paused' }], (_key, fallback) => fallback ?? '')
  assert.deepEqual(choices, [{ id: 'active', label: 'In progress' }, { id: 'paused', label: 'On hold' }])
  assert.deepEqual(liveStatusDefinitions(defs, [{ id: 'active', name: 'Active', tone: 'success' }], (_key, fallback) => fallback ?? ''), [
    { id: 'active', name: 'In progress', tone: 'success' },
    { id: 'paused', name: 'On hold', tone: 'neutral' },
  ])
})

ok('language-specific taxonomy labels resolve without changing stored option values', () => {
  const typeDef = SEED_FIELD_DEFS.find((def) => def.key === 'type')!
  assert.equal(localizedOptionLabel(typeDef, 'Customer', 'en'), 'Client')
  assert.equal(localizedOptionLabel(typeDef, 'Customer', 'ar'), 'عميل')
  const edited = { ...typeDef, optionLabels: { Customer: { en: 'Account', ar: 'حساب' } } }
  assert.equal(localizedOptionLabel(edited, 'Customer', 'en'), 'Account')
  assert.equal(localizedOptionLabel(edited, 'Customer', 'ar'), 'حساب')
  const category = { id: 'manufacturing', name: 'Manufacturing', labels: { en: 'Production', ar: 'التصنيع' } }
  assert.equal(categoryLabelForLanguage(category, 'en'), 'Production')
  assert.equal(categoryLabelForLanguage(category, 'ar'), 'التصنيع')
})

console.log(`\nPASS field defaults and localized taxonomy: ${passed} checks`)
