/**
 * Category labels are store data with an i18n override for the *built-in*
 * taxonomy: seeded categories carry translations (`cat.<id>` / `catDesc.<id>`),
 * while user-created or user-renamed categories must render exactly what the
 * user typed. This registry tracks which ids diverge from the bundle; the
 * store marks them on load / add / update and clears them on removal.
 */
const customized = new Set<string>()

export const markCategoryCustomized = (id: string) => { customized.add(id) }
export const unmarkCategoryCustomized = (id: string) => { customized.delete(id) }
export const isCategoryCustomized = (id: string) => customized.has(id)

type T = (key: string, fallback?: string) => string

export const categoryLabel = (t: T, cat: { id: string; name: string } | null | undefined): string =>
  !cat ? '' : customized.has(cat.id) ? cat.name : t(`cat.${cat.id}`, cat.name)

export const categoryDesc = (t: T, cat: { id: string; description?: string } | null | undefined): string =>
  !cat ? '' : customized.has(cat.id) ? (cat.description ?? '') : t(`catDesc.${cat.id}`, cat.description ?? '')
