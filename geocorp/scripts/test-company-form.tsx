/* Interaction test: Add Company — Cancel button, discard prompt, and the
   field-editor-must-not-submit-the-company-form regression. */
import './test-dom-env'
import { useState } from 'react'
import { act } from 'react-dom/test-utils'
import { createRoot, type Root } from 'react-dom/client'
import type { ReactElement, ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { StoreProvider } from '../src/lib/store'
import { I18nProvider } from '../src/lib/i18n'
import { ToastProvider } from '../src/components/ui/primitives'
import { CompanyForm } from '../src/components/CompanyForm'

const doc = document
let failed = 0
const ok = (label: string, cond: boolean, extra = '') => {
  if (cond) console.log(`  OK ${label}`)
  else { failed++; console.log(`  FAIL ${label} ${extra}`) }
}

const dialogs = (): HTMLElement[] => [...doc.querySelectorAll('[role="dialog"]')] as HTMLElement[]
const byText = (root: HTMLElement | Document, text: string): HTMLButtonElement | null =>
  ([...root.querySelectorAll('button')] as HTMLButtonElement[])
    .find((b) => (b.textContent ?? '').trim().includes(text)) ?? null

const click = async (el: Element) => {
  await act(async () => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  })
}

const typeInto = async (input: HTMLInputElement, value: string) => {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value')?.set
    setter?.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

function Harness({ onCloseSpy, company, onCompany }: {
  onCloseSpy: () => void
  company?: Parameters<typeof CompanyForm>[0]['company']
  onCompany?: (c: NonNullable<Parameters<typeof CompanyForm>[0]['company']>) => void
}) {
  const [open, setOpen] = useState(true)
  return (
    <CompanyForm
      open={open}
      company={company}
      onClose={() => { onCloseSpy(); setOpen(false) }}
      onSaved={(c) => { if (c && onCompany) onCompany(c) }}
    />
  )
}

const wrap = (node: ReactNode) => (
  <MemoryRouter>
    <I18nProvider>
      <ToastProvider>
        <StoreProvider>{node}</StoreProvider>
      </ToastProvider>
    </I18nProvider>
  </MemoryRouter>
)

async function mount(el: ReactElement) {
  const container = doc.createElement('div')
  doc.body.appendChild(container)
  const root: Root = createRoot(container)
  await act(async () => { root.render(el) })
  return {
    container,
    unmount: async () => {
      await act(async () => { root.unmount() })
      container.remove()
    },
  }
}

async function main() {
/* 1 — pristine Add Company: Cancel closes immediately, no discard prompt. */
{
  let closed = 0
  const m = await mount(wrap(<Harness onCloseSpy={() => { closed++ }} />))
  ok('pristine: Add Company dialog open', dialogs().length === 1, `dialogs=${dialogs().length}`)
  for (const id of ['cf-name', 'cf-governorate', 'cf-city', 'cf-address', 'cf-lat', 'cf-lng', 'cf-type', 'cf-status', 'cf-importance', 'cf-register', 'cf-email', 'cf-username', 'cf-password', 'cf-serial', 'cf-ipAddress', 'cf-port', 'cf-description', 'cf-note']) {
    ok(`default Add Company field is active: ${id}`, Boolean(m.container.querySelector(`#${id}`)))
  }
  ok('default Add Company map picker is available', Boolean(m.container.querySelector('.coord-trigger')))
  ok('default Add Company document attachment picker is available', Boolean(m.container.querySelector('input[aria-label="Add document attachments"]')))
  const firstDialog = dialogs()[0]
  ok('pristine: focus moved into the dialog', Boolean(firstDialog && doc.activeElement && firstDialog.contains(doc.activeElement)))
  await act(async () => {
    doc.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
  })
  ok('pristine: Enter inside the dialog does not validate the form',
    !(doc.body.textContent ?? '').includes('Please correct'))
  const cancel = byText(doc, 'Cancel')
  ok('pristine: Cancel button found', Boolean(cancel))
  if (cancel) await click(cancel)
  ok('pristine: Cancel closes the dialog', closed === 1 && dialogs().length === 0,
    `closed=${closed} dialogs=${dialogs().length}`)
  await m.unmount()
}

/* 2 — dirty Add Company: Cancel asks, Discard closes. */
{
  let closed = 0
  const m = await mount(wrap(<Harness onCloseSpy={() => { closed++ }} />))
  const input = m.container.querySelector<HTMLInputElement>('input.input, input[type="text"]')
  ok('dirty: a text input exists', Boolean(input))
  if (input) await typeInto(input, 'Changed')
  const cancel = byText(doc, 'Cancel')
  if (cancel) await click(cancel)
  ok('dirty: Cancel opens the discard prompt', dialogs().length === 2 && closed === 0,
    `dialogs=${dialogs().length} closed=${closed}`)
  const discard = byText(doc, 'Discard')
  ok('dirty: Discard button found', Boolean(discard))
  if (discard) await click(discard)
  ok('dirty: Discard closes the dialog', closed === 1 && dialogs().length === 0,
    `closed=${closed} dialogs=${dialogs().length}`)
  await m.unmount()
}

/* 3 — saving a field in the field editor must NOT validate the company form. */
{
  let closed = 0
  const m = await mount(wrap(<Harness onCloseSpy={() => { closed++ }} />))
  const toggle = byText(doc, 'Fields in this form')
  ok('editor: field section toggle found', Boolean(toggle))
  if (toggle) await click(toggle)
  const add = byText(doc, 'Add field')
  ok('editor: Add field button found', Boolean(add))
  if (add) await click(add)
  ok('editor: field editor dialog open', dialogs().length === 2, `dialogs=${dialogs().length}`)
  const editor = dialogs()[1]
  const label = editor?.querySelector<HTMLInputElement>('#fe-label')
  ok('editor: label input found', Boolean(label))
  if (label) await typeInto(label, 'Verification field')
  const typeSel = editor?.querySelector<HTMLSelectElement>('#fe-type')
  if (typeSel) {
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(typeSel), 'value')?.set
      setter?.call(typeSel, 'short_text')
      typeSel.dispatchEvent(new Event('change', { bubbles: true }))
    })
  }
  const save = editor ? byText(editor, 'Add field') : null
  ok('editor: save button found', Boolean(save))
  if (save) await click(save)
  const body = doc.body.textContent ?? ''
  ok('editor: company validation did NOT fire', !body.includes('Please correct'),
    'banner/toast appeared after saving a field')
  ok('editor: field editor closed after save', dialogs().length === 1, `dialogs=${dialogs().length}`)
  await m.unmount()
}

