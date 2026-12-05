import { Button, Menu, useToast } from './ui/primitives'
import { Icon } from './ui/Icon'
import { useT } from '../lib/i18n'
import type { TableFormat } from '../lib/recordActions'

/** “Export” button with CSV / Excel choices. `onExport` builds and saves the file. */
export function ExportMenu({ label, onExport, disabled }: { label: string; onExport: (format: TableFormat) => Promise<void> | void; disabled?: boolean }) {
  const t = useT()
  const toast = useToast()
  const run = async (format: TableFormat) => {
    try { await onExport(format) } catch (e) { toast((e as Error).message || t('export.failed', 'The file could not be created'), 'error') }
  }
  return (
    <Menu trigger={(p) => <Button variant="secondary" icon="download" iconRight="chevronDown" disabled={disabled} {...p}>{label}</Button>}>
      {(close) => (
        <>
          <button className="menu__item" onClick={() => { close(); void run('xlsx') }}><Icon name="file" size={14} /> {t('export.xlsx', 'Excel (.xlsx)')}</button>
          <button className="menu__item" onClick={() => { close(); void run('csv') }}><Icon name="file" size={14} /> {t('export.csv', 'CSV (.csv)')}</button>
        </>
      )}
    </Menu>
  )
}
