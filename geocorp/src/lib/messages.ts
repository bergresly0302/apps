/**
 * Localised runtime messages.
 *
 * Library code (map import, backups, overlays, sync, the server) reports
 * problems as plain English `Error` messages — it has no access to the UI
 * language. Every toast passes through {@link localizeMessage}, which maps
 * the known messages (with their variable parts) to the active language, so
 * an Arabic user never sees an English error. Unknown messages pass through
 * unchanged — nothing is ever hidden.
 */
import type { Lang } from './i18n'

type Rule = [RegExp, string]

/* `$1`, `$2`… re-insert the captured variable parts (names, sizes, counts). */
const AR: Rule[] = [
  /* --- activity feed + audit trail (seed + recorded actions) --- */
  [/^System$/, 'النظام'],
  [/^Self-service$/, 'الخدمة الذاتية'],
  [/^updated$/, 'حدّث'],
  [/^created$/, 'أنشأ'],
  [/^archived$/, 'أرشف'],
  [/^conflict detected on$/, 'اكتشف تعارضًا في'],
  [/^imported (\d+) records into$/, 'استورد $1 سجلًا إلى'],
  [/^published form version (\d+) of$/, 'نشر الإصدار $1 من'],
  [/^completed overnight backup of$/, 'أكمل النسخ الاحتياطي الليلي لـ'],
  [/^exported (\d+) records from$/, 'صدّر $1 سجلًا من'],
  [/^Companies$/, 'الشركات'],
  [/^Company registration$/, 'تسجيل الشركات'],
  [/^Company registration v(\d+)$/, 'تسجيل الشركات الإصدار $1'],
  [/^Logistics category$/, 'فئة الخدمات اللوجستية'],
  [/^Logistics$/, 'الخدمات اللوجستية'],
  [/^Archived company$/, 'أرشف شركة'],
  [/^Published form v(\d+)$/, 'نشر النموذج الإصدار $1'],
  [/^Imported (\d+) records$/, 'استورد $1 سجلًا'],
  [/^Exported (\d+) records$/, 'صدّر $1 سجلًا'],
  [/^Changed role$/, 'غيّر الدور'],
  [/^Completed backup$/, 'أكمل النسخ الاحتياطي'],
  [/^Captured record offline$/, 'سجّل بيانات دون اتصال'],
  [/^Sync conflict detected$/, 'اكتُشف تعارض في المزامنة'],
  [/^Updated profile picture$/, 'حدّث صورة الملف الشخصي'],
  [/^Removed profile picture$/, 'أزال صورة الملف الشخصي'],
  [/^Changed password$/, 'غيّر كلمة المرور'],
  [/^Created record$/, 'أنشأ السجل'],
  [/^Edited record$/, 'عدّل السجل'],
  [/^Archived record$/, 'أرشف السجل'],
  [/^Restored record$/, 'استعاد السجل'],
  [/^Deleted record$/, 'حذف السجل'],
  [/^Restored an earlier version$/, 'استعاد إصدارًا سابقًا'],
  [/^Deleted sample data$/, 'حذف البيانات التجريبية'],
  [/^(\d+) records$/, '$1 سجلًا'],
  [/^Requested access$/, 'طلب صلاحية الوصول'],
  [/^Signed out a device$/, 'سجّل خروج جهاز'],
  [/^Reset password via recovery$/, 'أعاد تعيين كلمة المرور عبر الاسترداد'],
  [/^Switched account role$/, 'بدّل دور الحساب'],
  [/^Added user$/, 'أضاف مستخدمًا'],
  [/^Suspended user$/, 'علّق مستخدمًا'],
  [/^Reactivated user$/, 'أعاد تفعيل مستخدم'],
  [/^Removed user$/, 'أزال مستخدمًا'],
  [/^(.+) → (.+)$/, '$1 ← $2'],
  [/^Set picture privacy to public$/, 'غيّر خصوصية الصورة إلى: عامة'],
  [/^Set picture privacy to members$/, 'غيّر خصوصية الصورة إلى: الأعضاء فقط'],
  [/^Set picture privacy to private$/, 'غيّر خصوصية الصورة إلى: خاصة'],
  /* --- storage / quota --- */
  [/^Storage unavailable$/, 'التخزين غير متاح في هذا المتصفح'],
  [/^Could not store the map$/, 'تعذّر حفظ الخريطة'],
  [/^Could not store tiles$/, 'تعذّر حفظ البلاطات'],
  [/^Could not store the overlay$/, 'تعذّر حفظ الطبقة'],
  [/^Could not store the profile picture$/, 'تعذّر حفظ صورة الملف الشخصي'],
  [/^The map is too large for browser storage$/, 'الخريطة أكبر من مساحة تخزين المتصفح'],
  [/^Not enough browser storage for this overlay\. Free up space and try again\.$/, 'لا توجد مساحة كافية في تخزين المتصفح لهذه الطبقة. حرّر بعض المساحة وحاول مجددًا.'],
  [/^Not enough browser storage for this download \(needs ≈ (\d+) MB, ≈ (\d+) MB free\)\..*$/s, 'لا توجد مساحة كافية في تخزين المتصفح لهذا التنزيل (يحتاج ≈ $1 م.ب، والمتاح ≈ $2 م.ب). صغّر المنطقة أو نطاق التكبير، أو احفظ الخريطة على قرص الجهاز.'],
  [/^Not enough free disk space: the file needs (.+), (.+) is free\.$/, 'لا توجد مساحة كافية على القرص: يحتاج الملف $1، والمتاح $2.'],
  [/^The disk is full — the map was not saved\.$/, 'القرص ممتلئ — لم تُحفظ الخريطة.'],
  [/^The disk is full — the layer was not saved\.$/, 'القرص ممتلئ — لم تُحفظ الطبقة.'],
  [/^upload the layer data first$/, 'ارفع بيانات الطبقة أولًا'],
  /* --- map packs --- */
  [/^Layer not found$/, 'الطبقة غير موجودة'],
  [/^Bundled layer is missing$/, 'الطبقة المضمّنة مفقودة'],
  [/^This map is stored in the browser — it does not need its file$/, 'هذه الخريطة محفوظة في المتصفح — لا تحتاج إلى ملفها'],
  [/^That is not the same file — this layer needs “(.+)”\.$/, 'هذا ليس الملف نفسه — تحتاج هذه الطبقة إلى «$1».'],
  [/^That is not the same file — “(.+)” should be (.+) bytes\.$/, 'هذا ليس الملف نفسه — يجب أن يكون حجم «$1» ‏$2 بايت.'],
  [/^The GeoPackage has no tile layers$/, 'لا يحتوي ملف GeoPackage على طبقات بلاطات'],
  [/^The GeoPackage tile table "(.+)" is missing$/, 'جدول البلاطات «$1» مفقود في ملف GeoPackage'],
  [/^The archive has no tiles table$/, 'لا يحتوي الأرشيف على جدول بلاطات'],
  [/^The archive contains no tiles$/, 'لا يحتوي الأرشيف على أي بلاطات'],
  [/^The archive could not be indexed$/, 'تعذّرت فهرسة الأرشيف'],
  [/^This pack holds vector or unreadable tiles — raster imagery only \(PNG\/JPEG\/WebP\/GIF\)$/, 'تحتوي هذه الحزمة على بلاطات متجهية أو غير مقروءة — الصور النقطية فقط (PNG/JPEG/WebP/GIF)'],
  [/^This PMTiles archive holds vector tiles — raster imagery packs only.*$/, 'يحتوي أرشيف PMTiles هذا على بلاطات متجهية — تُقبل حزم الصور النقطية فقط'],
  [/^Reconnect the file once before saving it$/, 'أعد ربط الملف مرة واحدة قبل حفظه'],
  [/^Enter the file path to the \.mbtiles file$/, 'أدخل مسار ملف ‎.mbtiles'],
  [/^Unknown tile source$/, 'مصدر بلاطات غير معروف'],
  [/^This pack has no download to resume$/, 'لا يوجد تنزيل لاستئنافه في هذه الحزمة'],
  [/^Download cancelled — (\d+) of (\d+) tiles kept on this device\..*$/s, 'أُلغي التنزيل — حُفظت $1 من $2 بلاطة على هذا الجهاز. استأنفه من شاشة الخرائط دون اتصال.'],
  [/^Tile (\S+) failed \((\d+)\)\. The (\d+) tiles downloaded so far stay on this device.*$/s, 'فشلت البلاطة $1 ($2). تبقى البلاطات الـ$3 التي نُزّلت على هذا الجهاز — استأنف الحزمة من شاشة الخرائط دون اتصال.'],
  [/^Use an MBTiles, PMTiles or GeoPackage archive.*$/, 'استخدم أرشيف MBTiles أو PMTiles أو GeoPackage (‎.mbtiles / .pmtiles / .gpkg)'],
  [/^Not a PMTiles archive.*$/, 'الملف ليس أرشيف PMTiles صالحًا'],
  [/^Corrupt archive.*$/, 'الأرشيف تالف ولا يمكن قراءته'],
  [/^Corrupt PMTiles directory.*$/, 'دليل PMTiles تالف'],
  [/^Not a SQLite database.*$/i, 'الملف ليس قاعدة بيانات SQLite صالحة'],
  [/^The file at (.+) is (.+) and the server does not support byte-range requests.*$/s, 'حجم الملف في $1 هو $2 والخادم لا يدعم طلبات النطاق، لذا لا يمكن قراءته على أجزاء. استورد ملف ‎.mbtiles مباشرة.'],
  [/^Could not read (.+) \(HTTP (\d+)\)$/, 'تعذّرت قراءة $1 (HTTP $2)'],
  /* --- device disk (local server) --- */
  [/^Saving to the device disk needs the GeoCorp server.*$/s, 'الحفظ على قرص الجهاز يتطلب خادم GeoCorp (npm run dev / preview) — وهو غير متاح من هذه الصفحة.'],
  [/^The server could not save the map \(HTTP (\d+)\)$/, 'تعذّر على الخادم حفظ الخريطة (HTTP $1)'],
  [/^Upload failed \(HTTP (\d+)\)$/, 'فشل الرفع (HTTP $1)'],
  [/^The connection to the GeoCorp server was lost during the upload.*$/s, 'انقطع الاتصال بخادم GeoCorp أثناء الرفع — لم يُحفظ شيء. حاول مجددًا.'],
  [/^Upload cancelled — nothing was saved\.$/, 'أُلغي الرفع — لم يُحفظ شيء.'],
  [/^upload interrupted$/, 'انقطع الرفع'],
  [/^upload incomplete.*$/, 'الرفع غير مكتمل'],
  [/^The map could not be removed from the device disk.*$/, 'تعذّر حذف الخريطة من قرص الجهاز — هل خادم GeoCorp يعمل؟'],
  [/^Could not write the map file.*$/, 'تعذّرت كتابة ملف الخريطة على القرص'],
  /* --- overlays / vector --- */
  [/^The file contains no drawable features$/, 'لا يحتوي الملف على معالم قابلة للرسم'],
  [/^TopoJSON contains no objects$/, 'لا يحتوي ملف TopoJSON على كائنات'],
  [/^TopoJSON objects could not be decoded$/, 'تعذّر فك ترميز كائنات TopoJSON'],
  [/^The feature has no geometry$/, 'المعلم بلا شكل هندسي'],
  [/^Unsupported map format\..*$/, 'تنسيق خريطة غير مدعوم. استخدم GeoJSON أو TopoJSON بنظام WGS84 (EPSG:4326).'],
  [/^The KML file is not valid XML$/, 'ملف KML ليس XML صالحًا'],
  [/^The GPX file is not valid XML$/, 'ملف GPX ليس XML صالحًا'],
  [/^Unsupported file — use GeoJSON, TopoJSON, KML, GPX, or a Shapefile.*$/, 'ملف غير مدعوم — استخدم GeoJSON أو TopoJSON أو KML أو GPX أو Shapefile (‎.shp / .zip)'],
  /* --- backups --- */
  [/^Browser storage is full or unavailable — the backup could not be saved\..*$/s, 'تخزين المتصفح ممتلئ أو غير متاح — تعذّر حفظ النسخة الاحتياطية. نزّلها بدلًا من ذلك أو حرّر بعض المساحة.'],
  [/^The backup was written but could not be verified.*$/s, 'كُتبت النسخة الاحتياطية لكن تعذّر التحقق منها — قد يكون التخزين معطوبًا. نزّل نسخة للأمان.'],
  [/^This file is not a GeoCorp backup \(not valid JSON\)\.$/, 'هذا الملف ليس نسخة احتياطية من GeoCorp (ليس JSON صالحًا).'],
  [/^This file is not a GeoCorp backup \(unknown format\)\.$/, 'هذا الملف ليس نسخة احتياطية من GeoCorp (تنسيق غير معروف).'],
  [/^The backup file is damaged \(checksum mismatch\) — it was not imported\.$/, 'ملف النسخة الاحتياطية تالف (عدم تطابق المجموع الاختباري) — لم يُستورد.'],
  [/^That backup no longer exists\.$/, 'لم تعد هذه النسخة الاحتياطية موجودة.'],
  [/^This backup is damaged \(checksum mismatch\) — nothing was changed\.$/, 'هذه النسخة الاحتياطية تالفة (عدم تطابق المجموع الاختباري) — لم يتغيّر شيء.'],
  [/^Your session has ended — sign in again to manage backups\.$/, 'انتهت جلستك — سجّل الدخول مرة أخرى لإدارة النسخ الاحتياطية.'],
  [/^Only an administrator can do this\.$/, 'يمكن للمسؤول فقط القيام بذلك.'],
  [/^The server disk is full — the backup could not be written\.$/, 'قرص الخادم ممتلئ — تعذّرت كتابة النسخة الاحتياطية.'],
  [/^The server refused the request \((\d+)\)\.$/, 'رفض الخادم الطلب ($1).'],
  [/^The GeoCorp server is not reachable — try again when the connection is back\.$/, 'خادم GeoCorp غير متاح — حاول مجددًا عند عودة الاتصال.'],
  [/^nothing to back up$/, 'لا توجد بيانات لنسخها احتياطيًا'],
  [/^The server disk is full$/, 'قرص الخادم ممتلئ'],
  [/^file too large$/, 'الملف كبير جدًا'],
  [/^session$/, 'انتهت جلستك — سجّل الدخول مرة أخرى.'],
  [/^admin$/, 'يمكن للمسؤول فقط القيام بذلك.'],
  [/^Browser storage is full — the restore stopped\. Your previous data is safe in “(.+)”\.$/, 'تخزين المتصفح ممتلئ — توقفت الاستعادة. بياناتك السابقة محفوظة في «$1».'],
  /* --- import / export --- */
  [/^Not a readable ZIP archive$/, 'الملف ليس أرشيف ZIP قابلًا للقراءة'],
  [/^Unsupported compression method (\d+) for (.+)$/, 'طريقة ضغط غير مدعومة ($1) للملف $2'],
  [/^The archive contains no CSV, XLSX, JSON, GeoJSON or KML file$/, 'لا يحتوي الأرشيف على ملف CSV أو XLSX أو JSON أو GeoJSON أو KML'],
  [/^(.+): unsupported format\. Use CSV, XLSX, JSON, GeoJSON, KML, KMZ or ZIP\.$/, '$1: تنسيق غير مدعوم. استخدم CSV أو XLSX أو JSON أو GeoJSON أو KML أو KMZ أو ZIP.'],
  [/^The workbook has no worksheet$/, 'لا يحتوي المصنف على ورقة عمل'],
  [/^The map could not be rendered to an image$/, 'تعذّر تحويل الخريطة إلى صورة'],
  /* --- passwords --- */
  [/^Use at least 8 characters\.$/, 'استخدم 8 أحرف على الأقل.'],
  [/^Use both upper- and lower-case letters\.$/, 'استخدم أحرفًا كبيرة وصغيرة معًا.'],
  [/^Use at least one digit\.$/, 'استخدم رقمًا واحدًا على الأقل.'],
  [/^Use at least one symbol\.$/, 'استخدم رمزًا واحدًا على الأقل.'],
  [/^The new password is too weak\.$/, 'كلمة المرور الجديدة ضعيفة جدًا.'],
  /* --- app notifications (store, pages) --- */
  [/^Coordinates copied to clipboard$/, 'تم نسخ الإحداثيات إلى الحافظة'],
  [/^(.+) download started$/, 'بدأ تنزيل $1'],
  [/^Cannot synchronize while offline$/, 'لا يمكن المزامنة دون اتصال'],
  [/^All changes synchronized$/, 'تمت مزامنة كل التغييرات'],
  [/^Synchronization failed — changes stay on this device$/, 'فشلت المزامنة — تبقى التغييرات على هذا الجهاز'],
  [/^Only administrators can switch accounts or roles$/, 'يمكن للمسؤولين فقط تبديل الحسابات أو الأدوار'],
  [/^Now signed in as (.+)$/, 'تم تسجيل الدخول الآن باسم $1'],
  [/^(\d+) records? moved to archive$/, 'نُقل $1 سجل إلى الأرشيف'],
  [/^Record duplicated$/, 'تم تكرار السجل'],
  [/^(.+) field added to (.+)$/, 'أُضيف حقل $1 إلى $2'],
  [/^Field removed from the draft$/, 'أُزيل الحقل من المسودة'],
  [/^Section added$/, 'أُضيف القسم'],
  [/^Form published as version (\d+)$/, 'نُشر النموذج بالإصدار $1'],
  [/^Your role does not include (.+)$/, 'دورك لا يتضمن الصلاحية $1'],
  [/^Back online — changes will synchronize$/, 'عاد الاتصال — ستتم مزامنة التغييرات'],
  [/^Offline — changes are saved locally$/, 'دون اتصال — تُحفظ التغييرات محليًا'],
  [/^Offline mode enabled$/, 'تم تفعيل وضع عدم الاتصال'],
  [/^Online mode restored$/, 'تمت استعادة وضع الاتصال'],
  [/^Administrator$/, 'المسؤول'],
  /* --- network --- */
  [/^Failed to fetch$/, 'تعذّر الاتصال بالخادم — تحقّق من الشبكة وحاول مجددًا'],
  [/^NetworkError when attempting to fetch resource\.?$/, 'تعذّر الاتصال بالخادم — تحقّق من الشبكة وحاول مجددًا'],
  [/^Load failed$/, 'تعذّر الاتصال بالخادم — تحقّق من الشبكة وحاول مجددًا'],
  [/^HTTP (\d+)$/, 'خطأ من الخادم (HTTP $1)'],
]

