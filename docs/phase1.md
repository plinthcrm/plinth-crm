# المرحلة 1 — الأساس (v48)

## اللي اتغيّر
- الكود اتقسّم لملفات (`src/`) والـ build بيجمّعها بنفس سلوك الملف الواحد (اتأكدنا إن الناتج القديم مطابق حرفيًا قبل إضافة أي ميزة).
- **سجل الأحداث `events`** (كتابة مزدوجة): كل تغيير مرحلة/جودة/قيمة/مسؤول/ملاحظة/حقل بيتسجل كحدث عبر `putLead`. للإضافة فقط بقواعد الأمان.
- **الإعدادات من قاعدة البيانات**: `settings/list_<name>` بتتدمج فوق القيم المدمجة (مفيش مفتاح بيتمسح). لو المستند مش موجود: السلوك زي ما هو.
- رقم النسخة ظاهر أسفل الصفحة. على staging: شريط برتقالي في الأعلى، ومفيش إرسال لميتا ولا استيراد ليدز.
- `worker/`: طبقة الأدوات (قراءة فقط) — **مش منشورة**، محتاجة ربط بالـ Worker الحالي (راجع تحت).

## ترتيب التفعيل (اتنفّذ كله — الحالة: منشور على الإنتاج 3 ديسمبر 2026)
1. نشر قواعد Firestore الجديدة (`firestore.rules`) + الفهارس (`firestore.indexes.json`) على **staging** الأول.
2. إنشاء مشروع Firebase التجريبي وملء `src/config/staging.json`، وإنشاء فرع `staging` من هذا الفرع.
3. في Settings ← Pages: Source = **GitHub Actions**. (قبل كده الموقع بيتخدم من الفرع. لا تغيّره قبل الدمج في main.)
4. تجربة على `/staging/`: تسجيل دخول، تعديلات، ثم من الكونسول كـ Super Admin:
   - `__crmSeedSettings({dryRun:true})` ثم `{dryRun:false}`
   - `__crmMigrateEvents({dryRun:true})` ثم (بعد Backup) `{dryRun:false,confirmBackup:true}`
5. نشر القواعد على الإنتاج، دمج الفرع في main، تحويل Pages لـ Actions، نفس خطوات الكونسول على الإنتاج بعد Backup.
6. بعد أسبوع بدون مشاكل: حذف `index.html` من الجذر.

## الـ Worker
`worker/src/tools/registry.js` يصدّر `handleToolRequest(request, deps)`. في الـ Worker الحالي، أول حاجة في الـ router:
```js
import {handleToolRequest} from "./tools/registry.js";
const r = await handleToolRequest(request, {verifyToken, firestore, audit});
if (r) return r;
```
`verifyToken` هي نفس دالة التحقق المستخدمة في `/capi` (لازم ترجّع `{uid, role, name}` من مستند المستخدم)، و`firestore` فيها `getDoc / listCollection / query`.

## ملاحظة النشر
الـ workflow بينشر من `main` بس (بيئة github-pages مسموح فيها main). نسخة التجربة بتتبني من فرع `staging` جوه نفس التشغيل: ادفع على `staging` ثم Run workflow على `main`.

## تركيب الـ Worker (طبقة الأدوات)
`node worker/build.mjs` بيركّب `worker/dist/worker.js` (الـ Worker الحالي `worker/src/worker.base.js` + مسار `/tool/<name>` + وصلات Firestore). بيتلصق في محرر Cloudflare ويتعمل Deploy. للرجوع: Deployments ← Rollback للنسخة السابقة. الأدوات قراءة فقط، ومحتاجة توكن Firebase ومستند `users/{uid}` فيه role.
