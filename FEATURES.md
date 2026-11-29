# خزنة Khazna — Master Feature Checklist
Every feature Karma asked for, across all her messages (base + 2:09-2:12 lists + 3:20/3:22/3:24/3:25/3:26/3:28/3:29 asks). Nothing dropped.
Rule: free tiers only. [x] = shipped on the live mirror.

- [x] Assistant/مساعد role: owner appoints/removes assistants; assistants approve join requests only; DB guards block assistants from touching owner/assistant accounts and demoting the last owner

## Base platform
- [x] Signup first, admin approval gate (she is sole auto-admin, karmagar314@gmail.com)
- [x] Companies as folders, 3 sections each (تأسيس/ضرايب/مراجعة)
- [x] Bright premium modern design, phone-first, light/fast
- [x] Secure data (Supabase, RLS, private storage bucket)
- [x] Free only
- [x] AR/EN full switch (RTL/LTR)
- [x] Installable app (PWA) — Android install button
- [x] iPhone home-screen install (Apple tags + in-app Arabic how-to)
- [x] Footer "تطوير عن طريق مهندسات مصريات ك"
- [x] Generic greeting (no name)
- [x] No demo/test content (demo mode + demo user removed)
- [x] Brand = single config variable (APP_CONFIG.BRAND)
- [x] Employees page (الموظفين): add, approve, per-employee activity (added/viewed/downloaded)
- [x] Gender choice (ذكر/أنثى) at signup + editable in account page, gendered Arabic wording
- [x] Visible logout icon in nav

## UI/UX asks (3:25/3:28)
- [x] Feature icons — one per feature (moved to الأقسام page w/ search, per Karma 3:47)
- [x] Icons grouped inside a section called "الأقسام"
- [x] Nicer overall look + font upgrade (Cairo)
- [x] Voice AI assistant (browser speech, free) — mic input + spoken answers

## AI assistant scope (3:26)
- [ ] Assistant does/answers everything in-app and runs the listed features (free-tier AI only — Groq free key planned, local fallback)

