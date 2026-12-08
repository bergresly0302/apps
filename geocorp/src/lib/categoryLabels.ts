/**
 * Category labels are resolved from the shared category record, with an
 * optional per-language override. Built-in labels fall back to i18n catalogs;
 * legacy customized names remain visible until language-specific labels are
 * saved. Category ids never change when display text changes.
 */
import { currentLang, translate, type Lang } from './i18n'

const customized = new Set<string>()

export const markCategoryCustomized = (id: string) => { customized.add(id) }
export const unmarkCategoryCustomized = (id: string) => { customized.delete(id) }
export const isCategoryCustomized = (id: string) => customized.has(id)

type T = (key: string, fallback?: string) => string
type LabelledCategory = { id: string; name: string; labels?: Partial<Record<Lang, string>> }

export const categoryLabelForLanguage = (cat: LabelledCategory | null | undefined, lang: Lang): string => {
  if (!cat) return ''
  const localized = cat.labels?.[lang]?.trim()
  if (localized) return localized
  return customized.has(cat.id) ? cat.name : translate(lang, `cat.${cat.id}`, undefined, cat.name)
}

export const categoryLabel = (t: T, cat: LabelledCategory | null | undefined): string => {
  if (!cat) return ''
  const localized = cat.labels?.[currentLang()]?.trim()
  if (localized) return localized
  return customized.has(cat.id) ? cat.name : t(`cat.${cat.id}`, cat.name)
}

export const categoryDesc = (t: T, cat: { id: string; description?: string } | null | undefined): string =>
  !cat ? '' : customized.has(cat.id) ? (cat.description ?? '') : t(`catDesc.${cat.id}`, cat.description ?? '')
