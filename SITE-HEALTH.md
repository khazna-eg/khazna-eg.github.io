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

## 2026-11-29 v211 + security
- v211: phone sidebar 74px -> 60px, vertically scrollable (overflow-y:auto), logout always reachable; html,body overflow-x:clip kills the RTL horizontal wobble (was scrollX=-10 from toast-root under classic scrollbars).
- RLS: hr_employees/hr_leave/hr_attendance/hr_docs SELECT policies were is_approved() (every approved user could read salaries, phones, leave, attendance). Narrowed to is_admin(). Writes unchanged (is_writer()). Verified empirically with a synthetic non-admin account + demo rows (deleted after).
- Brevo remnants removed; alert_settings empty and disabled; cron khazna-contract-alerts active=false.
- v213: manifest.json restored (404 since v147's rsync; build recipe now copies it into out/). Perf check on mobile viewport: cold load 1.7s, warm (SW) load ~120ms, sections 0.5s, chat 0.4s; 22-38 resources; slowest calls are Supabase REST (~0.6-1s each, eu-west latency), 13 calls on boot incl. duplicated permission_grants reads (minor, not user-visible breakage). All eager assets 200; videos lazy (preload=none).