/* 4 — the password field in Add Company: type → save → reopen shows it. */
{
  let saved: { password?: string } | null = null
  const m = await mount(wrap(
    <Harness onCloseSpy={() => {}} onCompany={(c) => { saved = c }} />,
  ))
  const name = m.container.querySelector<HTMLInputElement>('#cf-name')
  const city = m.container.querySelector<HTMLInputElement>('#cf-city')
  const pass = m.container.querySelector<HTMLInputElement>('#cf-password')
  ok('password: field present in Add Company', Boolean(pass))
  if (name) await typeInto(name, 'Acme Holding')
  if (city) await typeInto(city, 'Sofia')
  if (pass) await typeInto(pass, 'S3cret!Pass')
  const create = byText(doc, 'Create company')
  ok('password: Create company button found', Boolean(create))
  if (create) await click(create)
  ok('password: saved on the record', saved?.password === 'S3cret!Pass', String(saved?.password))
  await m.unmount()

  /* Reopen as an edit — the store persisted the value and seeds it back. */
  const m2 = await mount(wrap(
    <Harness onCloseSpy={() => {}} company={saved as never} />,
  ))
  const pass2 = m2.container.querySelector<HTMLInputElement>('#cf-password')
  ok('password: restored when editing the record', pass2?.value === 'S3cret!Pass', String(pass2?.value))
  await m2.unmount()
}

