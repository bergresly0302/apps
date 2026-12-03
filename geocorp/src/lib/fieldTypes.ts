import type { FieldType, FieldTypeMeta } from './types'

/**
 * Field type registry (specification Appendix G-1).
 * `group` drives the builder's field library sections; adding a type here is all
 * that is required for it to appear in the builder.
 */
export const fieldTypes: FieldTypeMeta[] = [
  // Text
  { type: 'short_text', label: 'Short text', group: 'Text', icon: 'file', description: 'Single-line text, codes, identifiers', arLabel: 'نص قصير', arDescription: 'نص من سطر واحد، رموز ومعرّفات' },
  { type: 'long_text', label: 'Long text', group: 'Text', icon: 'file', description: 'Multi-line descriptions and notes', arLabel: 'نص طويل', arDescription: 'أوصاف وملاحظات من عدة أسطر' },
  { type: 'email', label: 'Email', group: 'Text', icon: 'mail', description: 'Validated email with mailto action', arLabel: 'بريد إلكتروني', arDescription: 'بريد مُتحقَّق منه مع إجراء مراسلة' },
  { type: 'phone', label: 'Phone', group: 'Text', icon: 'phone', description: 'Format mask and country code', arLabel: 'هاتف', arDescription: 'قناع تنسيق ورمز الدولة' },
  { type: 'url', label: 'Website URL', group: 'Text', icon: 'globe', description: 'Validated link with browser launch', arLabel: 'رابط موقع', arDescription: 'رابط مُتحقَّق منه يفتح في المتصفح' },
  // Numeric
  { type: 'integer', label: 'Integer', group: 'Numeric', icon: 'hash', description: 'Whole numbers with bounds', arLabel: 'عدد صحيح', arDescription: 'أعداد صحيحة بحدود' },
  { type: 'decimal', label: 'Decimal', group: 'Numeric', icon: 'hash', description: 'Precision numbers with unit label', arLabel: 'عدد عشري', arDescription: 'أعداد بدقة مع وحدة قياس' },
  { type: 'currency', label: 'Currency', group: 'Numeric', icon: 'trend', description: 'Decimal-safe money values', arLabel: 'عملة', arDescription: 'قيم نقدية آمنة عشريًا' },
  { type: 'percentage', label: 'Percentage', group: 'Numeric', icon: 'trend', description: '0–100 with precision', arLabel: 'نسبة مئوية', arDescription: 'من 0 إلى 100 بدقة' },
  // Date & time
  { type: 'date', label: 'Date', group: 'Date & time', icon: 'calendar', description: 'Calendar date in ISO format', arLabel: 'تاريخ', arDescription: 'تاريخ تقويمي بصيغة ISO' },
  { type: 'time', label: 'Time', group: 'Date & time', icon: 'clock', description: 'Time value, 12h or 24h', arLabel: 'وقت', arDescription: 'قيمة وقت بنظام 12 أو 24 ساعة' },
  { type: 'datetime', label: 'Date & time', group: 'Date & time', icon: 'calendar', description: 'Timestamp stored in UTC', arLabel: 'تاريخ ووقت', arDescription: 'طابع زمني محفوظ بتوقيت UTC' },
  // Selection
  { type: 'boolean', label: 'Yes / No', group: 'Selection', icon: 'toggle', description: 'True / false toggle', arLabel: 'نعم / لا', arDescription: 'مفتاح صحيح / خطأ' },
  { type: 'select', label: 'Dropdown', group: 'Selection', icon: 'chevronDown', description: 'Single choice from options', arLabel: 'قائمة منسدلة', arDescription: 'اختيار واحد من الخيارات' },
  { type: 'multiselect', label: 'Multi-select', group: 'Selection', icon: 'list', description: 'Multiple choices with min/max', arLabel: 'اختيار متعدد', arDescription: 'عدة خيارات مع حد أدنى وأقصى' },
  { type: 'radio', label: 'Radio group', group: 'Selection', icon: 'radio', description: 'Visible single choice', arLabel: 'أزرار اختيار', arDescription: 'اختيار واحد ظاهر' },
  { type: 'checkbox_group', label: 'Checkbox group', group: 'Selection', icon: 'check', description: 'Visible multiple choice', arLabel: 'مجموعة مربعات اختيار', arDescription: 'اختيار متعدد ظاهر' },
  { type: 'rating', label: 'Rating', group: 'Selection', icon: 'target', description: 'Star or numeric scale', arLabel: 'تقييم', arDescription: 'مقياس نجوم أو أرقام' },
  // Geographic
  { type: 'address', label: 'Address', group: 'Geographic', icon: 'home', description: 'Structured postal components', arLabel: 'عنوان', arDescription: 'مكوّنات بريدية منظمة' },
  { type: 'coordinates', label: 'Coordinates', group: 'Geographic', icon: 'pin', description: 'WGS84 latitude and longitude pair', arLabel: 'إحداثيات', arDescription: 'زوج خط عرض وخط طول WGS84' },
  { type: 'polygon', label: 'Area / polygon', group: 'Geographic', icon: 'split', description: 'Drawable boundary stored as GeoJSON', arLabel: 'مساحة / مضلع', arDescription: 'حدود قابلة للرسم محفوظة بصيغة GeoJSON' },
  // Media
  { type: 'image', label: 'Image upload', group: 'Media', icon: 'image', description: 'Photos with thumbnails and descriptions', arLabel: 'رفع صور', arDescription: 'صور مع مصغرات وأوصاف' },
  { type: 'file', label: 'File attachment', group: 'Media', icon: 'file', description: 'Documents with MIME and checksum', arLabel: 'مرفق ملف', arDescription: 'مستندات مع نوع MIME وبصمة تحقق' },
  { type: 'signature', label: 'Signature', group: 'Media', icon: 'edit', description: 'Handwritten signature pad', arLabel: 'توقيع', arDescription: 'لوحة توقيع بخط اليد' },
  // Advanced
  { type: 'formula', label: 'Formula', group: 'Advanced', icon: 'formula', description: 'Calculated read-only value', arLabel: 'معادلة', arDescription: 'قيمة محسوبة للقراءة فقط' },
  { type: 'relationship', label: 'Relationship', group: 'Advanced', icon: 'link', description: 'Link to another record', arLabel: 'علاقة', arDescription: 'ربط بسجل آخر' },
  { type: 'lookup', label: 'Lookup', group: 'Advanced', icon: 'search', description: 'Mirror an attribute from a linked record', arLabel: 'بحث مرجعي', arDescription: 'عكس خاصية من سجل مرتبط' },
  { type: 'repeating', label: 'Repeating section', group: 'Advanced', icon: 'repeat', description: 'Group of repeatable child fields', arLabel: 'قسم متكرر', arDescription: 'مجموعة حقول فرعية قابلة للتكرار' },
  { type: 'tags', label: 'Tags', group: 'Advanced', icon: 'tags', description: 'Keyword chips', arLabel: 'وسوم', arDescription: 'رقائق كلمات مفتاحية' },
  { type: 'auto_number', label: 'Auto number', group: 'Advanced', icon: 'hash', description: 'Sequential identifier with prefix', arLabel: 'ترقيم تلقائي', arDescription: 'معرّف تسلسلي مع بادئة' },
]

export const fieldTypeMeta = (t: FieldType) =>
  fieldTypes.find((f) => f.type === t) ?? fieldTypes[0]

export const fieldGroups = Array.from(new Set(fieldTypes.map((f) => f.group)))

/** Field-type label in the active interface language. */
export const fieldTypeLabel = (meta: FieldTypeMeta, lang: string) =>
  (lang === 'ar' && meta.arLabel) || meta.label

/** Field-type one-line description in the active interface language. */
export const fieldTypeDescription = (meta: FieldTypeMeta, lang: string) =>
  (lang === 'ar' && meta.arDescription) || meta.description

/** Library group names, the same set in Arabic. */
export const FIELD_GROUP_AR: Record<string, string> = {
  Text: 'نص',
  Numeric: 'أرقام',
  'Date & time': 'التاريخ والوقت',
  Selection: 'الاختيار',
  Geographic: 'جغرافي',
  Media: 'الوسائط',
  Advanced: 'متقدم',
}
