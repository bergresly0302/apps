/**
 * Attachment Match Configuration UI
 *
 * Allows users to select which company fields are used to identify attachments
 * during import. Supports:
 * - IP address
 * - Port
 * - Username
 * - Password
 * - Serial number
 * - Registration code
 * - Email
 * - Company name
 * - City
 * - Any custom field
 * - Combinations of selected fields
 */

import { useState } from 'react'
import { Button, Card, Field, Toggle, useToast } from '../components/ui/primitives'
import { Icon } from '../components/ui/Icon'
import { useT } from '../lib/i18n'
import type { AttachmentMatchConfig } from '../lib/importAttachmentResolver'
import { DEFAULT_MATCH_CONFIG } from '../lib/importAttachmentResolver'
import type { CustomFieldDef } from '../lib/types'

interface AttachmentMatchConfigProps {
  config: AttachmentMatchConfig
  onChange: (config: AttachmentMatchConfig) => void
  customFields?: CustomFieldDef[]
  onReset?: () => void
}

export function AttachmentMatchConfig({
  config,
  onChange,
  customFields = [],
  onReset,
}: AttachmentMatchConfigProps) {
  const t = useT()
  const toast = useToast()

  // Group the matching options for better UX
  const standardFields = [
    { key: 'ipAddress', label: 'field.ipAddress', description: 'Match by IP address (e.g., 192.168.1.101)' },
    { key: 'port', label: 'field.port', description: 'Match by port number (e.g., 80, 443)' },
    { key: 'username', label: 'field.username', description: 'Match by username' },
    { key: 'password', label: 'field.password', description: 'Match by password (sensitive - use with caution)' },
    { key: 'serialNumber', label: 'field.serialNumber', description: 'Match by serial number' },
    { key: 'registerCode', label: 'field.registerCode', description: 'Match by registration code' },
    { key: 'email', label: 'field.email', description: 'Match by email address or domain' },
    { key: 'name', label: 'field.name', description: 'Match by company name' },
    { key: 'city', label: 'field.city', description: 'Match by city' },
  ]

  // Get custom field options
  const customFieldOptions = customFields
    .filter((f) => f.target === 'custom' && f.type !== 'logo' && f.type !== 'photos')
    .map((f) => ({
      key: f.key,
      label: f.label,
    }))

  const handleToggle = (key: keyof AttachmentMatchConfig) => {
    if (key === 'customFields') return
    onChange({
      ...config,
      [key]: !config[key],
    })
  }

  const handleCustomFieldToggle = (fieldKey: string) => {
    const currentIndex = config.customFields.indexOf(fieldKey)
    if (currentIndex >= 0) {
      onChange({
        ...config,
        customFields: config.customFields.filter((k) => k !== fieldKey),
      })
    } else {
      onChange({
        ...config,
        customFields: [...config.customFields, fieldKey],
      })
    }
  }

  const handleReset = () => {
    onChange(DEFAULT_MATCH_CONFIG)
    toast(t('action.reset'), 'success')
  }

  // Check if any fields are selected
  const hasSelection =
    config.ipAddress ||
    config.port ||
    config.username ||
    config.password ||
    config.serialNumber ||
    config.registerCode ||
    config.email ||
    config.name ||
    config.city ||
    config.customFields.length > 0

  return (
    <Card title={t('io.matchConfigTitle', 'Attachment Matching Configuration')}>
      <div className="match-config">
        {/* Standard fields */}
        <div className="match-config__section">
          <div className="match-config__section-title">{t('io.standardFields', 'Standard Company Fields')}</div>
          <div className="match-config__fields">
            {standardFields.map((field) => (
              <label key={field.key} className={`match-config__field ${config[field.key] ? 'is-selected' : ''}`}>
                <input
                  type="checkbox"
                  checked={config[field.key] as boolean}
                  onChange={() => handleToggle(field.key)}
                />
                <span className="match-config__field-label">{t(field.label, field.key)}</span>
                <span className="match-config__field-desc t-2xs t-subtle">{t(field.description + 'Desc', field.description)}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Custom fields */}
        {customFieldOptions.length > 0 && (
          <div className="match-config__section">
            <div className="match-config__section-title">{t('io.customFields', 'Custom Fields')}</div>
            <div className="match-config__fields">
              {customFieldOptions.map((field) => (
                <label key={field.key} className={`match-config__field ${config.customFields.includes(field.key) ? 'is-selected' : ''}`}>
                  <input
                    type="checkbox"
                    checked={config.customFields.includes(field.key)}
                    onChange={() => handleCustomFieldToggle(field.key)}
                  />
                  <span className="match-config__field-label">{t(`customField.${field.key}`, field.label)}</span>
                </label>
              ))}
            </div>
            {config.customFields.length > 0 && (
              <div className="match-config__summary t-xs t-subtle mt-2">
                {t('io.customFieldsSelected', '{n} custom field(s) selected').replace('{n}', String(config.customFields.length))}
              </div>
            )}
          </div>
        )}

        {/* Combination hint */}
        {hasSelection && (
          <div className="match-config__combination-info">
            <Icon name="info" size={14} />
            <span className="t-xs t-subtle">
              {t('io.combinationInfo', 'When multiple fields are selected, they work together to improve matching accuracy. All selected criteria must match for a file to be linked.')}
            </span>
          </div>
        )}

        {/* Empty state */}
        {!hasSelection && (
          <div className="match-config__empty">
            <Icon name="alertCircle" size={14} />
            <span className="t-xs t-subtle">{t('io.noFieldsSelected', 'No fields selected. Attachments will not be automatically matched.')}</span>
          </div>
        )}

        {/* Actions */}
        <div className="match-config__actions">
          {onReset && (
            <Button variant="secondary" size="sm" icon="rotateCcw" onClick={handleReset}>
              {t('io.resetDefaults', 'Reset to defaults')}
            </Button>
          )}
          <div className="match-config__selection-info">
            <span className="t-xs t-subtle">
              {t('io.fieldsSelectedCount', '{n} field(s) selected').replace('{n}', String(
                [config.ipAddress, config.port, config.username, config.password, config.serialNumber, config.registerCode, config.email, config.name, config.city].filter(Boolean).length + config.customFields.length
              ))}
            </span>
          </div>
        </div>
      </div>
    </Card>
  )
}