/* 5 — editing shows EVERY field, including ones hidden from the create form
   (asset class, data confidence…), and the newer built-ins (region, tags,
   employees, revenue) carry the record's values. */
{
  const record = {
    id: 'c-edit-1', name: 'Edit Me', city: 'Amman', country: 'JO', region: 'North', address: '', lat: 31.9, lng: 35.9,
    categoryId: 'technology', statusId: 'active', phone: '', email: '', website: '', employees: 321, revenue: 4500000,
    description: '', tags: ['red', 'blue'], contacts: [], formVersion: 3, syncState: 'synced',
    updatedAt: '2026-12-01T00:00:00.000Z', createdAt: '2026-12-01T00:00:00.000Z', createdBy: 't', healthScore: 60,
    photos: [], documents: [], recordVersion: 1, customFields: { asset_class: 'Leased' },
    summary: '', governorate: '', port: '', ipAddress: '', username: '', password: '', importance: '', type: '', note: '',
    number: '', serialNumber: '', registerCode: '',
  }
  const create = await mount(wrap(<Harness onCloseSpy={() => {}} />))
  ok('all fields: hidden field NOT on the create form', !create.container.querySelector('#cf-asset-class'))
  await create.unmount()
  const edit = await mount(wrap(<Harness onCloseSpy={() => {}} company={record as never} />))
  const q = (id: string) => edit.container.querySelector<HTMLInputElement>(`#${id}`)
  ok('all fields: hidden field shown when editing', Boolean(q('cf-asset-class')))
  ok('all fields: hidden field carries its value', q('cf-asset-class')?.value === 'Leased', String(q('cf-asset-class')?.value))
  ok('all fields: region shown with value', q('cf-region')?.value === 'North', String(q('cf-region')?.value))
  ok('all fields: employees shown with value', q('cf-employees')?.value === '321', String(q('cf-employees')?.value))
  ok('all fields: revenue shown with value', q('cf-revenue')?.value === '4500000', String(q('cf-revenue')?.value))
  ok('all fields: tags field present', Boolean(q('cf-tags')) || edit.container.textContent!.includes('red'))
  await edit.unmount()
}

/* 6 — autosaved draft: typed values survive a closed tab / reload and are
   offered back; discarding removes the draft. */
{
  const m = await mount(wrap(<Harness onCloseSpy={() => {}} />))
  const name = m.container.querySelector<HTMLInputElement>('#cf-name')
  if (name) await typeInto(name, 'Draft Survivor Ltd')
  await act(async () => { await new Promise((r) => setTimeout(r, 1900)) })
  ok('draft: "Draft saved" shown while typing', (doc.body.textContent ?? '').includes('Draft saved'))
  await m.unmount() /* tab closed without saving */

  const m2 = await mount(wrap(<Harness onCloseSpy={() => {}} />))
  ok('draft: offered when the form reopens', (doc.body.textContent ?? '').includes('Unsaved draft'))
  const restore = byText(doc, 'Restore draft')
  if (restore) await click(restore)
  const name2 = m2.container.querySelector<HTMLInputElement>('#cf-name')
  ok('draft: restore brings the typed value back', name2?.value === 'Draft Survivor Ltd', String(name2?.value))
  const cancel = byText(doc, 'Cancel')
  if (cancel) await click(cancel)
  const discard = byText(dialogs()[dialogs().length - 1] ?? doc, 'Discard')
  if (discard) await click(discard)
  await m2.unmount()
  const m3 = await mount(wrap(<Harness onCloseSpy={() => {}} />))
  ok('draft: discarding the form removes the draft', !(doc.body.textContent ?? '').includes('Unsaved draft'))
  await m3.unmount()
}

/* 7 — duplicate warning: the same name + city as an existing record. */
{
  /* Start a fresh first-run store so its bundled sample record is present. */
  localStorage.removeItem('geocorp.form.v1')
  const m = await mount(wrap(<Harness onCloseSpy={() => {}} />))
  const name = m.container.querySelector<HTMLInputElement>('#cf-name')
  const city = m.container.querySelector<HTMLInputElement>('#cf-city')
  if (name) await typeInto(name, 'helios  manufacturing')
  if (city) await typeInto(city, 'SOFIA')
  ok('duplicate: warning shown for the same name + city', (doc.body.textContent ?? '').includes('already exists'))
  ok('duplicate: offers to open the existing record', Boolean(byText(doc, 'Open it')))
  if (city) await typeInto(city, 'Plovdiv')
  ok('duplicate: other city → no warning', !(doc.body.textContent ?? '').includes('already exists'))
  await m.unmount()
}

if (failed) {
  console.log(`\nFAIL cancel/interaction: ${failed} check(s)`)
  process.exitCode = 1
} else {
  console.log('\nPASS cancel/interaction: all checks')
}
}

void main()