## Her 30 numbered features (list 1)
1. [x] AI auto-classification on upload (name + PDF text in-browser)
2. [x] Assistant file Q&A ("هات آخر إقرار ضريبي لشركة X")
3. [x] Data extraction (company, tax no., dates, invoice nos.)
4. [x] Deadline reminders (tax calendar + extracted dates)
5. [x] Duplicate detection (hash)
6. [ ] Document compare (two versions, diffs)
7. [x] Missing-doc detection per company/section
8. [x] Per-user permissions (limit to specific companies)
9. [ ] Voice search (Web Speech API) — part of voice assistant
10. [ ] Error/inconsistency detection (conflicting data, illogical dates)
11. [x] Auto-renaming (company + doc type + date)
12. [ ] Document summarization (needs Groq free key — Stage 3)
13. [x] Natural-language search
14. [ ] Auto document linking (invoices↔returns)
15. [x] Activity log (who uploaded/edited/downloaded + viewed)
16. [x] Company timeline
17. [ ] File-review assistant (flags what needs accountant review)
18. [x] Dashboard (companies, files, missing, upcoming)
19. [ ] OCR for photos/scans (Tesseract.js AR+EN, on-device, free)
20. [x] Year grouping in sections
21. [ ] Prediction of needed documents
22. [ ] Chat with company files with sources (needs Groq — Stage 3)
23. [x] Smart retrieval by description (fuzzy)
24. [ ] Cross-document data-mismatch alerts
25. [ ] Smart report generator
26. [ ] Smart archiving (old files, still searchable)
27. [x] Importance ranking
28. [x] Instant notifications (drop 17, v27: bell + badge + #/notifications, DB triggers on uploads + approval requests/decisions; in-app center; true iOS push limited by Apple — flagged)
29. [x] Multi-company assistant questions
30. [x] Completeness progress per section (health score)

## English-named features (lists 2-4)
- [ ] Document Verification (vs registered company data)
- [ ] Smart Document Expiry
- [x] Financial Insights
- [ ] Automatic Document Linking
- [x] Smart Upload Assistant (asks when unsure)
- [x] Document Version Control (same-name upload continues chain v1,v2..; history modal; v17)
- [ ] Smart Company Profile (auto from docs)
- [x] Compliance Checker (custom checklists)
- [ ] Automatic Report Generator
- [ ] Smart Priority System
- [x] Data Extraction → Excel tables
- [x] Cross-Company Search
- [ ] Missing Signature Detection (heuristic, flagged: indicator not proof)
- [ ] Email Attachment Sorting (needs her Gmail connected — flagged)
- [ ] Document Translation (needs Groq — Stage 3)
- [x] Change Detection between old/new docs (compare two versions, line diff +added/−removed, text+image OCR, v17)
- [x] Smart Task Creation from gaps (drop 18, v28: work center suggests tasks from missing docs, accept -> open task, done/delete)
- [ ] Workload Distribution
- [ ] Document Relationship Graph
- [ ] Smart Question Generator
- [x] Duplicate Content Detection
- [x] Smart Folder Suggestions
- [ ] AI Audit Trail (detailed)
- [x] Deadline Prediction
- [x] Document Quality Checker (drop 18, v28: flags tiny files + no-text PDFs needing OCR, heuristic)
- [ ] Excel Reconciliation
- [x] Document Approval flow (drop 15, v25: request on any file ✅, owner approves/rejects in admin, status badge on file)
- [ ] Knowledge Base per company (Stage 3 with Groq)
- [ ] Search inside file content
- [ ] Anomaly Detection (heuristic flagging, flagged: not proof)
- [x] Monthly Closing Assistant (drop 16, v26: #/closing per company per section this-month checklist)
- [x] Smart Document Checklist per company
- [x] Work Summary at day start
- [x] Document Access Analytics
- [ ] Interactive per-Company Assistant (Stage 3 with Groq)
- [ ] Company Digital Twin (Stage 3 with Groq)
- [ ] Workflow Automation (next step routing)
- [x] Missing Information Prediction (drop 18, v28: predicted needs = recurring due this month + docs expiring in 30d)
- [x] Smart Inbox (drop zone auto-sort)
- [ ] Fraud Detection (heuristic only — FLAGGED to her: indicators for review, never proof)
- [x] Smart Financial Calendar (drop 15, v25: RTL month grid, appointments + recurring docs, today highlight)
- [x] Company Comparison (drop 16, v26: #/compare side-by-side completeness, section counts, missing)
- [x] Transaction Matching (invoices↔receipts)
- [ ] Document Chat History per company
- [x] Smart File Recovery (trash)
- [ ] Categorization Learning from corrections
- [ ] Contract Analyzer (Stage 3 with Groq)
- [x] Invoice Reader (extraction)
- [ ] Supplier Database + Expense Categorization
- [x] Monthly Comparison
- [ ] Document Dependency Alerts
- [ ] Search Suggestions
- [ ] Meeting Assistant (decisions/tasks to company file)
- [ ] Department Dashboard
- [x] Classification Confidence (asks at low confidence)
- [x] Bulk Upload (multi-file)
- [x] Timeline Reconstruction (rebuild history from old unsorted files; show confirmed events vs probable events separately)
- [x] Invite links: دعوة فريقك page with copy link, native share, WhatsApp/Telegram/Facebook buttons (real logos, phone-width verified); signups via link land in pending approval (v20)
- [x] Team chat: text chat (tested, drop 13) + voice messages (MediaRecorder; mic untestable in cloud browser) + voice calls (drop 14, v24: WebRTC mesh, free STUN, table signaling; two-party offer/answer handshake verified; honest flakiness note shown) (WebRTC with free STUN; note: calls can be flaky on restrictive networks without a TURN server - be honest about this)
- [ ] AI Proactive Problem Solver (#34: watches files, detects potential problems, suggests fixes; employee approves before any action)
- [ ] Universal Company Memory (#35: everything recorded about a company - document, report, note, task - retrievable from one place with source + date)
- Guiding principle (Karma 3:57): AI is not just a Q&A tool - it understands company context, knows what's needed, gathers files, detects gaps, prepares the work for the employee
- [ ] Tax Data Comparison
- [ ] Custom Dashboards
- [ ] QR Document Access (signed links)
- [ ] Document Q&A with page reference (Stage 3 with Groq)
- [ ] Workload Alerts
- [ ] Company Activity Map
- [x] Recurring Documents reminders (drop 15, v25: monthly recurring docs on calendar + list with delete)
- [x] Data Consistency Checker (drop 18, v28: conflicting tax numbers per company + far-future dates, heuristic)
- [ ] Client Portal per company
- [ ] Workflow Prediction
- [x] Multi-language OCR (AR+EN, on-device Tesseract.js, v11)
- [x] File Health Score (completeness)
- [ ] Document Redaction (before sharing)
- [x] Deadline Conflict Detector (drop 16, v26: dates-page banner when a day has 3+ commitments)
- [x] Document Templates
- [x] Audit Sampling
- [ ] Company Alerts
- [ ] Knowledge Transfer (new employee onboarding)
- [ ] Document Lifecycle tracking
- [ ] Cross-Reference Verification
- [ ] AI Document Question Answering (specific question about a long document, answer + page)

## Standing flags (told to Karma via main)
- iPhone background push: Apple limits it; in-app notification center instead.
- Fraud/anomaly/signature detection: heuristic indicators for human review, never proof.
- "Real AI reading" (summarize, chat-with-file, contract analysis, translation, digital twin): free Groq key — need her to confirm a Groq account email (same pattern as لمى on Lingua).
- Email attachment sorting needs her Gmail connected to Instinct.
- OCR runs on-device, first run downloads language data.
- [~] Explainer video: 8-slide tour built (56s, 70KB, assets/tour.mp4 + poster kept in repo) but HIDDEN from home per Karma 3:55 — redo after all features ship, with soft young female Egyptian-colloquial narration (main generates clips); update slides to cover new features first

## v44/v45 — WhatsApp full chat (done, live, awaiting Karma look approval)
- [x] WhatsApp chat home list (avatars, previews, time, unread badges, pin/mute long-press)
- [x] Full-screen room: top bar (back/avatar/name/presence), date separators, reply quotes + jump, long-press menu (reply/react/star/copy/forward/edit/delete-for-everyone), attach menu, mic/send toggle, typing indicator, search in chat, clickable links
- [x] Profile popup from any name/photo + "مراسلة خاصة" button
- [x] Profile photo from chat home header (and account page)
- [x] DB: reply_to, deleted, edited_at, forwarded, chat_reads, chat_stars, profiles.last_seen, ping_seen, list_members+role
- Note: UI login rejects .site emails (v37 validation) — real users unaffected; test via driver signIn.

## v46 — Premium visual redo (preview staged, AWAITING Karma approval)
- [x] premium.css staged at https://khazna-eg.github.io/preview/ — promote to root on her yes (add <link> to root index.html + deploy v46)

## Queued
- [x] v123: QA fix — uploadFile now records uploaded_by (was NULL, broke per-employee attribution); verified e2e
- [x] Deep QA (11/28 phone 390px): smart-inbox upload flow, chat send/receive, employee permission blocks (no admin nav, #/admin redirects), admin view + approvals render, light+dark themes, Arabic filename end-to-end — all pass; fixtures cleaned, DB verified Karma-only
- [x] v120: offline-read compromise — driver snapshot cache (khazna-snap-<uid>) + orange offline banner (shows when !onLine or snapshot fallback); offlineSim test hook
- [x] ETA e-invoice → Form 10 section VERIFIED e2e (v119+, tested 11/28 ~9:56: Arabic header auto-map, 2 accepted/1 dup/1 rejected, Form 10 CSV + review sheet downloads work, self-submit disclaimer shown). Remaining later piece: (upload Excel/CSV export → clean/map/dedupe → Form 10 sales+purchases CSV/Excel + review sheet: totals by rate, dropped rows, duplicates, pending/rejected). Later: ETA API pull per company (Client ID/Secret via VAULT LINK ONLY, never chat). She submits on the portal herself — never auto-submit. Free only. Screenshot to Karma when first piece works.
- [x] v121: Explainer video LIVE — 16-slide portrait tour (5m47s, assets/tour.mp4 8.1MB + poster), soft young Egyptian female narration (Achernar, clips by main), covers every feature + backup, keep-alive/downtime, hardening, 2-step login, app-lock, ETA self-submit disclaimer, iPhone mic caveat, call-flakiness honesty. Lazy-loaded modal player (no autoplay): side-rail 🎬 nav item + small home card. assets/video-script.json = source script, assets/build_slides.py = frame builder, segs/ intermediates not committed
- [x] Sticker batch DONE — pack at 52 webp in private Supabase bucket stickers/pack/ (next free number 55 if she sends more; same uploader pattern: throwaway approved session uploads, psql registers owner-null rows, delete throwaway, verify counts)
- [x] v48: iOS-WhatsApp chat restyle — back chevron on chat list, light frosted headers, big title, iOS accents, beige wallpaper, tailless bubbles, pill composer (Karma 6:03)
- [x] v49: ETA tool CSV UTF-8 fix (Arabic headers without BOM)
- [x] v50: iPhone system font stack site-wide + Apple Color Emoji priority; all emoji are real text emoji, no images/bundled fonts (Karma 6:06)
- [x] v51: iOS back chevron in the topbar of every screen (Karma 6:07)

## 6:10 mega list (14 items) + 6:11 (2 items) — queue mapping sent to main 6:10
- [x] 15 Smart Daily Briefing: home summary upgraded — late items (past appointments + 3-day-old open tasks, red) + admin "for review" chip linking to approvals (v52)
- [x] 17 Smart Bulk Approval: #/approvals admin screen — all pending file approvals in one screen, per-row approve/reject, approve-all (v52)
- [ ] 16 Auto Document Checklist by transaction type (Groq) — batch 2
- [ ] 32 Smart Confidentiality Detection (Groq) — batch 2
- [ ] 35 Smart External Sharing warning (Groq) — batch 2
- [ ] 30 Smart Company Health Prediction — batch 2 (extends health scores)
- [ ] 20 AI File Translator (Groq, side-by-side) — batch 3; was queued as "Document Translation"
- [ ] 18 AI Work Handover report — batch 3
- [ ] 31 AI Unusual Access Detection — batch 3
- [ ] 36 AI Security Audit report — batch 3 (was "AI Audit Trail")
- [ ] 19 Smart Emergency Access (expiring grants, DB) — batch 3
- [ ] 33 AI Access Explanation + admin request — batch 3
- [ ] 34 Digital Watermark on downloads — batch 3
- [ ] A (6:11) Missing-information detector with sources — partial overlap with shipped missing-doc detection + Missing Information Prediction; new = cross-doc lookup + per-fact source — batch 2/3 (Groq)
- [ ] B (6:11) AI Company Radar priority monitoring screen — batch 2 (client-side assembly of deadlines/late/conflicts/needs-action)

## v53/v54/v55 — Radar + premium saga
- [x] B (6:11) AI Company Radar: #/radar admin screen, priority-ordered (urgent/important/soon): late appointments+tasks, today's appointments, pending approvals, upcoming week, missing docs per company (v53)
- [x] v54 premium promoted to root per 6:14 — REVERTED v55 same hour: Karma saw /preview/ and said وحش (6:16). Root is back to standard look.
- [~] premium.css v2 full redesign (emerald/gold, glass topbar, layered shadows, gradient icon tiles, entrance motion, reduced-motion respect) staged at /preview/ ONLY — screenshots sent 6:18, AWAITING her verdict. Do not promote without explicit yes.
- Throwaway wedemo7 wiped; auth.users = Karma only.

## v56 — structural layout v3 (preview only, AWAITING Karma verdict 6:19)
- [~] New structure staged at /preview/ (css/layout.css + PREVIEW-gated shell): fixed side nav (RTL right sidebar), bottom tab bar on ≤860px, global top search bar → sections search, company cover-tile cards (gradient covers + initial), home recomposed, file list/grid toggle on section pages (localStorage khazna_fv). Standard colors (she said layout, not colors). premium.css NOT included. Screenshots sent 6:21. Do not promote without explicit yes; promotion = flip PREVIEW gate or ship layout.css+gated markup to root.
- Demo data pattern note: multi-statement psql -c is ONE transaction — a later error rolls back earlier deletes. Verify counts after cleanup.
- [x] 16 Auto Document Checklist by transaction type: #/txcheck — 8 Egyptian transaction types, Groq-generated required-docs list with static fallback, checkboxes, guidance disclaimer (v57, verified live with real Groq answer)
- [x] 32 Smart Confidentiality Detection: engines.sensitivityOf (keyword heuristic over name+meta) — 🔒 حساس badge on high-sensitivity file rows (v57)
- [x] 35 Smart External Sharing warning: download of a high-sensitivity file first shows a modal naming the detected sensitive data (بيانات بنكية، رواتب...) with proceed/cancel (v57, verified with real uploaded file; cancel path tested)

## v58 — batch 2 second half (2026-11-28)
- (30) Health prediction: radar "توقع مبكر" rows — tax docs missing near month-end → return at risk (P1); company with zero files (P2). renderRadar in app.js.
- (A) Missing-information detector: 🔎 button on company page → Groq analysis of the company's file names/meta → panel naming each missing fact + probable source document; local fallback from companyCompleteness expected docs. Verified live with Groq answer.

## v60 — layout v3 promoted (2026-11-28)
- Layout v3 (sidebar + top search + cover tiles + file grid toggle) is now site-wide after Karma's yes ("حلو"). Phone keeps the sidebar as a compact icon-only rail (60px) instead of a bottom tab bar, per her follow-up. Revert path: restore pathname check in app.js PREVIEW + remove css/layout.css link from index.html.
- v59 also live: (20) AI file translator (side-by-side, Groq over extracted text_head), (34) watermark overlay on image/PDF previews (brand + user email + date), (31) unusual access detection rows on the radar (night activity + burst detection).

## v61-62 — national ID at signup (2026-11-28)
- Signup now requires phone + national ID photo (mandatory). Photo uploads to private bucket id-cards (never public), row in signup_data (name/phone/email/ID path).
- RLS: users write only their own row/folder; reads only for owner (admin) or assistants with the view_ids permission (can_view_ids()). Signed 60s URLs for viewing; every view logged in id_view_logs (shown to owner on the same page).
- New page 🪪 بيانات التسجيل والبطاقات (#/signdata): signup info + view-ID button (watermarked preview). Owner grants/revokes 🪪 access per assistant from the employees page.
- Storage upsert needed INSERT+UPDATE+SELECT own-folder policies (learned); admin delete policy for id-cards added for owner cleanup.

## v63–v68 (2026-11-28 session)
- v63/v65 (18) AI handover report 📦 on company page: Groq-generated letter + copy button; v65 fixes per-section percentages computed from have/total (local fallback when Groq rate-limited).
- v63 (33) Access explanation 🔑 modal on company page for regular users + "اطلب صلاحية" button (notifyAdmins → notifications insert, activity-log fallback).
- v64 Signup reassurance note (signupSafe) at top of signup form: who sees the ID, why, logged views, unapproved users cannot enter, deletion on request. Server-side trigger trg_require_id blocks approval of self-registered users with no ID photo (owner-added employees exempt via raw_user_meta_data added_by='owner'; raises ID_PHOTO_REQUIRED).
- v66 AI settings (Groq key) box folded under <details> "⚙️ متقدم" on admin page (advSettings key). Admin-only, as before.
- v67 Gender-aware Arabic: t() serves _m masculine variants for male AND unknown-gender users; setGender stores 'female'/'male'/''; 13 _m variants added. New #/access page (صلاحيتك) for every role + 🔑 nav item; regular users can request access from it.
- v68 Assistant voice: speak() now picks the best available female Arabic voice (Salma/Laila/Mariam/Zariyah/Hala/Amira/Noura, then Google Arabic, then any ar voice) with pitch 1.05; refreshes on voiceschanged. Mic input already existed (SpeechRecognition ar-EG; unsupported on iOS Safari).
- v69 Full masculine-variant pass: 34 new _m keys covering every feminine second-person string in the dict (install steps, errors, upload, etax, templates, checklist, search, approvals). Verified live: male/unknown get masculine, female unchanged.
- v70 Signup bottom security note shortened per Karma to "🔒 بياناتك محمية" (template already adds the lock; fixed double emoji on both notes).
- v72 Protected ID view: ID photo now renders on a canvas fetched as blob (no raw URL exposed), with repeated diagonal watermark (viewer name + timestamp + "للتحقق في خزنة فقط") and a QR stamp encoding KHAZNA-ID-VIEW|viewer|time|purpose (vendored qrcode-generator, MIT). No download button; right-click/drag blocked on canvas. Signup page gained applicant-facing 🔏 barcode-protection note (honest: deters and traces, cannot stop a determined screenshot). Verified at 390px with a demo admin + demo ID, all demo data deleted after (users=1, everything else 0).
- v73/v74 (19) Smart Emergency Access: permission_grants table (RLS: admin manage, grantee reads own), can_view_ids() extended to honor active unexpired grants. Owner grants an assistant temporary 🪪 view_ids for 24h/3d/week from the employees page (⏳ منحة مؤقتة), auto-expires, revocable, listed under "المنح المؤقتة النشطة", activity-logged. Assistant nav/route guard honor tempPerms (fetched at login). (36) AI Security Audit report 📋 on the admin page: local (no Groq) report of users/pending, owner, assistants+permissions, active temp grants with expiry, ID view log; copy button. Names resolved via signup_data (profiles has no email column).

## v75 — فحص المعاملات على الموبايل (إصلاح)
- قائمة الفحص بتتحدث فور الاختيار (change + input، مناسب لـ iOS Safari)
- شرح عربي بسيط فوق، حالة تحميل، رسالة خطأ مع قائمة احتياطية لو Groq فشل (timeout 12 ثانية)
- خانات قابلة للضغط 48px مع شريط تقدم "X من Y ✓" وحفظ لكل نوع

## v76/v77 — ملاحظة الحماية في التسجيل
- نص دافي وواثق من غير وعود مطلقة، ويوضح إن الملفات بتخص شركات مهمة وأي مشكلة نقدر نرجع للمسجلين ونراجع

## v78/v79 — حذف عضو من الفريق (للمالك)
- زرار 🗑 لكل عضو غير المالك، نافذة تحذير واضحة، الحذف بيشيل وصوله لكل حاجة (admin_delete_user)
- بينقل شركاته/ملفاته/ملاحظاته للمالك، ويسجل العملية في سجل المراجعة، وميقدرش يحذف نفسه أو أدمن

## v80-v83 — المواعيد الحكومية 🏛️
- قسم جديد في صفحة المواعيد: مواعيد حكومية لكل شركة (جدول gov_deadlines + RLS)
- زرار "اقترح المواعيد القياسية": الإقرار الضريبي السنوي (30 أبريل سنويًا)، ض.ق.م الشهري (يوم 15)، التأمينات الشهري (يوم 15)، ضريبة المرتبات الشهري (يوم 15) — بيتخطى الموجود
- زرار "موعد حكومي" لإضافة موعد مخصص (شركة + عنوان + تاريخ)
- التكرار الشهري/السنوي بيتحسب تلقائيًا لأقرب استحقاق، ترتيب بالأقرب، شارة "فاضل X يوم"، تنبيه أحمر لما يبقى أسبوع أو أقل
- ملاحظة: المواعيد استرشادية وتتأكد مع الجهة المختصة
- تنسيق الصفوف بيلف على شاشتين على الموبايل (v82/v83)
- اختبار بحساب ديمو اتحذف كامل بعده (users=1، الباقي 0)

## v84 — ملخص فواتير الشهر 📊
- قسم جديد في صفحة قفلة الشهر: اختيار الشركة بيظهر فواتير الشهر المرفوعة (بالكلمات المفتاحية فاتورة/مبيعات/مشتريات/invoice)
- Groq بيصنف كل ملف (مبيعات/مشتريات/أخرى) ويستخرج المبلغ من الاسم، مع timeout 12 ثانية وتصنيف احتياطي بالكلمات المفتاحية
- بطاقتا إجمالي المبيعات والمشتريات، وكل فاتورة ليها اختيار النوع وخانة مبلغ (بتتحفظ في بيانات الملف)
- أسماء الملفات بتفتح الملف المصدر (لينك موقع مؤقت)
- ملاحظة: الإجماليات من المبالغ المدخلة أو المكتوبة في أسماء الملفات وتتراجع قبل الاعتماد عليها
- اختبار بحساب ديمو و4 فواتير، اتحذفوا كاملًا بعده (users=1، الباقي 0)

## v85/v86 — لينك مشاركة مع محاسب 🔗
- زرار 🔗 في صفحة الشركة (للمالك/الأدمن) بيعمل لينك قراءة فقط لمجلد شركة واحدة
- مدة يختارها (يوم/3 أيام/أسبوع/30 يوم)، بينتهي تلقائي، وقابل للإلغاء في أي وقت
- اللينك بيفتح صفحة عامة #/share/TOKEN من غير تسجيل دخول: قائمة الملفات + زر فتح (تحميل عبر لينك موقع مؤقت)
- الملفات شديدة الحساسية (بطاقات، رواتب، بيانات بنكية، توكيلات، جوازات) مستبعدة من المشاركة كليًا
- كل فتح للينك بيتسجل في سجل المراجعة (share_view/share_create/share_revoke)
- صلاحية تخزين بتسمح بالتحميل بس لمجلد شركة ليها لينك نشط
- اختبار بحساب ديمو: الإنشاء والفتح والإلغاء اشتغلوا، واتحذف كل شيء بعده (users=1، الباقي 0)

## v87/v88 — سجل النشاط 🕵️
- قسم سجل النشاط في صفحة الإدارة: مين فتح أو عدّل أو نزّل أو شاف ملف/شركة وإمتى (آخر ٦٠ حركة)
- قراءة السجل بقت للأدمن بس + كل مستخدم يشوف حركاته هو (كانت متاحة لأي مستخدم معتمد)
- إصلاح التفاف النصوص الطويلة في السجل على الموبايل (v88)
- تسجيل فتح/تحميل الملفات كان موجود من قبل — الجديد هو شاشة العرض وتضييق الصلاحية
- اختبار بحساب ديمو اتحذف كامل بعده (users=1، الباقي 0)

## v89 — المساعدة الصوتية 🎙️ (منفصلة)
- صفحة مستقلة للمساعدة الصوتية: زرار ميكروفون كبير، بتسمع السؤال وبترد بصوت بنت (أحسن صوت عربي على الجهاز)
- ليها أيقونة 🎙️ في القايمة الجانبية وفي كروت الرئيسية — منفصلة عن مساعد النصوص
- الإجابة من Groq بالعامية المصرية (timeout 12 ثانية + رد احتياطي من بحث الملفات)، وفيها كتابة كنص بديل
- لو المتصفح مش بيدعم الميكروفون بيظهر تنبيه صريح وخانة الكتابة تفضل شغالة
- اختبار بحساب ديمو اتحذف كامل بعده (users=1، الباقي 0)

## متطلبات فيديو الشرح — إضافات
- الفيديو يغطي كل المعلومات والميزات (شرح بسيط لكن بتفاصيل)، بما فيها الأحدث: قائمة الحماية، المساعدة الصوتية وملحوظة الميكروفون، رابط المشاركة، المواعيد الحكومية، الملخص الشهري، الوضع الليلي.
- مكان الفيديو (نهائي، يلغي فكرة المشغل الصغير): لا يوجد فيديو على الصفحة نفسها. أيقونة فيديو صغيرة في الشريط الجانبي؛ الضغط عليها يفتح الفيديو في نافذة منبثقة (modal). لا شيء أعلى الصفحة الرئيسية.
- الفيديو لازم يذكر ملحوظة الميكروفون: على الآيفون المتصفح مش بيسمح بالاستماع، فالكتابة هي المتاحة والرد بيتقال بصوت؛ على أندرويد (كروم) الكلام المباشر شغال.

## v90 — الوضع الليلي والنهاري 🌙☀️
- تبديل ليلي/نهاري من زرار في الشريط العلوي، بيتفضل محفوظ لكل مستخدم
- الافتراضي بيتبع إعداد الموبايل نفسه (لو المستخدم مختارش)
- كل الصفحات والمودالات والتقويم بالألوان الداكنة المعدلة

## v91 — ملحوظة الميكروفون في المساعدة الصوتية
- ملحوظة ظاهرة دايمًا فوق صفحة المساعدة الصوتية: على الآيفون الكتابة + رد صوتي، على أندرويد كلام مباشر

## v92/v93 — تصليحات الوضع الليلي
- بطاقة "ملخص يومك" بقت مقروءة في الوضع الليلي (خلفية داكنة بدل الفاتحة)
- أيقونة زرار الليلي/النهاري بتتحدث فور الضغط

## البند الأخير في القائمة — مراجعة شاملة نهائية (بعد كل حاجة والفيديو)
- اختبار كل ميزة من الأول للآخر على عرض موبايل: الوضعين (ليلي/نهاري)، الصيغتين (مذكر/مؤنث)، ونظرتين (مالكة/موظفة)
- تصليح أي مشكلة تظهر، وتقرير بما اتفحص وما اتصلح
- تنظيف كل الحسابات المؤقتة بعد الانتهاء

## قادم — إعادة تصميم الشات بشكل تيليجرام (بعد صفحة الصوت بالمذكر/المؤنث)
- نفس شكل تيليجرام: التخطيط، شكل وألوان الفقاعات، إحساس الخط، الهيدر، شريط الإدخال والأيقونات (إرسال/إرفاق)
- الاستيكرز تفضل كما هي بالضبط — يلغي طلب شكل واتساب السابق
- ستايل مشابه بأيقونات وخطوط مجانية (بدون أي أصول أو لوجوه منسوخة من تيليجرام)
- تجهيز على /preview أولًا + سكرين شوت موبايل (قائمة المحادثات، محادثة مفتوحة، رد/لونج-برس لو موجود، ليلي ونهاري) لاعتمادها قبل النقل للموقع الأساسي

## v94-96 — العرض فقط + علامة مائية أقوى على الملفات 🔏
- زرار 🔏 للمالكة على أي ملف يفعّل "للعرض فقط": الموظف يشوف المعاينة بس من غير زرار تحميل، مع شارة "👁 للعرض فقط"
- المعاينة (صور/PDF) عليها علامة مائية باسم/إيميل المشاهد + التاريخ والساعة، وكل معاينة وتحميل بيتسجلوا في سجل النشاط
- الملفات غير القابلة للمعاينة الداخلية في وضع العرض فقط بتتمنع للموظف برسالة واضحة
- تصليح: صف أزرار الملف كان بيخرج بره عرض الموبايل — بقى بيلف على سطرين

## v95 — صيغة المذكر في صفحة المساعدة الصوتية
- كل نصوص الصفحة (العنوان الفرعي، زرار الميكروفون، الملحوظة، الترحيب، placeholder) بتتبدل مذكر/مؤنث حسب نوع المستخدم تلقائيًا زي باقي الموقع

## v99/v100 — تعميم صيغة المذكر/المؤنث + إصلاح علّة النوع
- إصلاح علّة: حساب بدون نوع محدد كان يرث صيغة آخر جلسة على نفس المتصفح (مؤنث لمستخدم ذكر) — الآن يعاد ضبط الصيغة عند كل تسجيل دخول/خروج، والافتراضي مذكر
- مسح شامل: كل نصوص الموقع (صفحات، أزرار، توست، مودال، placeholder، أخطاء، حالات فارغة) لها صيغة مذكر — أضيفت 9 مفاتيح ناقصة وصُححت صيغتان مؤنثتان داخل نصوص "مذكر"
- المساعدة الصوتية تُخبر الذكاء الاصطناعي بنوع المستخدم فيرد بالمذكر أو المؤنث
- فيديو الشرح: حيث يخاطب المستخدم يستخدم الصيغة المناسبة (مسجل في متطلبات الفيديو)

## v101-v104 — مصفوفة الصلاحيات لكل موظف 🔐
- زرار "🔐 صلاحيات" على كل موظف في صفحة الموظفين يفتح مصفوفة: عرض البطاقات 🪪، إنشاء روابط مشاركة للمحاسب 🔗، منع تحميل الملفات 🚫⬇
- 🔗 بتفتح زرار رابط المشاركة لغير المالكة (مع تعديل سياسة قاعدة البيانات) — 🚫⬇ بتخفي زرار التحميل وتمنع الفتح الخارجي للأنواع غير القابلة للمعاينة
- إصلاح: صلاحيات الملف الشخصي لم تكن تُقرأ في الجلسة (كانت المصفوفة بلا تأثير) + تباين مربعات الاختيار في الوضع الليلي

## v102 — شات بشكل تيليجرام (معتمد من كرما 8:10 "اه حلو") ✓ LIVE
- هيدر أزرق بشكل تيليجرام، فقاعات خضراء/بيضاء، إدخال كبسولة، زرار إرسال/ميكروفون دائري أزرق، وضع ليلي بألوان تيليجرام — الاستيكرز كما هي

## v105 — تسجيل دخول بخطوتين (TOTP) 🔐
- تفعيل/إيقاف التحقق بخطوتين من صفحة حسابي: QR + كود سري لتطبيق التوثيق، وكود 6 أرقام عند كل دخول
- بوابة كود بعد تسجيل الدخول لو الخطوتين مفعّلة — Supabase MFA حقيقي (مجاني)
- اختُبر طرف-لطرف: تفعيل، دخول بالكود، إيقاف

## v106 — نسخة احتياطية كاملة للمالكة 💾
- زرار في صفحة حسابي يحمّل ZIP كامل: كل جداول البيانات (27 جدول JSON) + كل ملفات التخزين + ملف manifest
- النسخة بتتعمل على الجهاز نفسه (مفيش سيرفر خارجي) مع ملحوظة تحذير زي ما كرما طلبت

## SITE-HEALTH.md + Keep-alive 🩺
- ملف SITE-HEALTH.md متاح للعموم على /SITE-HEALTH.md فيه حالة الموقع والبنية والتشغيل
- GitHub Action (كل 3 أيام 05:30 UTC) بيعمل ping لـ Supabase REST عشان المشروع المجاني مييتوقفش بعد 7 أيام خمول — شغال وأخضر

## v107 — جولة تحصين أمنية 🛡️
- Content-Security-Policy (meta) بدون أي انتهاكات + SRI على سكربتات CDN الخمسة
- كلمة السر: 8+ حروف وأرقام إجباري + قفل دقيقتين بعد 5 محاولات دخول غلط
- تصليح 3 ثغرات XSS في الشات + مراجعة RLS والـ buckets (نظيفة)

## v108 — نسخة احتياطية للموظفين حسب الصلاحيات 💾
- كل موظف يقدر يحمّل نسخة من البيانات والملفات اللي عنده صلاحية يشوفها بس (RLS-scoped)
- صياغة مناسبة للموظف + توست بعدد العناصر الجزئية

## v109-v113 — نسيتي كلمة السر (إعادة تعيين حقيقية) 🔑
- شاشة "نسيتي كلمة السر": إيميل → لينك على الإيميل → شاشة كلمة سر جديدة (وتدعم كود 6 أرقام لو الإيميلات اتخصصت بكود لاحقًا)
- تصليح علتين: Site URL في Supabase كان localhost (لينكات الإيميل كانت بايظة لأي مستخدم حقيقي) + سباق التهيئة اللي كان بيمنع ظهور شاشة التعيين (التقاط الـ hash مبكرًا + دالة renderRecoverySet)
- ملحوظة قرار: الإيميل الافتراضي المجاني لينك فقط وبحد إرسال ضيق؛ إيميلات بالكود تحتاج SMTP مجاني مخصص (Brevo 300/يوم) — بانتظار قرار كرما

## فيديو الشرح (آخر بند) — إضافات مطلوبة 🎬
- يغطي أيضًا: النسخ الاحتياطي، عدم التوقف/keep-alive، التحصين الأمني، تسجيل الدخول بخطوتين، قفل التطبيق بالبصمة
- الصوت: أنثوي شاب مصري ناعم وهادئ جدًا

## v116 — كود QR لكل مستند 🔳
- زرار 🔳 على كل ملف يفتح كود QR — المسح يطلب تسجيل دخول ويتحقق من الصلاحية قبل فتح الملف (رابط عميق #/doc/<id> بيفتح المعاينة مباشرة)

## v117/v118 — تصليح أسماء الملفات العربية + الأرشيف + تصدير PDF 🗄️
- تصليح علة حقيقية: أسماء الملفات العربية كانت بتفشل في التخزين — المفتاح بقى ASCII آمن والاسم العربي الأصلي بيفضل للعرض
- أرشيف للمستندات القديمة: زرار 🗄 ينقل الملف لمنطقة "الأرشيف" أسفل كل قسم، مع إخراج 📤 ومعاينة
- زرار 🖨 بجانب تصدير CSV في صفحة الشركة: تقرير قابل للطباعة يتحفظ PDF من الموبايل

## v119 — العمل بدون إنترنت (قراءة) 📴
- التطبيق نفسه بيفتح بدون نت (Service Worker بيخزن واجهة التطبيق)
- آخر نسخة من قائمة الشركات والملفات بتتحفظ على الجهاز وتتعرض وقت انقطاع النت مع بانر واضح: التحميل والتعديل بيستنوا رجوع النت

## v124 — in-depth explainer videos, gendered (Nov 28)
- Both tour videos rebuilt on the REVISED employee-addressed scripts (no owner/admin-only lines): slides 3, 11, 13, 15, 16 rewritten in both genders.
- Credit line "إعداد مهندسة كارما زين" spoken at the end and shown on the last slide, both versions.
- assets/tour.mp4 = female narration (5m50s), assets/tour-male.mp4 = male narration (5m18s). 1080x1920, 15fps static slides.
- Tour player picks video + poster by user gender (female → tour.mp4, default male → tour-male.mp4); still lazy modal, no autoplay, side-rail 🎬 icon only.

## v127 — co-owner + illustrated install page (Nov 28)
- [x] Co-owner feature: owner promotes any approved member to full admin from الموظفين page or الموافقات users list ("👑 تعيين مالك موقع" → confirm modal spelling out full permissions); co-owner demotable via "👑 إلغاء الملكية"; owner badge genders by the member (المالكة/المالك); ALL owners listed as owner cards (fixed: second admin used to vanish from the team page)
- [x] Owner protection: profiles.protected column, Karma's row protected=true; guard_protected_owner trigger blocks role/status/protection change or deletion of protected rows even via direct SQL; protected rows lose remove/demote buttons everywhere
- [x] Fixed latent crash: الموافقات page threw ReferenceError whenever a join request was pending (undefined isOwner/nmOf in admin view)
- [x] Illustrated public install page (#/install, works logged out): drawn iPhone step cards (Safari → Share → Add to Home Screen → confirm), Android section (Chrome steps + native install button), "افتح خزنة" button, copy-link box to share the page; honest wording — explains steps, never promises auto-install

## v128 — icons walkthrough video (Nov 28)
- [x] Second explainer video LIVE: 16-slide icons walkthrough (كل أيقونة فيها إيه وبتعمل إيه), both genders — assets/tour-icons.mp4 (5m04s) + tour-icons-male.mp4 (4m33s) + posters; employee-addressed, credit "إعداد مهندسة كارما زين" on last slide; all 32 narration clips transcript-verified
- [x] شرح المنصة modal holds BOTH videos (🎬 الفيديو التعريفي الكامل / 🧭 جولة الأيقونات), gender-matched, lazy-loaded
- [x] build_slides.py: long slide titles auto-shrink to fit the frame (credit-line overflow fixed)
- [x] Source scripts: assets/video-script-icons.json + video-script-icons-male.json

## v129 — performance (28 Nov 2026)
- Service worker: versioned app files (?v=N) now cache-first — repeat visits load instantly from cache, no network wait; only page navigations stay network-first so deploys still show up immediately.
- All JS minified (terser) and CSS minified (clean-css): 560KB → 422KB raw (~25%), gzip transfer drops accordingly; parse cost on low-end phones lower.
- Tour video posters converted PNG → JPG (133-271KB → 86-92KB each); references updated.
- Verified: videos/audio already lazy (preload=none), no eager asset or bulk data loads at boot.

## v130 — stability/self-heal (28 Nov 2026)
- Branded loading splash from first paint (no white screen while loading).
- Boot watchdog: recovery overlay with "ظبط وحدّث الصفحة" (clears SW + caches, reloads) if boot not done in 30s, or 4s after a script/link load error; overlay self-removes when boot completes.
- View errors show the same reset button instead of a dead screen.
- Tour video URLs bumped to ?v=130 (required when replacing videos under cache-first SW).

## v131 — real slimming + smooth big uploads (28 Nov 2026)
- First visit: removed SW install precache (was downloading every app file TWICE on first visit: page + background precache). First load is now 28 requests / ~272KB once; repeat visits stay instant via cache-first.
- supabase-js self-hosted (js/vendor/supabase.min.js, same integrity hash) — one less cross-origin connection; fonts trimmed 8 weights → 5.
- Uploads: files >8MB skip SHA-256/PDF extraction/OCR (was whole-file memory read + wasm OCR on the main flow — the actual phone freeze); OCR only images <5MB. Real upload progress via XHR (fetch can't report upload progress): tested 40MB — 196 progress events, page fully responsive throughout.
- File lists paginate: 30 rows per year group + "عرض المزيد (N)" button (tested 30 → 35, button self-removes, actions rebound).

## v132 — Slim chat & files (Karma: "لسه تقيل في الشات وفي الملفات") + stale-version banner
- Chat: initial load 30 messages (was 100) + "⬆ عرض المزيد" loads older 30 on demand with day-separator merge. Poll fallback 20s (was 4s), 25-message window (was 60), skipped when tab hidden, mark-read writes only when a new message actually arrived. Reaction refresh fetches the single message (was full 60-message list). listThreads called once (was twice).
- Files section: ONE files query (was 3: live/trash/archive split client-side). Row buttons 13 → 3 (👁 preview, ⬇ download, ⋯ overflow menu with the other 10 actions). Folder-hint guess computed once per file (was twice). Year lists still paginated 30/page.
- Version staleness: window.KHAZNA_V in index.html; app fetches sw.js?check= (no-store, excluded from SW interception) on boot + every 5 min + on tab focus; newer version → banner "🔄 في نسخة جديدة من خزنة — دوسي هنا للتحديث" → __khaznaReset().
- subscribeChat hardened: removes any existing same-name channel before subscribing (rapid double navigation threw "cannot add postgres_changes callbacks after subscribe()").
- Measured (same demo data, cloud browser): chat open 17 → 14 supabase reqs, rows 60 → 30, DOM 491 → 283; chat idle 22s 36 → 12 reqs; files open 7 → 3 reqs, row buttons 330 → 90, DOM 637 → 398.

## v133 — Second free storage backend (Backblaze B2, Karma: "اه مجانا")
- New uploads go to Backblaze B2 (free 10GB, no card on file — account structurally cannot be billed; Caps page locked at $0.00 without a card). Existing files stay on Supabase and keep working unchanged.
- Architecture: no keys in client code. Postgres `b2_sign()` (plpgsql, verified AWS SigV4 presigning) lives in Supabase; RPCs b2_presign_put/get/delete (SECURITY DEFINER, approved-members only) issue short-lived presigned URLs. Browser PUTs/GETs/DELETEs directly to B2's S3 endpoint (us-east-005) with progress. Any failure falls back to the Supabase bucket automatically.
- files.backend column ('supabase'|'b2') routes download/preview/delete per file. Verified live: 24MB upload via UI (progress bar), presigned GET full-byte download, delete removes both row and B2 object.
- Bucket khazna-eg-files is private; CORS allows only khazna-eg.github.io + khazna-eg.pages.dev.
- Non-payment safety (Backblaze policy): 30-day grace (all works) → 2 weeks no-uploads (can still download) → only then deletion risk. ~6 weeks to export before any loss.

## v134–v135 — تنقّل فوري (28 Nov 2026)
- [x] **سرعة التنقل**: كل الشاشات بتفتح فورًا من كاش محلي (stale-while-revalidate): البيانات المحفوظة بتتعرض في نفس اللحظة وتتجدد في الخلفية، ولو في جديد الصفحة بتحدث نفسها — من غير ما تقفل مودال أو كتابة
- [x] **Skeleton أثناء التحميل البارد**: لو شاشة بتاخد وقت (أول زيارة)، بيظهر هيكل متحرك بعد 140ms بدل الشاشة البيضا
- [x] **تحميل مسبق عند النية**: أول ما الصبع يقرب من أيقونة/كارت (pointerdown)، بيانات الصفحة بتبدأ تتحمل قبل ما الصفحة تفتح
- [x] **تسريع الرئيسية**: استعلامات الرئيسية والملخص اليومي بقت بالتوازي بدل التتابع
- [x] **كاش إضافي**: شات هوم، الملاحظات، الموافقات الأخيرة، الأعضاء، المواعيد الحكومية، الإشعارات، المهام، الشات
- [x] **إلغاء فحص MFA المتكرر**: نتيجة فحص AAL بتتخزن 5 دقايق بدل ضربة شبكة مع كل تنقل
- [x] **إبطال تلقائي بعد أي كتابة**: أي إضافة/تعديل/حذف بيبطل الكاش فورًا عشان البيانات مترجعش قديمة
- قياس قبل/بعد (دقيقة:ثانية.جزء، نفس الجهاز): الرئيسية 801→25ms، الشركة 250→25ms، القسم 351→25ms، الرفع 277→25ms، الإشعارات 600→25ms، الشات 2325→~230-550ms، لوحة التحكم 850→25ms، المواعيد 1450→25ms، حسابي 26→25ms

## v136 — بحث داخل محتوى الملفات (فكرة 1 من الـ7)
- [x] **البحث جوّا الملفات**: البحث العام (علامة ⌕ فوق) بيدور في اسم الملف وفي المحتوى نفسه — PDF (استخراج نص أول 12 صفحة)، صور/سكانر (OCR عربي+إنجليزي على الجهاز)، وملفات نصية (txt/csv/json/md/xml)
- [x] النتيجة بتعرض الشركة والقسم والحجم والتاريخ + مقتطف من المحتوى مع تظليل الكلمة، وعلامة "في المحتوى" لما التطابق مش في الاسم، والضغطة بتفتح الملف
- [x] النص المستخرج بيتخزن في عمود content_text (حد أقصى 20 ألف حرف) مع فهرس pg_trgm للبحث السريع — خفيف، بدون أي مكتبة جديدة وقت التصفح (pdf.js/tesseract بيتحملوا كسولًا وقت الرفع بس زي ما كانوا)

## v137 — تقرير شهري لكل شركة (فكرة 2 من الـ7)
- [x] زر 🗓️ جديد في صفحة كل شركة: تختاري الشهر (منتقي شهور) → تقرير فوري فيه: الملفات اللي اترفعت في الشهر (عدد + إجمالي الحجم + توزيع على الأقسام + قائمة مفصلة) والنشاط المرتبط بالشركة في الشهر
- [x] زر طباعة 🖨 بيفتح نسخة نظيفة للطباعة/PDF بجداول مرتبة (ملفات + نشاط)

## v138–v139 (2026-11-28) — طلبات المستندات (فيتشر 3)
- جدول doc_requests + RLS (الموظف يشوف طلباته، الأدمن يشوف الكل) + RPC notify_user.
- الأدمن يعمل طلب مستند لموظف (شركة + عنوان + ملاحظة) → إشعار للموظف مذكّر/مؤنث حسب نوعه.
- شاشة #/requests: للموظف بطاقة "مطلوب منكِ" فيها اختيار القسم وزرار رفع → الرفع يودي الملف لقسم الشركة ويخلي الطلب "اتسلّم ✓".
- v139: عند استلام المستند يوصل إشعار للأدمن "✅ تم رفع المستند" مذكّر/مؤنث حسب الموظف.

## v140 (2026-11-28) — تصدير ملفات شركة ZIP (فيتشر 4)
- زرار 🗜️ جنب التقرير الشهري في صفحة الشركة: يجمع كل ملفات الشركة (B2 أو Supabase) في ZIP واحد باسم الشركة.
- الملفات متقسمة في فولدرات حسب القسم (تأسيس/ضرايب/مراجعة)، وتظار تقدم أثناء التجهيز، ومعالجة أسماء مكررة، وعدّاد نجاح/فشل في الآخر.

## v141 (2026-11-28) — تعليقات على الملفات (فيتشر 5)
- جدول file_comments + RLS (أي مستخدم معتمد يقرأ/يكتب، الحذف لصاحب التعليق أو الأدمن).
- من قايمة الملف (⋮) → 💬 التعليقات: نافذة فيها كل التعليقات بالاسم والتاريخ، كتابة تعليق جديد (Enter أو زرار)، وحذف التعليق.

## v142 (2026-11-28) — شاشة المساحة + تنبيه الامتلاء (فيتشر 6)
- شاشة 💾 "مساحة التخزين" من الأقسام: شريط المساحة الكلية (من 10 جيجا حد B2 المجاني) + نسبة + المتبقّي + عدد الملفات.
- لكل شركة صف بحجمها ونسبتها وشريط.
- تنبيه ⚠️ عند 80% و🚨 عند 90% في الشاشة، وتوست تلقائي بعد أي رفع لو المساحة عدّت الحدين (مذكّر/مؤنث).

## v143 (2026-11-28) — تنظيف السلة التلقائي بعد 30 يوم (فيتشر 7)
- أي ملف في السلة عدّى 30 يوم بيتمسح نهائي (سطر + ملف التخزين) أول ما الأدمن يفتح التطبيق، وتسجيل في النشاط.
- ملاحظة ثابتة فوق السلة توضّح القاعدة، وتحت كل ملف عدّاد برتقالي "⏳ هيتمسح نهائي خلال X يوم".

## v144–v145 (2026-11-28) — ضغط الصور تلقائي عند الرفع (فكرة 3)
- أي صورة JPG/PNG/WebP أكبر من 800KB بتتصغّر في المتصفح قبل الرفع (حد أقصى 2048px، جودة 82%) من غير مكتبات.
- الاسم بيتحول لـ.jpg تلقائيًا لو الاسم الأصلي، وmeta.compressed بتسجل الحجم قبل/بعد، وتوست "اتضغطت X صورة ووفّرت Y MB" بعد الرفع.

## v146 (2026-11-28) — رقم أرشيف + ليبل QR لكل ملف (فكرة 5)
- كل ملف ياخد رقم أرشيف تسلسلي تلقائي (عمود `archive_no` identity في جدول files).
- من قائمة ⋮ بجانب أي ملف: «ليبل الأرشيف الورقي» يفتح كارت فيه رقم الأرشيف (KHZ-000001...) + اسم الشركة والقسم والملف + QR code يوصّل للملف الإلكتروني لما يتمسح، وزر 🖨 طباعة يطبع الليبل في صفحة نظيفة.
- البحث برقم الأرشيف (KHZ-1 أو KHZ-000001) يجيب الملف مباشرة من شريط البحث الرئيسي.
- اتختبرت بأدمن تجريبي اتمسح بالكامل + القاعدة رجعت لأرقامها الأساسية.

## v147 (2026-11-28) — سجل عهدة المستندات (فكرة 4)
- جدول جديد `custody_log` بسياسات RLS (قراءة/إضافة للمستخدمين المعتمدين، حذف للأدمن بس).
- زر 📋 جديد في شريط أدوات الشركة يفتح صفحة سجل العهدة: تسجيل حركة تسليم 📤 أو استرجاع 📥 لأي مستند ورقي، مع اسم صاحب العهدة وملاحظة اختيارية، والسجل بيعرض مين سجّل وإمتا.
- زر 🖨 بجانب كل حركة يطبع «إيصال عهدة» فيه الشركة والمستند ورقم الأرشيف والحركة والتاريخ وخطين توقيع (المستلِم والمسلِّم).
- اتختبرت بأدمن تجريبي اتمسح بالكامل + القاعدة رجعت لأرقامها الأساسية.

## v148 (2026-11-28) — مسح مستند بالكاميرا لـ PDF (فكرة 1)
- زر «📷 مسح مستند بالكاميرا» في صفحة الوارد الذكي (تحت منطقة الرفع مباشرة).
- على الموبايل الزر بيفتح الكاميرا مباشرة: تصوّر صفحات المستند صفحة صفحة، وتظهر مصغّرات لكل صفحة مع إمكانية حذف أي صفحة.
- زر «إنشاء PDF» بيجمّع الصفحات في PDF واحد مقاس A4 (jsPDF بيتحمّل من CDN عند الاستخدام بس — مش بيثقّل التطبيق)، وبيضيفه تلقائيًا لقائمة الرفع باسم «مسح-تاريخ-وقت.pdf» وبيكمّل نفس مسار الرفع الذكي (اقتراح الشركة/القسم).
- كل صفحة بتتظبط تلقائيًا (أقصى بُعد 1600px JPEG) عشان حجم الـ PDF يفضل صغير.
- اتختبرت بأدمن تجريبي (بدون رفع فعلي — الصف اتحذف) واتمسح بالكامل + القاعدة رجعت لأرقامها.

## v149 (2026-11-28) — دمج/تقسيم ملفات PDF (فكرة 2)
- من قائمة ⋮ بجانب أي ملف PDF: «🧩 دمج/تقسيم PDF» يفتح نافذة أدوات (pdf-lib بيتحمّل من CDN عند الاستخدام بس).
- تقسيم ✂️: بيعرض عدد الصفحات، وتكتب الصفحات المطلوبة (مثال: 1-3 أو 2 أو 1-2،5) والنتيجة بتتحفظ كملف PDF جديد في نفس القسم.
- دمج 🔗: قائمة بكل ملفات PDF التانية في الشركة — تعلّم على اللي عايزاه ويتدمج مع الملف الحالي بالترتيب، والنتيجة بتتحفظ كملف جديد.
- اتختبرت فعليًا: تقسيم صفحة من PDF (566B) ودمج ملفين (2+1 صفحة ← 3 صفحات مؤكدة بإعادة قراءة الملف الناتج) بأدمن تجريبي اتمسح بالكامل + القاعدة رجعت لأرقامها.

## v150 (2026-11-28) — ختم وتوقيع على PDF (فكرة 6)
- من قائمة ⋮ بجانب أي ملف PDF: «🖊️ ختم/توقيع على PDF».
- ختم نصي 🏵️: نص الختم (بيتملّى تلقائيًا باسم الشركة) بيترسم كختم دائري أزرق كلاسيكي، مع معاينة حية قبل الحفظ. تختار المكان (تحت/فوق يمين/شمال) والصفحات (كلها/الأولى/الأخيرة).
- توقيع بالرسم ✍️: كانفس ترسم فيه توقيعك بإيدك (لمس أو ماوس)، مع زر مسح، وتختار مكانه وصفحته.
- النتيجة بتتحفظ كملف PDF جديد في نفس القسم (الأصل زي ما هو) باسم «-مختوم» أو «-موقّع». كل المعالجة على الجهاز بـ pdf-lib (بيتحمّل عند الاستخدام بس).
- اتأكدت بصريًا: الختم ظاهر فعلًا تحت يمين صفحة الـ PDF الناتج بعد تنزيله وتحويله لصورة. اختبار بأدمن تجريبي اتمسح بالكامل + القاعدة رجعت لأرقامها.

## v151 (2026-11-28) — اجتماع فيديو لكل شركة (مطلوب كارما — مجاني)
- زر 📹 في شريط أدوات أي شركة يفتح صفحة «اجتماع فيديو» الخاصة بالشركة.
- زر «انضمي للاجتماع» بيفتح اجتماع Jitsi (meet.jit.si — مجاني بالكامل، بدون حساب) جوه المنصة نفسها، بغرفة ثابتة لكل شركة (khazna-معرّف-الشركة) فأي عضو يدخل من نفس الصفحة يلاقي نفس الاجتماع.
- حسب طلب كارما: الكاميرا شغالة افتراضيًا (الكل يشوف بعض)، عرض tiles مفعّل عند الانضمام، والشات النصي موجود جوه الاجتماع من زرار 💬. اسم المستخدم بيتملّى تلقائيًا من حسابه.
- مكتبة Jitsi بتتحمّل من meet.jit.si عند فتح الاجتماع بس (مش بتثقّل الموبايل).
- اتأكدت: الغرفة بتتفتح مدمجة في الصفحة بالاسم الصحيح واسم المستخدم متملّي. (ملحوظة: المتصفح السحابي بلا كاميرا/مايك فظهرت رسالة طلب الإذن المتوقعة؛ على موبايل حقيقي هيطلب الإذن عادي.)

## v152 (2026-11-28) — وسوم ملونة على الملفات + فلترة (فكرة 3 من دفعة كارما التانية)
- عمود `tags` (text[]) في جدول files. مفيش نظام وسوم كان موجود قبل كده.
- من قائمة ⋮ بجانب أي ملف: «🏷 الوسوم» — 5 وسوم جاهزة ملونة (مهم 🔴، عاجل 🟠، للمراجعة 🔵، سري 🟣، للمتابعة 🟢) بتتعلّم وتتشال بضغطة، + وسوم مخصصة بأي اسم. الوسوم الجاهزة بتتخزن كمفاتيح فبتتعرض عربي/إنجليزي حسب اللغة.
- الوسوم بتظهر كشرائح ملونة تحت اسم الملف في كل قوائم الملفات.
- شريط فلترة فوق قائمة الملفات في القسم: «الكل» + كل وسم موجود — بضغطة بتشوف بس الملفات بالوسم ده (بيخفي الصفوف والسنوات الفاضية فورًا بدون تحميل).
- اتختبرت: وسم عاجل + وسم مخصص على ملف، حفظ مؤكد من القاعدة، وفلترة فعلية (ملف ظاهر وملف مخفي). أدمن تجريبي اتمسح بالكامل + القاعدة رجعت لأرقامها.

## v153-v157 (2026-11-28) — اجتماعات الفيديو بنظامنا الخاص (بديل Jitsi — مجاني 100%، بدون أي حسابات خارجية)
- السبب: meet.jit.si بقى يشترط تسجيل دخول لإنشاء/استضافة الاجتماع (أول مشترك لازم يكون مسجل، وإلا الكل يفضل منتظر) — اتأكدنا فعليًا برومات عشوائية حية + إعلان Jitsi الرسمي. اتخفى زر الفيديو مؤقتًا (v153) لحد ما البديل اتبنى.
- البديل (v154-157): WebRTC mesh خاص بينا — الإشارة (signaling) عبر Supabase Realtime (presence + broadcast) على قناة خاصة بكل شركة، من غير أي جداول أو بيانات بتتخزن. STUN مجاني من جوجل؛ مفيش TURN حاليًا (أشهر TURN عام مجاني openrelay مات — DNS متوقف) ولو ظهرت مشاكل مع شبكات موبايل صارمة نضيف TURN بحساب مجاني وقتها.
- حسب طلب كارما: الكاميرا شغالة افتراضيًا، الكل يشوف بعض في شبكة tiles، وشات نصي جوه الاجتماع (مؤقت — بيتمسح بقفل الاجتماع، مفيش رسايل بتتخزن). زر 📹 رجع في شريط أدوات الشركة.
- أزرار التحكم: كتم 🎙️، قفل الكاميرا 📷، الشات 💬 (مع عداد رسايل جديدة)، ومغادرة 📞. عداد المشاركين فوق، واسم كل مشترك على الفيديو بتاعه، والفيديو المحلي معكوس (مراية).
- خفيف على الموبايل: مفيش مكتبات جديدة خالص — ملف rtc.js صغير (~5.5KB مضغوط)، فيديو 640x480 كحد أقصى.
- الاختبار (جلستين منفصلتين تمامًا بحسابين تجريبيين على متصفحين سحابيين مختلفين): الحضور (انضمام/خروج بيتحدث فورًا عند الطرف التاني)، تبادل offer/answer واستقرار الإشارة عند stable، الشات في الاتجاهين بالأسماء، أزرار الكتم/الكاميرا بتقفل التراكات فعليًا، عداد «n في الاجتماع»، والخروج بيشيل الفيديو عند الباقي.
- حدود الاختبار بصراحة: بيئة المتصفح السحابي ملهاش قدرة ICE إطلاقًا (حتى RTCPeerConnection عاري يطلّع صفر candidates) فمقدرناش نثبت إن الفيديو/الصوت نفسه عبر بين الجهازين — ده لازم يتأكد على موبايل حقيقي. الفيديو المحلي اشتغل (canvas تجريبي للاختبار بس، عبر خيار مخفي مش للمستخدمين).

## v158 (2026-11-29) — مستندات المعاملة قابلة للتعديل (طلب كارما: «أنا أقدر أضيف الحاجات وأشيل»)
- كارما قالت إن قوائم مستندات المعاملات فيها معلومات غلط وعايزة تعدلها بنفسها. القوائم كانت بتتولّد بالذكاء الاصطناعي كل مرة (ومتغيرة وغير دقيقة أحيانًا) — اتشال توليد الذكاء الاصطناعي نهائيًا من الصفحة دي.
- جدول جديد `tx_docs`: 8 أنواع معاملات × قوائمها الافتراضية (47 مستند). القراءة لكل الأعضاء المعتمدين، والإضافة/التعديل/الحذف للمالكة/الأدمن فقط (RLS: is_admin للكتابة).
- في صفحة «مستندات المعاملة»: المالكة تقدر تضيف مستند، تعيد تسمية أي مستند (تعديل في مكانه)، تحذف أي مستند، وترجع القائمة الافتراضية بزر «استرجاع القائمة الافتراضية». باقي الأعضاء يشوفوا القوائم ويعلّموا ✓ بس (العلامات بتتحفظ على الجهاز).
- اتختبرت بحساب أدمن تجريبي: إضافة + إعادة تسمية + حذف + استرجاع افتراضي كلهم شغالين، وبحساب عضو عادي: القراءة والتعليم بس بدون أي أزرار تعديل. الحسابان اتمسحوا والقاعدة رجعت لأرقامها (tx_docs=47).

## v159 (2026-11-29) — التصنيف بيتعلّم من تصحيحاتك (فكرة 5 من دفعة كارما — موافق عليها)
- لما تختاري قسم مختلف عن اللي الوارد الذكي اقترحه (قبل الرفع)، أو تنقلي ملف لقسم تاني بعد الرفع، خزنة بتحفظ التصحيح ده في جدول جديد `class_rules`.
- المرة الجاية لما يرفع ملف مشابه (نفس نوع المستند أو كلمات من الاسم)، الاقتراح بيكون القسم اللي إنتِ صحّحتيه — مش تخمين الكلمات المفتاحية — وبيظهر جنبه شارة 🎓 «من تصحيحاتك» عشان تعرفي إن ده جاي من ذاكرة تصحيحاتك.
- كل تصحيح على نفس النمط بيزود عدّاد مرات التصحيح (hits)، وآخر تصحيح هو اللي بيكسب لو القسم اتغير.
- القراءة لكل الأعضاء المعتمدين والتسجيل كمان (RLS: is_approved)، والحذف للأدمن فقط. الذاكرة مشتركة لكل الفريق.
- اتختبرت بحساب أدمن تجريبي: تسجيل تصحيح مرتين على نفس النمط (row واحد hits=2 ✓)، وبعدين ملف اسمه «عقد تاسيس» — اللي تخمين الكلمات كان هيحطه في «تأسيس» — اتقترح تلقائيًا «ضرايب» مع شارة 🎓 زي ما اتعلّم بالظبط. الاختبار من غير أي رفع فعلي (مفيش ملفات أو إشعارات اتعملت). الأدمن التجريبي والقاعدة التجريبية اتمسحوا والقاعدة رجعت لأرقامها (class_rules=0).

## v160-v161 (2026-11-29) — استيراد شركات دفعة واحدة من قائمة (فكرة 4 من دفعة كارما — موافق عليها)
- زر 📥 «استيراد شركات من قائمة» تحت شبكة الشركات في الرئيسية يفتح صفحة الاستيراد (#/import).
- الصقي أسماء (سطر لكل اسم أو مفصولة بفواصل عربية/إنجليزية أو ;) أو ارفعي ملف txt/csv — القراءة كلها على الجهاز، مفيش رفع لأي مكان.
- «معاينة القائمة» بتراجع الأسماء قبل إنشاء أي حاجة: كل اسم فيه خانة اختيار + حقل قابل للتعديل + شارة حالة: 🆕 جديدة (متعلّمة افتراضيًا)، ⚠️ موجودة بالفعل (بتتطابق مع شركة موجودة حتى لو الهمزات/التاء/الألف المقصورة مختلفة)، ⚠️ مكررة في القائمة. الموجود والمكرر بيتقفلوا عشان ميحصلش شركتين بنفس الاسم.
- زر الإنشاء بيعرض العدد («إنشاء 2 شركة») وبينشئ المحدد فقط، مع حماية أخيرة وقت الإنشاء ضد أي تكرار، وسجل نشاط واحد «استوردت n شركة من قائمة».
- اتختبرت بحساب عضو عادي (مش أدمن — نفس صلاحية إضافة شركة مفردة): قائمة فيها 2 جداد + اسم الشركة الحقيقية «تجربه» + مكرر بهمزات مختلفة — الفرز والشارات والتعطيل كلهم صح، والإنشاء نجح للـ 2 بس. اتصلح كمان تحديث قائمة الشركات بعد الاستيراد فورًا (v161). الحساب والشركات والنشاط التجريبي اتمسحوا والقاعدة رجعت لأرقامها (companies=1).

## v162 (2026-11-29) — محاضر اجتماعات لكل شركة (فكرة 3 من دفعة كارما — موافق عليها)
- زر 📝 في شريط أدوات أي شركة يفتح صفحة «محاضر الاجتماعات» الخاصة بها (#/minutes/المعرّف).
- جدول جديد `minutes`: العنوان، التاريخ، ملاحظات، وبنود (قرارات وخطوات) في items (jsonb). القراءة والإضافة والتعديل لكل الأعضاء المعتمدين، والحذف للأدمن فقط (RLS).
- كل بند نوعه: 📌 قرار أو ✅ خطوة — والخطوة ليها خانة «تمت» (بتتشطب فورًا) وحقل «المسؤول» (👤 مين صاحب الخطوة). المحضر بيظهر فيه عدّاد «n خطوة لسه مفتوحة» لو فيه خطوات مش مخلّصة.
- إضافة بند بلا حدود، حذف بند، تعديل أي محضر بعد حفظه، وحذف المحضر بأكشن أدمن مع تأكيد. سجل نشاط عند إنشاء محضر.
- اتختبرت بحساب أدمن تجريبي: محضر بقرار + خطوة ليها مسؤول، الحفظ والعرض والشارات صح، وعلامة «تمت» بتشتطب الخطوة وتشيل عدّاد المفتوح فورًا. الحساب والمحضر والنشاط التجريبي اتمسحوا والقاعدة رجعت لأرقامها (minutes=0).

## v163 (2026-11-29) — مطابقة كشف البنك بالمستندات (فكرة 2 من دفعة كارما — موافق عليها)
- زر 🏦 في شريط أدوات أي شركة يفتح «مطابقة كشف البنك» (#/bankmatch/المعرّف). مفيش أي ربط بالبنك: الملف بيتقري على الجهاز بالكامل (SheetJS بيتحمّل من CDN عند الحاجة بس) ومفيش حاجة بتتخزن.
- زر «حمّلي قالب فارغ» بينزّل CSV جاهز (التاريخ، البيان، المبلغ). القارئ بيفهم CSV وExcel، وبيستخرج الأعمدة بالأسماء العربية أو الإنجليزية، وبيدعم عمود المبلغ أو مدين/دائن، وتواريخ بصيغ كتير.
- المطابقة: كل حركة بنكية بتتقارن بمستندات الشركة المرفوعة — مطابقة قوية برقم الفاتورة لو الرقم ظهر في البيان، وبعدين بالمبلغ (تسامح ١ جنيه أو 0.5%) — لو مستند واحد بس بنفس المبلغ «مطابق بالمبلغ»، لو أكتر من واحد «محتمل»، ولو مفيش «مفيش مستند مطابق».
- النتيجة: عدّادات (كل الحركات/مطابقة/بدون مستند) + إجمالي مبالغ الناقص + فلترة بالنوع + لينك للمستند المطابق.
- الصدق على الشاشة: الملاحظة بتقول إن المقارنة بتعتمد على المستندات اللي ليها نص مقروء ومبالغ واضحة، والمصوّر من غير نص مش بيدخل في المقارنة.
- اتختبرت بحساب عضو تجريبي وكشف فيه حركتين: حركة «تحصيل فاتورة رقم 102» اتطابقت برقم الفاتورة مع مستند تجريبي (row اتعمل بالـ SQL واتمسح)، وحركة «سداد مورد» ظهرت بدون مستند بإجمالي 9,999. إشعارات الرفع التجريبية اتمسحت، والقاعدة رجعت لأرقامها (files=0, notif=206).

## v164 (2026-11-29) — الحاسبة الذكية للمحاسبة (قائمة كارما المحاسبية — أ)
- صفحة «الحاسبة الذكية» (#/calc) في قائمة الأقسام. كل الحساب على الجهاز، مفيش أي حاجة بتتبعت أو بتتخزن (قائمة المصروفات في localStorage بس).
- 4 تبويبات: 🧾 الضريبة (إضافة ض.ق.م على مبلغ أو استخراجها من إجمالي شامل، بنسبة افتراضية 14% قابلة للتغيير)، 🏷️ الخصم (سعر + نسبة ← هتوفر قد إيه والسعر النهائي)، ٪ النسب (X% من Y، X هو قد إيه % من Y، نسبة التغير بين رقمين)، 💸 المصروفات (تجميعة مصروفات بأسمائها مع إجمالي، بتحفظ على الجهاز).
- النتائج بتتحدث لحظيًا مع الكتابة، والأرقام بتقبل الأرقام العربية والفواصل.
- اتختبرت: ضريبة إضافة (1000 ← 140 ← 1140) واستخراج (1000 شامل ← 877.19 + 122.81)، خصم 15% على 2000 (300/1700)، وكل النسب (200 / 25% / +25%)، ومصروفين بإجمالي 430.5 محفوظين محليًا. حساب تجريبي اتمسح، ومفيش أي بيانات اتعملت في القاعدة.

## v165 (2026-11-29) — أرباح وخسائر بالفترة (قائمة كارما المحاسبية — ب)
- صفحة «أرباح وخسائر بالفترة» (#/pnl) في قائمة الأقسام. الموظفة بترفع ملف الإيرادات والمصروفات (Excel أو CSV) — القراءة على الجهاز بالكامل ومفيش حاجة بتتخزن، مع زر «حمّلي قالب فارغ» (الشهر، النوع، البيان، المبلغ).
- النتيجة: بطاقات إجمالي الإيرادات/المصروفات/صافي الربح أو الخسارة + تجميع بالشهر (كل شهر: عدد الحركات والإيراد والمصروف والصافي).
- الصدق على الشاشة: ملاحظة واضحة إن الأرقام كلها من الملف المرفوع بس، ومفيش ربط بحسابات بنكية أو برامج محاسبة.
- اتختبرت بملف 5 حركات على شهرين: الإجماليات (92,000 / 42,000 / 50,000) والتجميع الشهري (+26,000 ليناير، +24,000 لفبراير) كلهم صح. حساب تجريبي اتمسح ومفيش أي بيانات اتعملت في القاعدة.

## v166-v167 (2026-11-29) — مراجعة القيود (قائمة كارما المحاسبية — ج)
- صفحة «مراجعة القيود» (#/ereview) في قائمة الأقسام. رفع ملف القيود (Excel أو CSV — قالب جاهز للتحميل: رقم القيد، التاريخ، الحساب، البيان، مدين، دائن) — القراءة على الجهاز بالكامل ومفيش حاجة بتتخزن.
- الفحوصات: صف بدون مبلغ، صف فيه مدين ودائن مع بعض، مبلغ بالسالب، بدون بيان، قيد غير متوازن (مجموع مدين ≠ دائن لكل رقم قيد)، وقيود مكررة (نفس البيان والمبالغ).
- النتيجة: عدّادات (قيد/سليم/محتاج مراجعة) وكل صف متعلّم بأسباب العلامة. ملاحظة صادقة على الشاشة: مساعدة مراجعة مش بديل عن المراجع.
- اتختبرت بملف 7 قيود فيه كل الأنواع: قيد غير متوازن 4000≠3000 (الصفين اتعلّموا)، صف بدون بيان وغير متوازن، وصف مدين ودائن مع بعض — 2 سليم و5 متعلّمين صح. اتصلح عرض التواريخ اللي كانت بتظهر كأرقام Excel تسلسلية (v167). حساب تجريبي اتمسح ومفيش بيانات اتعملت في القاعدة.

## v168 (2026-11-29) — تحليل الموردين (قائمة كارما المحاسبية — د)
- صفحة «تحليل الموردين» (#/suppliers) في قائمة الأقسام. رفع ملف المشتريات (Excel أو CSV — قالب جاهز: المورد، الصنف، الشهر، الكمية، سعر الوحدة أو الإجمالي) — القراءة على الجهاز بالكامل ومفيش حاجة بتتخزن.
- النتيجة: عدّادات (مورد/صنف/صف)، مقارنة أسعار بالصنف — لكل مورد: متوسط سعر الوحدة، مدى الشهور، نسبة التغير من أول شهر لآخر شهر (+/− ملونة)، وشارة «أرخص مورد» لأقل متوسط لو فيه أكتر من مورد لنفس الصنف — وإجمالي المشتريات بالمورد.
- ملاحظة صادقة على الشاشة: الأسعار من الملف المرفوع بس.
- اتختبرت بملف 6 صفوف (موردين × شهرين لصنف + صنف بمورد واحد بسعر نازل): المتوسطات (316.36 / 287.73 / 145)، نسب التغير (+10% / +1.75% / −6.67%)، شارة أرخص مورد على مورد ب، والإجماليات (8,410 / 6,330) — كلها صح. حساب تجريبي اتمسح ومفيش بيانات اتعملت في القاعدة.

## v169 (2026-11-29) — مركز العقود (ميزة 1 من قائمة كارما)
- جدول contracts جديد: اسم العقد، الشركة (اختياري)، الطرف التاني، تاريخ بداية وانتهاء، فترة تنبيه (افتراضي 30 يوم)، ملاحظات. صلاحيات: عرض/إضافة/تعديل لأي مستخدم معتمد، مسح للمالكة بس.
- صفحة «مركز العقود» (#/contracts) في قائمة الأقسام: عدّادات (منتهي / قرب ينتهي / ساري / الإجمالي)، وكل عقد بشارة ملونة — أحمر منتهي (ومنذ كام يوم)، كهرمان لو باقي عليه أيام أقل من فترة التنبيه، أخضر ساري — مرتبة بالأحرج الأول. إضافة/تعديل/مسح من نفس الصفحة.
- تنبيه قبل الانتهاء: سطر في «ملخص يومك» على الرئيسية (📜 عدد المنتهي · اللي قرب ينتهي) بيلوّن أحمر وبيفتح مركز العقود عند الضغط.
- اتختبرت بـ3 عقود (منتهي/قرب ينتهي/ساري): الشارات والألوان والترتيب والعدّادات وسطر الرئيسية كلهم صح. بيانات الاختبار اتمسحت (contracts=0) والحساب التجريبي اتمسح. القاعدة: auth=2, profiles=2, files=0, notif=206, activity=4, companies=1.

## v170 (2026-11-29) — مركز الذكاء المالي (ميزة 2 من قائمة كارما)
- زر 🧭 على صفحة كل شركة يفتح «مركز الذكاء المالي» (#/intel/:id): صورة كاملة عن الشركة من البيانات الموجودة فعلًا بس، وكل قسم مكتوب مصدره على الشاشة.
- الأقسام: (1) الحالة العامة — عدّادات (ملفات/رفع الأسبوع/ناقص/مكرر/متأخر) + شارة صحة (ممتازة/محتاجة متابعة/محتاجة تدخل) + عدد ملفات كل قسم وآخر رفع. (2) مستندات ناقصة — من محرك اكتمال الأقسام الموجود (companyCompleteness) بدون AI. (3) ملفات مكررة — نفس الاسم بعد التطبيع أو نفس رقم الفاتورة (من النص المقروء) في أكتر من ملف. (4) بنود متأخرة — مهام الشركة المفتوحة من +3 أيام، عقودها المنتهية/اللي قربت تخلص، واعتمادات ملفاتها المعلقة (للمالكة). (5) إشارات مالية — إجمالي الفواتير والإيصالات وفواتير بدون إيصال بنفس المبلغ (من المبالغ المقروءة من نصوص الملفات بس، مكتوب ده بوضوح).
- اتختبرت على شركة تجربه بـ3 ملفات مؤقتة (فاتورتين بنفس الرقم + إيصال بنفس المبلغ) + مهمة قديمة + عقد منتهي: العدّادات (3/3/9/2/2)، المجموعتين المكررتين، البندين المتأخرين، والمالية (2,000 / 1,000 / 2 مرتبطة) — كلها صح. اتمسحت كل بيانات الاختبار وإشعارات الرفع الـ6 (notif رجعت 206) والحساب التجريبي. القاعدة: auth=2, profiles=2, files=0, activity=4, contracts=0, tasks=0, companies=1.

## v171-v172 (2026-11-29) — سجل الشركة (ميزة 3) + أسماء تحت أيقونات الشركة (طلب كارما 12:47)
- سجل الشركة (#/history/:id، زر 🕰️ على صفحة الشركة): تايم لاين واحد مجموع باليوم (بالتوقيت المحلي) — رفع ومسح الملفات، طلبات الاعتماد وقراراتها، محاضر الاجتماعات، تسجيل وتعديل العقود، وكل نشاط مسجل فيه اسم الشركة — مع اسم مين عمل كل حدث (من جدول المستخدمين أو سجل النشاط). وفوقه «المستندات الموجودة يوم [تاريخ]»: بتعيد بناء المستندات اللي كانت موجودة في أي تاريخ من created_at/deleted_at (بيشوف حتى الملفات الممسوحة).
- طلب كارما: تحت كل أيقونة في شريط أدوات الشركة اسم قصير وواضح ليها وبتعمل إيه (عربي/إنجليزي)، بخط صغير تحت الأيقونة مناسب للموبايل. 18 أيقونة (17 للمستخدم العادي — المشاركة للمالكة/المصرح).
- اتختبر: الأحداث مرتبة صح بالأيام المحلية (إصلاح v172: التجميع كان بالـ UTC)، أسماء الفاعلين ظاهرة (طلب الاعتماد «اختبار»)، والمستندات-في-تاريخ رجّعت الملف المحذوف فقط ليوم ٢٧ نوفمبر (صح — الحالي اترفع بعد نهاية اليوم ده). التسميات ظاهرة تحت كل الأيقونات الـ17. بيانات الاختبار وإشعاراتها (4 رفع + 1 اعتماد) والحساب التجريبي اتمسحوا. القاعدة: auth=2, profiles=2, files=0, notif=206, activity=4, appr=0.

## v173 (2026-11-29) — دور المدقق الخارجي قراءة-فقط (ميزة 4 من قائمة كارما)
- دور جديد «auditor»: المالكة تعيّنه من صفحة الموظفين (زر 🔍 تعيين مدقق / إلغاء التدقيق). شارة 🔍 مدقق خارجي (قراءة فقط).
- صلاحيات القاعدة (RLS): كل كتابة ممنوعة عن الدور ده على الجداول الأساسية (شركات، ملفات + التخزين، محاضر، عقود، مهام، مواعيد، ملاحظات، قوائم، عهدة، طلبات، اعتمادات، تعليقات، مواعيد حكومية، مستندات متكررة، رسائل الشات، محادثات خاصة) — القراءة والتحميل زي ما هما.
- الواجهة: بانر ذهبي فوق كل صفحة «حساب قراءة فقط — تقدر تشوف وتنزّل، من غير إضافة أو تعديل أو مسح»، وإخفاء كل أزرار الإضافة/التعديل/المسح (شركة جديدة، تعديل/مسح شركة، مواعيد، محاضر، عقود، أزرار الملفات، كتابة الشات)، وصفحات الرفع/الاستيراد/الإدارة بتحوّل على الرئيسية.
- اتختبر بحساب مدقق: إدخال شركة ومهمة من الـ API اترفضوا (RLS 42501)، القراءة شغالة، #/upload بيحوّل للرئيسية، البانر ظاهر وأزرار التعديل مخفية. الحساب اتمسح. القاعدة: auth=2, profiles=2, files=0, notif=206, activity=4, companies=1, tasks=0.

## v174 (2026-11-29) — أعمار المديونيات (قائمة الـ42 — 1)
- صفحة «أعمار المديونيات» (#/aging) في قائمة الأقسام. رفع ملف المستحقات (Excel أو CSV — قالب جاهز: العميل، رقم الفاتورة اختياري، تاريخ الاستحقاق، المبلغ، المدفوع اختياري) — القراءة على الجهاز بالكامل ومفيش حاجة بتتخزن.
- النتيجة: عدّادات (صفوف/عملاء/إجمالي متبقي)، تقسيم حسب العمر (لم يحل / 1-30 / 31-60 / 61-90 / +90 يوم بألوان من الأخضر للأحمر)، إجمالي متبقي لكل عميل مع أقدم تأخير، وتفاصيل كل فاتورة بعدّاد أيام التأخير. المتبقي = المبلغ − المدفوع.
- اتختبرت بـ4 فواتير (واحدة لكل حالة): الإجماليات (16,000)، الفئات (7,000/2,000/0/5,000/2,000)، والعملاء (9,000 أقدم تأخير 332 يوم / 7,000 أقدم 75 يوم) — كلها صح. الحساب التجريبي اتمسح ومفيش بيانات اتعملت في القاعدة. القاعدة: auth=2, profiles=2, files=0, notif=206, activity=4.

## v175 (2026-11-29) — التوقعات النقدية (قائمة الـ42 — 2)
- صفحة «التوقعات النقدية» (#/cashflow) في قائمة الأقسام. رفع ملف الحركات المتوقعة (Excel أو CSV — قالب جاهز: التاريخ، الوصف اختياري، وارد، صادر) + رصيد افتتاحي بيتكتب على الصفحة. القراءة والحساب على الجهاز بالكامل ومفيش حاجة بتتخزن.
- النتيجة: عدّادات (إجمالي وارد/صادر/الرصيد النهائي)، توقعات شهر بشهر برصيد متراكم، تنبيه أحمر لو الرصيد بينزل تحت الصفر (بالمبلغ واليوم)، وتفاصيل الحركات مرتبة بالتاريخ.
- اتختبرت بـ4 حركات على 3 شهور: الإجماليات (+16,000 / −15,000 / نهائي 6,000 برصيد افتتاحي 5,000) والأرصدة الشهرية (2,000 / 9,000 / 6,000) كلها صح، والتنبيه ظهر صح لما الرصيد الافتتاحي اتصفّر (−3,000 يوم 2026-12-05). الحساب التجريبي اتمسح ومفيش بيانات اتعملت في القاعدة. القاعدة: auth=2, profiles=2, files=0, notif=206, activity=4.

## v176 (2026-11-29) — الموازنة مقابل الفعلي (قائمة الـ42 — 3)
- صفحة «الموازنة مقابل الفعلي» (#/budget) في قائمة الأقسام. رفع ملف (Excel أو CSV — قالب جاهز: البند، الموازنة، الفعلي) — القراءة والحساب على الجهاز بالكامل ومفيش حاجة بتتخزن.
- النتيجة: عدّادات (إجمالي الموازنة/الفعلي/الفرق/نسبة الصرف)، تنبيه أحمر بعدد البنود المتجاوزة (أو تأكيد أخضر إن الكل جوّه الموازنة)، ومقارنة بند ببند مرتبة بالتجاوز الأكبر مع الفرق والنسبة لكل بند. الفرق = الفعلي − الموازنة.
- اتختبرت بـ4 بنود: الإجماليات (18,000 / 18,900 / +900 / 105%) وبند التسويق المتجاوز (+1,500 بنسبة 175%) — كلها صح. الحساب التجريبي اتمسح ومفيش بيانات اتعملت في القاعدة. القاعدة: auth=2, profiles=2, files=0, notif=206, activity=4.

## v177-v178 (2026-11-29) — الأصول والإهلاك (قائمة الـ42 — 4)
- صفحة «الأصول والإهلاك» (#/assets) في قائمة الأقسام. رفع سجل الأصول (Excel أو CSV — قالب جاهز: الأصل، تاريخ الشراء، التكلفة، العمر الإنتاجي بالسنوات، قيمة الخردة اختياري) — القراءة والحساب على الجهاز بالكامل ومفيش حاجة بتتخزن.
- القسط الثابت: الإهلاك السنوي = (التكلفة − الخردة) ÷ العمر، والمجمع لحد تاريخ النهارده بحد أقصى (التكلفة − الخردة). النتيجة: عدّادات (عدد الأصول/التكلفة/مجمع الإهلاك/القيمة الدفترية)، إهلاك السنة التقريبي للمحفظة، عدد الأصول المتهلكة بالكامل، وتفصيل كل أصل (سنوي/مجمع/دفترية). v178 وسّعت التعرف على أسماء الأعمدة العربية المركبة.
- اتختبرت بـ4 أصول بينهم أصل متجاوز عمره: الإجماليات (346,000 / 116,413.82 / 229,586.18 / سنوي 59,000) والتهليك الكامل للأصل القديم (قيمة دفترية 0) — كلها صح. الحساب التجريبي اتمسح ومفيش بيانات اتعملت في القاعدة. القاعدة: auth=2, profiles=2, files=0, notif=206, activity=4.

## v179 (2026-11-29) — مطابقة المشتريات الثلاثية (قائمة الـ42 — 5)
- صفحة «مطابقة المشتريات الثلاثية» (#/match) في قائمة الأقسام. رفع ملف المشتريات (Excel أو CSV — قالب جاهز: رقم أمر الشراء، البند اختياري، مبلغ الأمر، المستلم، المفوتر) — القراءة والحساب على الجهاز بالكامل ومفيش حاجة بتتخزن.
- المطابقة: فرق الاستلام = المستلم − الأمر، وفرق الفاتورة = المفوتر − المستلم. النتيجة: عدّادات (أوامر/مطابق/فيه فرق/إجمالي فرق الفواتير)، وتفصيل كل أمر بأعمدة الثلاثة مبالغ وحالة مطابق أو نوع الفرق بالمبلغ (شارة خضراء/حمراء).
- اتختبرت بـ4 أوامر: مطابقان تمامًا، واحد بفرق استلام −500، واحد بفرق فاتورة +500 — العدّادات (4/2/2/500) والحالات كلها صح. الحساب التجريبي اتمسح ومفيش بيانات اتعملت في القاعدة. القاعدة: auth=2, profiles=2, files=0, notif=206, activity=4.

## v180 (2026-11-29) — قائمة إقفال السنة المالية (قائمة الـ42 — 6)
- صفحة «قائمة إقفال السنة المالية» (#/closecheck) في قائمة الأقسام. 10 خطوات إقفال سنوي قياسية (تسوية بنكية، جرد مخزون، مطابقة أرصدة، إهلاك، مستحقات، مخصصات، مراجعة قيود، إقفال أرباح وخسائر، قوائم ختامية، اعتماد نهائي) بتشيك بوكس لكل خطوة، عدّاد تقدم ونسبة وشريط تقدم، وزر إعادة بدء.
- بتتحفظ في localStorage على الجهاز بس — مفيش أي كتابة في القاعدة ولا بيانات مالية مطلوبة، وده مكتوب بصراحة على الصفحة.
- اتختبرت: التعليم بيحدّث العدّاد (3/10 = 30%) وبيفضل محفوظ بعد إعادة التحميل، وإعادة البدء بترجّع 0/10 وتمسح الحفظ. الحساب التجريبي اتمسح. القاعدة: auth=2, profiles=2, files=0, notif=206, activity=4.

## v181 (2026-11-29) — الشيكات (قائمة الـ42 — 7)
- صفحة «الشيكات» (#/cheques) في قائمة الأقسام. رفع سجل الشيكات (Excel أو CSV — قالب جاهز: رقم الشيك، البنك، الطرف، الاتجاه وارد/صادر، تاريخ الاستحقاق، المبلغ) — القراءة على الجهاز بالكامل ومفيش حاجة بتتخزن. عمود الاتجاه لو مش موجود بنعتبر الشيك صادر (مكتوب على الصفحة).
- النتيجة: عدّادات (إجمالي وارد/صادر، متأخر بالمبلغ، مستحق خلال 7 أيام بالمبلغ)، والشيكات مرتبة بالاستحقاق مع عدّاد أيام (متأخر X يوم / يستحق النهارده / بعد X يوم) وترميز ألوان 🟢 وارد / 🔴 صادر.
- اتختبرت بـ4 شيكات: وارد 12,000 / صادر 8,000 / متأخر 1 بـ3,000 (9 أيام) / قريب 2 بـ12,000 — كلها صح. الحساب التجريبي اتمسح ومفيش بيانات اتعملت في القاعدة. القاعدة: auth=2, profiles=2, files=0, notif=206, activity=4.

## v182 (2026-11-29) — النثرية (قائمة الـ42 — 8)
- صفحة «النثرية» (#/pettycash) في قائمة الأقسام. رفع دفتر النثرية (Excel أو CSV — قالب جاهز: التاريخ، الوصف، البند اختياري، المبلغ) + رصيد عهدة بيتكتب على الصفحة. القراءة على الجهاز بالكامل ومفيش حاجة بتتخزن.
- النتيجة: عدّادات (عدد المصروفات/الإجمالي/المتبقي من العهدة)، تنبيه أحمر لو المصروفات عدّت العهدة، تقسيم حسب البند بالنسب، والمصروفات مرتبة بالتاريخ.
- اتختبرت بـ5 صفوف (واحد من غير مبلغ اتخطّى): 4 مصروفات بإجمالي 800 ومتبقي 200 على عهدة 1,000، والبنود (مستلزمات 63% / ضيافة 28% / انتقالات 10%) — كلها صح. الحساب التجريبي اتمسح. القاعدة: auth=2, profiles=2, files=0, notif=206, activity=4.

## v183-v184 (2026-11-29) — صندوق الشرح فوق كل صفحة (طلب كارما 1:36)
- كل صفحة ميزة في الموقع (قديمة وجديدة — 45 صفحة) بقى فوقها صندوق «💡 الصفحة دي بتعمل إيه؟» قابل للطي: إيه دي؟ + ليه تهمك؟ + بتشتغل إزاي؟ في 2-3 خطوات بسيطة بعربي مصري موجّه للموظف. عربي وإنجليزي.
- مفتوح أول مرة يتزاره، وبعدها الموقع بيفتكر إنه اتقفل (localStorage على الجهاز بس — مفيش كتابة في القاعدة). خفيف: عنصر details أصلي من غير مكتبات.
- التنفيذ بمكوّن مشترك في shell — كل الصفحات بتاخده تلقائيًا، مع استثناء الصفحات الداخلية (تسجيل الخروج، عرض الملف، المكالمات، البحث).
- اتختبر: الصندوق بيفتح أول زيارة، الطي بيتحفظ، والزيارة التانية بتظهره مقفول (صفحتين مختلفتين). الحساب التجريبي اتمسح. القاعدة: auth=2, profiles=2, files=0, notif=206, activity=4.
## v185 (2026-11-29) — مركز الموردين والعملاء (البند 9 من القائمة)
- صفحة جديدة #/parties: المستخدم بيرفع ملف التعاملات (Excel أو CSV) بأعمدة الطرف/النوع (مورد أو عميل)/التاريخ/الوصف/المبلغ، والصفحة بتجمّع كل طرف بإجمالي تعاملاته وعدد العمليات وآخر تاريخ، في قسمين: الموردين 🚚 والعملاء 👤.
- تنزيل قالب CSV فاضي، صندوق الشرح القابل للطي فوق الصفحة، ملاحظة صدق إن القراءة كلها على جهاز المستخدم والملف مش بيتخزن. صفر كتابة في القاعدة.
- اتختبر بملف 6 صفوف: اتقرأ 6 ✓، تجميع «مورد أ» = 20,000 (15k+5k) ✓، «عميل ب» = 12,500 (9k+3.5k) ✓، إجمالي المشتريات 28,000 ✓، قسمين منفصلين ✓.
- التنظيف: الحساب التجريبي اتمسح (تأكيد البريد/الاعتماد من القاعدة ثم حذف auth يعمل كاسكيد). القاعدة بعد التنظيف: companies=1, files=0, profiles=2, auth=2, activity=4, notif=206 — كلها زي الأرقام الأصلية.
## v186-v187 (2026-11-29) — مركز المهام: إضافة + إسناد + توزيع الشغل (بند مركز المهام من القائمة)
- صفحة مركز الشغل (#/work) اتوسّعت: فورم «➕ إضافة مهمة» (عنوان + شركة اختيارية + إسناد لأي موظف معتمد)، عمود جديد assigned_to في جدول المهام، كل مهمة مفتوحة بيظهر عليها اسم المسندة إليها وقائمة تغيير الإسناد، وقسم جديد «👥 توزيع الشغل على الفريق» بيجمّع المهام المفتوحة لكل شخص + عداد.
- v187: إضافة مفتاح ترجمة workloadTitle كان ناقص.
- اتختبر بحساب تجريبي: إضافة مهمتين (واحدة مسندة وواحدة بدون) ✓، الإسناد من القائمة المنسدلة غيّر التجميع فورًا (موظف تجريبي: 2 مهمة مفتوحة) ✓.
- التنظيف: المهمتان اتمسحوا بالعنوان بالظبط، الحساب التجريبي اتمسح (كاسكيد). القاعدة: tasks=0, companies=1, files=0, profiles=2, auth=2, activity=4, notif=206 — كلها زي الأرقام الأصلية.
## v188 (2026-11-29) — سجل الدخول الفاشل + تنبيه عبء التحميلات (بنود الأمان من القائمة)
- جدول login_attempts جديد: أي محاولة دخول فاشلة بتتسجل (الإيميل + الوقت) — السياسات: الإدخال متاح للجميع (لأن المحاولة قبل تسجيل الدخول)، والقراءة للمالكة فقط عبر is_admin(). السطر بيظهر في تقرير الأمان الموجود: «محاولات دخول فاشلة (آخر ٧ أيام)» مع آخر 10 محاولات.
- رادار الشركات: تنبيه جديد لو مستخدم حمّل 5 ملفات أو أكتر في 10 دقائق (⬇×5/10min) — بجانب كشف النشاط الليلي والانفجار العام الموجودين.
- اتختبر: محاولة دخول فاشلة من المتصفح سجلت صف في الجدول ✓ ثم اتمسح (الجدول فاضي تاني). باقي بنود الأمان موجودة أصلًا: النسخ الاحتياطي (v106/v108)، العلامة المائية على المعاينات والبطاقات (v59/v72/v94-96)، كشف الدخول غير المعتاد (v59). الوصول المؤقت للمستندات اتلغى بطلب كارما.
## v189-v190 (2026-11-29) — تخفيف الموقع (طلب كارما 1:50)
- القياس قبل: 314,786 بايت gzip عند أول تحميل (298,446 جافاسكربت + 13,941 CSS + 2,399 HTML) — 36 ملف جافاسكربت كانوا بيتحمّلوا كلهم في index.html وبيحجبوا الرسم.
- بعد: 236,754 بايت gzip (أقل 78KB = حوالي 25%). الطرق: defer على كل السكربتات المتبقية (الرسم مش محجوب تاني) + 25 ملف ميزات (calc, pnl, parties, aging, cashflow, budget, assets, match, closecheck, cheques, pettycash, suppliers, contracts, intel, history, bankmatch, ereview, etax, txcheck, voice, upload, assistant, share, docgen, rtc) بيتحمّلوا بس لما المستخدم يفتح صفحتهم (loadJsOnce + كاش أول-زيارة من السيرفس وركر). v190 صلّح سكوب loadJsOnce.
- المتبقي في التحميل الأول: supabase + i18n + views + app + driver + engines + أدوات صغيرة. الملفات اللي بتتنزّل عند الطلب بتتكاش بعد أول استخدام.
- اتختبر: البوت سليم، والصفحات الكسولة (#/parties و#/templates و#/assistant و#/calc) بتفتح وتشتغل. الحساب التجريبي اتمسح. القاعدة زي الأرقام الأصلية.
## v191-v192 (2026-11-29) — تنبيهات العقود على الإيميل (طلب كارما 2:00) — بانتظار مفتاح Brevo
- البنية: دالة run_contract_alerts في القاعدة (security definer) بتراجع كل يوم 6 ص بتوقيت UTC (8-9 ص بتوقيت القاهرة) عبر pg_cron: أي عقد بقاله alert_days أو ٧ أيام أو يوم على الانتهاء → إيميل عربي RTL لكل أدمن + عضو عنده صلاحية على شركة العقد ومفعّل تنبيهاته. مرة واحدة لكل عقد لكل مستخدم لكل مرحلة (جدول alert_log). الإرسال عبر Brevo (مجاني: 300 إيميل/يوم، من غير كارت، بعنوان Gmail الموثّق كمرسل — مش محتاجين دومين مدفوع).
- المفتاح بيتخزن في جدول alert_settings مش متاح لأي مستخدم (RLS من غير أي سياسة قراءة — postgres/cron بس). الصفحة مش بتشوف المفتاح أبدًا.
- صفحة حسابي: قسم «تنبيهات الإيميل 📧» بزر تشغيل/إيقاف لكل مستخدم (عمود email_alerts + دالة set_my_email_alerts بنطاق ضيق — سياسة تحديث البروفايل للأدمن بس فكان لازم RPC). اتختبر: الزر بيقلب وبيتحفظ في القاعدة في الاتجاهين ✓. منطق الاختيار اتختبر بمفتاح وهمي (Brevo رفضه فمفيش إيميل حقيقي اتبعت): اختار المالكة بس بالمرحلة 30 وسجل في alert_log ✓ ثم اتنظف كله.
- الباقي: كارما تعمل حساب Brevo مجاني بجيميلها، توثّق الإيميل كمرسل، وتحفظ مفتاح الـ API برابط الخزنة — وبعدين فعّل enabled. مفيش إيميل حقيقي هيتبعت قبل موافقة كارما.
## v193 (2026-11-29) — مركز شؤون الموظفين HR (أول بند من قائمة كارما 1:54)
- صفحة جديدة #/hr (🧑‍💼) فيها 4 أقسام: ملفات الموظفين (اسم/وظيفة/موبايل/تاريخ تعيين/مرتب أساسي)، الإجازات (نوع: سنوية/مرضية/بدون أجر/أخرى + من/إلى)، مستندات بتواريخ انتهاء (شارة: منتهي 🔴 / باقي ≤30 يوم 🟠 / أخضر)، وكشف مرتبات من ملف Excel/CSV (الاسم/الأساسي/البدلات/الخصومات → الصافي لكل موظف + الإجمالي — بيقرأ على الجهاز بس من غير تخزين).
- 3 جداول جديدة (hr_employees, hr_leave, hr_docs) بسياسات زي المهام (المعتمدون يقرأوا، الكتّاب يضيفوا ويعدلوا ويمسحوا). الصفحة بتتحمّل كسولًا عند فتحها بس.
- اتختبر بحساب تجريبي: إضافة موظف ✓، إجازة ✓، مستند بشارة «باقي 20 يوم» ✓، مرتبات: صفين اتقروا، الصافي 9,000 و9,000 والإجمالي 18,000 ✓.
- التنظيف: كل الصفوف التجريبية اتمسحت (by created_by + الاسم بالظبط)، الحساب اتمسح. الجداول فاضية، profiles=2, auth=2.

## v194 — Warehouses & inventory (المخازن والمخزون)
- New tables wh_warehouses / wh_items / wh_moves (RLS: is_approved select, is_writer write).
- New lazy page #/inventory: warehouses CRUD, items with unit + reorder level, in/out movements; balance = in − out computed on read; 🟠 low-stock badge at/below reorder level; stats row; Arabic + English i18n + explainer keys.

## v195 — Projects center (المشاريع)
- New table prj_projects (RLS: is_approved select, is_writer write).
- New lazy page #/projects: projects with status (active/done/on hold), deadline, budget, note; overdue projects flag red (simple date arithmetic, labelled as such); stats row; mark done / hold / resume; Arabic + English i18n + explainer keys.

## v196 — Purchasing center (المشتريات)
- New table pur_orders (RLS: is_approved select, is_writer write).
- New lazy page #/purchasing: purchase orders with supplier, quantity, unit price and status (ordered/received/cancelled); ordered and received value totals (plain sums, labelled as such); mark received / cancel; Arabic + English i18n + explainer keys.
## v197 — مركز الإدارة: القرارات + الشكاوى والمقترحات (بنود «الأنظمة الإدارية المتقدمة» من قائمة كارما 1:54)
- جدولان جديدان `adm_decisions` و`adm_feedback` بسياسات زي المشتريات/المشاريع (المعتمدون يقرأوا، الكتّاب يضيفوا ويعدلوا ويمسحوا).
- صفحة كسولة جديدة `#/ops` (🏛️ مركز الإدارة) فيها قسمين: سجل القرارات الإدارية (عنوان + المسؤول عن التنفيذ + تفاصيل + تاريخ) بحالات معتمد ✓ / قيد التنفيذ ⏳ / منفذ ✅ بأزرار تحويل، وقسم الشكاوى والمقترحات (نوع شكوى 📣 أو اقتراح 💡 + النص + «من» اختياري) بحالات جديد 🆕 / قيد المراجعة ⏳ / تم الحل ✅.
- صف إحصاءات (عدد القرارات، قرارات مفتوحة، شكاوى مفتوحة، مقترحات مفتوحة) وملاحظة صدق فوق الصفحة إن الحالات بتتغيّر يدويًا من الفريق ومفيش تحليل آلي.
- اتختبر بحساب تجريبي: إضافة قرار ✓، تحويله لقيد التنفيذ ثم منفذ ✓ (عداد القرارات المفتوحة رجع 0)، إضافة شكوى وتحويلها لقيد المراجعة ثم تم الحل ✓، إضافة اقتراح ظهر بشارة 🆕 ✓ (عداد المقترحات المفتوحة = 1).
- التنظيف: الصفوف التجريبية والأنشطة والحساب التجريبي اتمسحوا. القاعدة بعد التنظيف: adm_decisions=0, adm_feedback=0, companies=1, files=0, profiles=2, auth=2, activity=6, notif=206 — زي الأرقام الأصلية.
## v198 — المراسلات الرسمية (بند «إدارة المراسلات الرسمية» من قائمة كارما 1:54)
- جدول جديد `corr_letters` بسياسات زي باقي الجداول (المعتمدون يقرأوا، الكتّاب يضيفوا ويعدلوا ويمسحوا).
- صفحة كسولة جديدة `#/corr` (📨 المراسلات الرسمية): تسجيل خطاب صادر أو وارد برقم القيد والجهة والموضوع وملاحظة اختيارية وتاريخ اليوم تلقائيًا، وحالة مفتوح 📨 / مغلق ✅ بأزرار قفل وإعادة فتح، وصف إحصاءات (الإجمالي / صادر / وارد / مفتوح).
- ملاحظة صدق فوق الصفحة: البيانات بتكتبيها بنفسك، مفيش حاجة بتتولّد أوتوماتيك.
- اتختبر بحساب تجريبي: إضافة خطاب صادر (مصلحة الضرائب) ✓ وخطاب وارد (بنك مصر) ✓، العدادات 2 إجمالي / 1 صادر / 1 وارد / 2 مفتوح ✓، قفل الخطاب الوارد غيّر شارة إلى ✅ مغلق والعداد المفتوح بقى 1 ✓.
- التنظيف: الخطابين والأنشطة والحساب التجريبي اتمسحوا. القاعدة: corr_letters=0, companies=1, files=0, profiles=2, auth=2, activity=6, notif=206 — زي الأرقام الأصلية.
## v199 — الفروع + التأمينات والتراخيص (آخر بنود «الأنظمة الإدارية المتقدمة» من قائمة كارما 1:54)
- جدولان جديدان `br_branches` (اسم/مدينة/عنوان/تليفون/مدير الفرع) و`br_licenses` (اسم/رقم/جهة إصدار/تاريخ انتهاء/ملاحظة) بسياسات زي باقي الجداول.
- صفحة كسولة جديدة `#/branches` (🗺️ الفروع والتراخيص): قسم الفروع بإضافة وحذف، وقسم التأمينات والتراخيص بإضافة وحذف، وصف إحصاءات (عدد الفروع / عدد التأمينات والتراخيص).
- حسب تذكير كارما (ألغت تنبيهات الانتهاء سابقًا): التواريخ بتتسجل وتظهر زي ما هي من غير شارات أو تنبيهات انتهاء، والملاحظة فوق الصفحة بتقول كده صراحة.
- اتختبر بحساب تجريبي: إضافة فرع (فرع أسيوط ببياناته) ✓ وإضافة تأمين طبي برقم وجهة وتاريخ ✓، العدادات 1 فرع / 1 تأمين ✓. (محاولة إضافة أولى للتأمين سجلت مرة زيادة — اتشالت الزيادة في نفس الجلسة والتأكد إن صف واحد باقي قبل التنظيف النهائي.)
- التنظيف: صفوف الفرع والتأمين والأنشطة والحساب التجريبي اتمسحوا. القاعدة: br=0, lic=0, corr=0, companies=1, files=0, profiles=2, auth=2, activity=6, notif=206 — زي الأرقام الأصلية.
## v200 — الحضور والانصراف (بند «تسجيل الحضور والانصراف» من قسم HR في قائمة كارما 1:54)
- جدول جديد `hr_attendance` (موظف/يوم/وقت حضور/وقت انصراف اختياري/ملاحظة) بسياسات زي جداول HR.
- قسم جديد 🕐 الحضور والانصراف جوه صفحة شؤون الموظفين الموجودة `#/hr`: اختيار الموظف من قايمة الموظفين، اليوم (بيملى تلقائيًا بتاريخ النهارده)، وقت الحضور (إجباري)، وقت الانصراف (اختياري)، ملاحظة. عنوان القسم بيظهر عدد السجلات وعدد حضور النهارده. حذف ب🗑.
- اتختبر بحساب تجريبي: إضافة موظف ✓، تسجيل حضور 09:00 وانصراف 17:30 بملاحظة ✓، العداد بقى (1) · النهارده: 1 ✓، السطر بيظهر الاسم والتاريخ والوقتين والملاحظة ✓.
- التنظيف: سجل الحضور والموظف التجريبي والأنشطة والحساب اتمسحوا. القاعدة: att=0, hr_emp=0, companies=1, files=0, profiles=2, auth=2, activity=6, notif=206 — زي الأرقام الأصلية.
## v201 — المدير المالي الافتراضي + محاكاة الشركة (بندان من قسم الذكاء الاصطناعي في قائمة كارما 1:54)
- صفحة كسولة جديدة `#/cfo` (🧭) من غير أي جداول جديدة وصفر كتابة في القاعدة: ملخص محسوب من البيانات المسجلة (قيمة المشتريات المطلوبة/المستلمة، المشاريع الجارية، الأصناف تحت الحد) + قسم «نقاط محتاجة انتباه» بيجمع: مشروع متأخر 🔴، صنف وصل للحد الأدنى 🟠، طلبات شراء لسه ماتسلمتش 🛒.
- قسم «محاكاة الشركة»: المستخدم بيكتب الإيراد والمصروف الشهري وتغيير في الإيراد/المصروف بنسبة % وتكلفة مرة واحدة → بيحسب الربح الحالي وربح السيناريو والفرق.
- ملاحظتا صدق واضحتين: الملخص «جمع ومقارنات بسيطة، مش ذكاء اصطناعي ولا توقعات»، ونتيجة المحاكاة «حساب مباشر من اللي كتبتيه — مش توقع ولا ذكاء اصطناعي».
- اتختبر بحساب تجريبي: مشروع متأخر + صنف برصيد 5 وحد أدنى 10 + طلب شراء 2×500 → الإحصاءات 1,000/0/1/1 ✓، التنبيهات التلاتة ظهروا ✓، المحاكاة: 10,000 إيراد و6,000 مصروف +10%/-5% و500 مرة واحدة → 4,000 حالي و4,200 سيناريو و+200 فرق ✓.
- التنظيف: كل الصفوف التجريبية (pur/wh/prj) والأنشطة والحساب اتمسحوا. القاعدة: pur=0, prj=0, wh=0, companies=1, files=0, profiles=2, auth=2, activity=6, notif=206 — زي الأرقام الأصلية.
## v203 — التحويل بين المخازن + قيمة المخزون + مقارنة أسعار الموردين (بنود من قسمَي المخازن والمشتريات في قائمة كارما 1:54)
- عمود جديد `wh_items.unit_cost` (تكلفة الوحدة، اختياري) بيتحدّث من شاشة إضافة/تعديل الصنف، وإحصائية جديدة «قيمة المخزون» فوق صفحة `#/inventory` بتجمع (الرصيد × التكلفة) لكل الأصناف اللي ليها تكلفة.
- قسم جديد 🔁 «تحويل بين المخازن» في `#/inventory`: اختيار صنف ومخزن وجهة وكمية → حركة خروج من المخزن الأول وحركة دخول للتاني بنفس الكمية، ولو الصنف مش موجود في المخزن التاني بيتعمل تلقائيًا بنفس البيانات. زر التحويل محمي من الضغط المتكرر (بيتعطّل أول ما التحويل يبدأ). ملاحظة صدق فوق القسم بتشرح إن التحويل بيسجّل حركتين.
- قسم جديد ⚖️ «مقارنة أسعار الموردين» في `#/purchasing`: مقارنة محسوبة من طلبات الشراء المسجلة — أرخص وأغلى والمتوسط لكل صنف اتطلب من أكتر من مورد، من غير تقديرات.
- اتختبر بحساب تجريبي: مخزنان + صنف بتكلفة 20 ورصيد 100 → قيمة المخزون 2,000 ✓، تحويل 30 من أ إلى ب → صادر 30 / وارد 30 ✓، اختبار ضغط مزدوج على زر التحويل نفّذ عملية واحدة بس ✓، مقارنة الموردين: ورق تصوير (مورد ب 45 / مورد أ 50) → أرخص 45 · أغلى 50 · المتوسط 47.5 ✓.
- التنظيف: المخزنين والصنف والحركات وطلبات الشراء والحساب التجريبي اتمسحوا. القاعدة: pur=0, prj=0, wh=0, whi=0, whm=0, companies=1, files=0, profiles=2, auth=2, activity=6, notif=206 — زي الأرقام الأصلية.
## v204 — معاينة إعادة تنظيم القايمة + متجر الإضافات (اقتراح فقط — القايمة الحقيقية متغيرتش)
- صفحة كسولة جديدة `#/menuprev` (مش مربوطة بأي زرار في القايمة، بتتفتح بلينك مباشر بس): اقتراح تجميع صفحات المنصة في ١٢ مجموعة مفهومة (الرئيسية، الشركات والفروع، الملفات، الحسابات، شؤون الموظفين، المخازن والمشتريات، العملاء والموردين، المشاريع والاجتماعات، المساعد الذكي، التقارير، الأمان والإدارة، الإعدادات والحساب) + اقتراح «متجر الإضافات»: تشغيل/إيقاف أقسام كاملة لكل شركة.
- مكتوب فوق الصفحة صراحة إن دي معاينة بس والقايمة الحالية متغيرتش، وأزرار المتجر مقفولة عمدًا — مفيش أي تغيير لحد ما كارما توافق.
- اتختبر بحساب تجريبي: الصفحة بتفتح وتعرض المجموعات الـ ١٢ والمتجر كاملين بالعربي ✓. من غير أي جداول أو كتابة في القاعدة.
- التنظيف: الأنشطة والحساب التجريبي اتمسحوا. القاعدة: companies=1, files=0, profiles=2, auth=2, activity=6, notif=206 — زي الأرقام الأصلية.
## v206 — القايمة المجمّعة بقت هي القايمة الحقيقية (بموافقة كارما 7:25-7:26)
- صفحة الأقسام بقت بتعرض الصفحات مجمّعة في ١٣ مجموعة بعناوين (نفس مجموعات المعاينة) بدل القايمة الطويلة المسطّحة، والبحث بيفلتر جوه المجموعات وبيخفي المجموعة الفاضية.
- زر تبديل ظاهر فوق الصفحة (🗂️ القايمة القديمة / 🧩 القايمة الجديدة) بيرجّع الشكل القديم فورًا على نفس الجهاز (محفوظ في localStorage)، وكمان فيه ترجيع نظيف بـ git لو طلبت كده.
- كارما جرّبت ووافقت (7:25 «جربها» → 7:26 «عجباني/تم/ثبتها»). متجر الإضافات لسه معاينة بس — ماجاوبتش عليه.
- اتختبر بحساب تجريبي على عرض موبايل 390px: ١٣ مجموعة / ٤٧ كارت ✓، التبديل للقديم ورجوعه ✓، بحث «مخازن» بيظهر مجموعة واحدة وكارت واحد ✓.
- كمان اتصلح خطأ قديم: ملفات assets (اللوجو والأيقونات والبوسترات وفيديوهات الشرح) كانت اتمسحت غلط في نشرة v147 — اترجعت من git في كوميت 951a28d، ووصفة النشر بقت تستثني assets نهائيًا.
- التنظيف: الحساب التجريبي اتمسح. القاعدة: companies=1, files=0, profiles=2, auth=2, activity=6, notif=206 — زي الأرقام الأصلية.
## v207-v209 — تعديلات كارما على القايمة والشريط الجانبي
- v207: اتشال زرار القايمة القديمة/الجديدة من صفحة الأقسام بطلب كارما (7:29 «لا شيل كلمه قايمه قديمه») — القايمة المجمعة بس، والترجيع متاح بـ git لو طلبت.
- v208: اتشالت أيقونة شات الفريق من الشريط الجانبي وشريط الموبايل السفلي بطلب كارما (7:30 — كان بيهنّج عندها). الشات لسه موجود وبيفتح عادي من قايمة الأقسام (مجموعة الإعدادات والحساب).
- v209: كابشن قصير تحت كل أيقونة في الشريط الجانبي على الموبايل بطلب كارما (7:32، زي كابشنز v171) — الاسم بيظهر تحت الأيقونة بخط صغير، عربي/إنجليزي حسب لغة الموقع.
- اتختبر بحساب تجريبي على عرض موبايل 390px: الشريط من غير شات وبـ ٩ أيقونات كلها بكابشن ✓، مفيش زرار قديم/جديد ✓، ١٣ مجموعة ✓، شات الفريق بيفتح من الأقسام ✓.
- التنظيف: الحساب التجريبي اتمسح. القاعدة: companies=1, files=0, profiles=2, auth=2, activity=6, notif=206 — زي الأرقام الأصلية.

## v210-v212 (2026-11-29)
- v210: logout caption shortened to خروج so it never clips on phones.
- v211: phone sidebar 74px -> 60px, scrollable, whole bar always on screen; horizontal wobble fixed (overflow-x:clip).
- v212: new explainer videos replace the old tour — 23 slides each, female voice (Leda) tour.mp4 8m40s and male voice (Umbriel) tour-male.mp4 8m02s; the player already serves the cut matching each user's saved gender; posters refreshed; covers the grouped menu, branches, correspondence, admin center, warehouses+purchasing, CFO and HR attendance.
- Security (not user-facing): HR tables (employees/salary/phone, leave, attendance, docs) RLS read narrowed from "any approved user" to admins only, plus optional per-user hr_access flag (created for a narrower grant, superseded same day). Mohamed Fawzy promoted to co-owner (role=admin) per Karma 8:00; guard_profile_escalation now hard-blocks role/permission/protected changes on protected owner rows through the API (Karma's row), and owner accounts already could not be deleted.

## v216-v217 (2026-11-29) — متجر الإضافات الحقيقي
- بموافقة كارما (8:48 «شغله طالما مش ضار»): المعاينة اتحولت لمتجر شغال على #/store — ٧ حزم (حسابات، شؤون موظفين، مخازن ومشتريات، مشاريع، عقود، تحليلات، مساعد ذكي) بمفاتيح تشغيل/إيقاف حقيقية.
- كل الأقسام شغالة افتراضيًا لكل شركة موجودة (مفيش صفوف = شغال، فمفيش حاجة اختفت من حد).
- جدول جديد public.company_sections (company_id + section + enabled) — قراءة لكل عضو مقبول، كتابة للأدمن بس (RLS)، ومفيش triggers إشعارات عليه.
- الإيقاف بيخبي كروت القسم من صفحة الأقسام فورًا وبيقفل روابطه برسالة لطيفة فيها زرار يرجع للمتجر؛ البيانات نفسها بتفضل محفوظة، والتشغيل بيرجع كل حاجة زي ما كانت.
- المتجر للأدمن بس؛ رابطه في مجموعة الإعدادات والحساب، وراوت المعاينة القديم #/menuprev بيحوّل عليه.
- اتختبر بحساب تجريبي (اتمسح): دورة كاملة قفل/فتح حزمة العقود ✓، 48→47→48 كارت ✓، القاعدة رجعت profiles=2, auth=2, activity=6, notif=206, company_sections=0 ✓.
- v217: شبكة كروت المتجر اتظبطت (كروت عريضة 260px+ بدل الأعمدة الضيقة).