const RULES: Partial<Record<Lang, Rule[]>> = { ar: AR }

/** The message in `lang` when a translation is known; otherwise unchanged. */
/* Built-in names that appear inside messages (role names…). */
const AR_TERMS: Record<string, string> = {
  'Organization Administrator': 'مسؤول المؤسسة', Administrator: 'المسؤول', 'Form Manager': 'مدير النماذج', 'Company Editor': 'محرر الشركات',
  Viewer: 'مشاهد', 'Data Import/Export Manager': 'مدير استيراد/تصدير البيانات', 'Data Exchange': 'تبادل البيانات',
  'Map/Data Manager': 'مدير الخرائط والبيانات', 'Map Manager': 'مدير الخرائط', Auditor: 'مدقق', Manager: 'مدير',
}
function localizeTerm(part: string, lang: Lang): string {
  return lang === 'ar' ? AR_TERMS[part] ?? part : part
}

export function localizeMessage(message: string, lang: Lang): string {
  const rules = RULES[lang]
  if (!rules || !message) return message
  /* Messages are already localised when they contain the target script. */
  if (lang === 'ar' && /[\u0600-\u06FF]/.test(message)) return message
  for (const [re, template] of rules) {
    const m = re.exec(message)
    if (m) return template.replace(/\$(\d)/g, (_, i: string) => localizeTerm(m[Number(i)] ?? '', lang))
  }
  return message
}
