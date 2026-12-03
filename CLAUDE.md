# Plinth CRM — قواعد الشغل على الريبو

- المصدر في `src/` (CSS + JS مقسّم بالترتيب في `src/manifest.json` + `src/index.template.html`). الـ build بيجمّعهم في `dist/index.html` بنفس سلوك الملف الواحد القديم (كله جوه IIFE واحدة، مفيش modules).
- ترتيب الملفات في `manifest.json` مهم: الثوابت والدوال المشتركة قبل اللي بيستخدمها وقت التحميل.
- `index.html` في الجذر هو آخر نسخة منشورة قديمًا (للتوافق مع Pages قبل التحويل لـ Actions). مبيتعدّلش يدويًا.
- كل تعديل: `npm test` ثم `node tools/build.mjs`. التجربة الأول على staging (`--env=staging`) قبل main.
- staging: مفيش إرسال لميتا ولا استيراد ليدز (`window.__ENV !== "production"`).
- الأحداث (`events`) للإضافة فقط. الحقول القديمة (`stageHistory`, `notes`) لسه هي المرجع لحد المرحلة 3.
- القوائم (مراحل، مصادر، …) بتتحمّل من `settings/list_*` وبتتدمج فوق الافتراضي: مفيش مفتاح بيتمسح.
- مفيش أسرار في الريبو (الريبو public). مفاتيح Meta والـ service account في الـ Worker بس.
