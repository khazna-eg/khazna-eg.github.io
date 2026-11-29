# صحة الموقع — خزنة (Site Health)

## إيه اللي ممكن يوقّع الموقع؟

1. **Supabase (قاعدة البيانات) — الخطر الحقيقي الوحيد المجدول:**
   الخطة المجانية بتوّقف المشروع لو مفيش نشاط كافٍ لمدة ٧ أيام. لو اتوقّف، الموقع يفتح بس تسجيل الدخول والملفات مش هتشتغل لحد ما نرجّعه من لوحة Supabase (زرار Resume — البيانات محفوظة لمدة سنة).
   **الحل المفعّل:** GitHub Action بيعمل "ping" تلقائيًا كل ٣ أيام (.github/workflows/keep-alive.yml) — ده بيسجّل نشاط وبيمنع التوقّف. مجاني تمامًا.

2. **حدود الاستخدام المجاني (نادرًا توصل):** Supabase مجانًا: ٥٠٠ ميجا قاعدة بيانات + ١ جيجا تخزين ملفات + ٥ جيجا نقل/شهر. GitHub Pages: حدود ناعمة (١٠٠ جيجا نقل/شهر) — مستحيل نوصل ليها باستخدام شركة واحدة.

3. **أعطال عامة:** GitHub أو Supabase ممكن يقعوا ساعات نادرة (زي أي خدمة) — بيرجعوا لوحدهم.

4. **Groq (المساعد الذكي):** حدود مجانية في عدد الطلبات/اليوم — لو اتعدّت، المساعد بس اللي هيقف مؤقتًا، باقي الموقع شغال، وفيه fallback.

## لو الموقع وقع فعلًا:
- جرّبي تاني بعد دقائق (عطل مؤقت).
- لو لسه: افتحي supabase.com → المشروع → لو مكتوب Paused اضغطي Resume.

## 2026-11-29 — assets restored + deploy recipe change
- v147's deploy accidentally wiped assets/ (logo, icons, posters, tour videos) via rsync --delete from a build dir without them. Restored from bcdd92c in 951a28d.
- DEPLOY RECIPE CHANGE (permanent): both rsync commands must add `--exclude 'assets'` so builds never wipe assets/ again. Large media lives in assets/ only, never in /tmp/src-v133/out.
