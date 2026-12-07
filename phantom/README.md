# PHANTOM · Learning OS

**Think deeper. Learn faster. Become capable.**

A functional first release of PHANTOM, with KOJI as its configurable educational AI. This application is isolated in `phantom/`; the parent txtai Python library is unchanged.

> **Delivery status:** Working, persistent local application with 24 navigable modules, not a complete implementation of every requirement in the master specification. Supabase and OpenAI integration code is present, but neither service was configured or live-tested in this environment. This is not yet a production-certified educational platform. See the scope and test sections below.

## 1. Run the application

Requires **Node.js 22.13+** (Node 22.22 tested) and npm. Node's built-in SQLite API is used for the local demo.

```sh
cd phantom
npm ci
cp .env.example .env.local   # optional for the local demo
npm run dev -- --port 3000
```

Open `http://localhost:3000`. The server binds to `0.0.0.0`, including for proxied previews. No external fonts, image hosts, accounts, AI keys, or Python model downloads are needed to use the local learning tools.

Production build:

```sh
npm run typecheck
npm run build
npm run start -- --port 3000
```

**Do not run `next dev` and `next build` against the same `.next` directory simultaneously.** Stop the development server before building.

## 2. Architecture

```text
app/
  layout.tsx, page.tsx, globals.css  Responsive application shell/design system
  error.tsx, loading.tsx, not-found.tsx
  api/[...path]/route.ts           Validated, authorized server-side workflows
components/
  phantom.tsx                     Navigation, workspace state, speech orchestration
  shared.tsx                      UI primitives, modal accessibility, microphone
  dashboard.tsx                   Real-record summaries and next steps
  brand.tsx                       Original PHANTOM insignia and KOJI portrait
  learning.tsx                    Assessments, reading, reasoning
  academy.tsx                     Practical timeline, checkpoints, import and media
  cube-solver.tsx                 Real local 3×3 input, verification and move guidance
  focus.tsx                       Work/break UI and app-wide timer coordinator
  tutor.tsx                       Streaming KOJI + persistent conversation history
  knowledge.tsx                   Notes, document extraction, flashcards/reviews
  productivity.tsx                Planner, goals, habits and reflections
  analytics.tsx                   Activity, assessment evidence, mastery, recall
  system.tsx                      Profile, settings, authentication UI, voice studio
  modals.tsx                      Resource editors, global search, onboarding
lib/
  store.ts                        Ownership-scoped SQLite / Supabase repository
  domain.ts                       Validation, grading, scheduling, mastery, retrieval
  courses.ts, practical-course.ts Course schemas, safe media, authored practical path
  focus.ts                        Pure, tested work/break state machine
  seed.ts                         Clearly labeled sample learning materials
supabase/migrations/001_foundation.sql
public/                           PWA manifest, privacy-safe service worker, icon
public/cube-worker.js              Bounded, isolated local solver worker
public/vendor/cubejs/              MIT-licensed standalone cubejs 1.3.2 model/solver
public/audio/koji-welcome.mp3      Selected, AI-generated masculine voice introduction
public/art/phantom-hero.jpg        Original AI-generated hooded PHANTOM banner
tests/                            Domain, HTTP integration, browser workflow tests
```

**Frontend:** Next.js 16, React 19, TypeScript, Lucide icons, custom responsive CSS design system. Purple/dark visual language, collapsible desktop navigation, mobile drawer and bottom navigation, keyboard search, reduced-motion support, dialog focus containment, error boundary, loading/empty/error states.

**Reference-led appearance:** Black/violet desktop command center with a hooded PHANTOM banner, original SVG insignia and KOJI companion portrait, rounded panels, compact objective/course cards and floating mobile navigation. The daily ring measures completed eligible objectives, not mastery. The seven-day chart groups completed focus sessions by their local completion date and excludes rest. Empty accounts show zero activity; no sample streaks or fabricated achievement percentages are added. The focus screen uses the real timer's phase/progress arc, completed-interval dots and a mobile start control above the navigation. Artwork is served locally; no third-party image request is made.

**Backend:** Next.js Node route handlers. All private reads and writes pass through the repository. No browser API keys. Validation uses Zod; scoring, timer timestamps, and review scheduling are computed server-side. Writes are pessimistic: the UI refreshes after server success rather than presenting unsaved success or needing optimistic rollback.

**Local mode:** SQLite/WAL on a persistent disk, opaque high-entropy HTTP-only session cookie, hashed session tokens, prepared statements, explicit ownership predicates. This is a private **demo session, not verified authentication**. Clearing/expiring the cookie creates a new workspace. Local demo data cannot follow you to another browser/device. Sessions expire after 30 days.

**Cloud mode:** Supabase Auth with server cookie handling and `getUser()` checks; PostgreSQL with RLS; server-only service role for workflow-verified evidence. Switching from demo to cloud does not migrate or mix records automatically.

**AI:** OpenAI SDK on the server. NDJSON streaming transport. Up to 16 recent conversation messages with a 24,000-character history budget, at most five retrieved authorized sources and up to three explicit current-message attachments, bounded source lengths, selected teaching mode/subject, preferences, recent assessment gaps and evidence-based adaptation instructions. No fake response fallback, web-search claims or invented source verification.

**Relationship to txtai:** PHANTOM currently uses bounded lexical relevance retrieval, not the parent library's embeddings engine. No txtai model is downloaded or claimed to be running. A vector retrieval adapter is a future integration.

## 3. Implemented features

### Workspace and identity

- Persistent, isolated local demo workspaces with labeled sample materials and **zero fabricated achievements**.
- Supabase registration, login, logout, email-verification callback, password recovery, password update, protected private API access, profile/preferences code. These require credentials and remain unverified against a live provider.
- Editable learning objectives, interests, difficulties, teaching approach, academic context, daily study time and personal development goals.
- Global search across currently loaded private courses, notes, documents, flashcards, goals, tasks, habits, memory and conversations; filters and keyboard result navigation.
- Data export, confirmed resource deletion, supported learning-history reset and whole-workspace resource erasure.

### Learning and assessment

- Create/edit/delete/archive/restore courses; add and edit lessons, descriptions, objectives, difficulty and subjects.
- Persistent current course/lesson resume and a step-by-step timeline. Each lesson can include an outcome, duration, an actual task, a video, source transcript, and an authoritative multiple-choice checkpoint. A wrong checkpoint does not complete a step; editing its definition invalidates stale correctness evidence. Recording practice remains **self-reported activity**, not physical verification or independent mastery.
- Outcome-first AI course instructions: useful actions and setup before optional theory; no unrelated history, invented video links or claims to have watched a URL.
- Full-course copy/import as validated JSON. Media, tasks and checkpoints survive round trips and the legacy lesson editor.
- Authored, non-AI Rubik’s cube practical starter, available to existing workspaces through **Academy → Start cube course**. No silent data migration or fake AI generation.
- A real local 3×3 solver: manually enter center-relative stickers; reject impossible color counts, cubie combinations, flips, twists and parity; compute in a terminable 30-second browser worker; verify the solution by simulation; follow one move at a time or listen to turn instructions; save the solution to notes. The physical cube is **not** observed or verified. This is two-phase guided solving, not an AI response, camera scan or a memorization-friendly beginner method. Practice examples remain explicitly labeled even after saving/reloading. Vendored standalone cubejs 1.3.2 is MIT-licensed and attributed; its legacy npm CLI dependency is not installed.
- Four authored three-question assessments: algebra, biology, reading comprehension and practical reasoning.
- Authoritative server-side answer validation and scoring; detailed explanations; persisted attempts and result review.
- Evidence-based mastery states. Completing a lesson never grants mastery. Multiple-choice application evidence is labeled `application_choice`, not independent application. The final **Mastered** state requires independently verified application plus recall, understanding and evidence on at least three days; this release cannot yet collect independent-application evidence, so its multiple-choice tests alone cannot award Mastered.
- Reading workspace, passage import from saved documents, summary/reflection capture and optional KOJI discussion.
- Five thinking-skill paths with real AI prompts and a locally scored reasoning assessment. This is not an IQ test.
- AI course and flashcard generation with response-schema validation when OpenAI is configured.

### Knowledge and memory

- Note/document CRUD, title/content/tag search, archiving/restoration, source authorization controls.
- Note editor supports plain text and basic Markdown heading rendering. It is **not** a full rich-text editor.
- Text/PDF/Markdown/CSV uploads, 5 MB file limit, 350,000-character extracted-text limit. PDF text extraction uses `pdf-parse`.
- Only extracted text is retained in the database; original binary files are not stored.
- Custom flashcards/deck names, reveal-before-rating, shuffled practice, due review sessions, edit/delete, persistent SM-2-style intervals, ease adjustment and history.
- Rating again schedules 10 minutes; hard shortens growth; good uses the current ease; easy increases the interval. Interval/ease are stored per card. There is no scheduler-configuration UI yet.
- Self-rated recall is labeled as such and is not treated as verified retention or independent mastery.
- User-visible editable/deletable learning memory and personalization opt-out. Opt-out prevents preference personalization and excludes learning memory from AI context; explicitly authorized source context remains separately opt-in per conversation.

### KOJI and voice

- Persistent conversation CRUD/history/search, subject and remembered teaching-mode selection (including Practical how-to), source-context toggle, copy/save explanations, practice prompts, streamed text and retry-preserved questions.
- Attach up to three text/PDF documents directly in chat. Their owned extracted text is included only when the message is sent; the documents are retained in the vault. Explicit current-message attachments are separate from the global source-authorization toggle. Current-message attachments are not automatically re-retrieved on later turns.
- Optional send-after-dictation; otherwise dictated text stays editable. Preference changes provide immediate feedback and roll back on failed saves. Icon buttons use `type=button` so microphone/attachment clicks cannot accidentally submit chat. Incomplete streams require a completion marker and are not silently treated as successful full responses.
- Missing API configuration produces a specific error rather than a fabricated answer.
- Real selected AI-voice introduction included. Calm masculine voice chosen during this build.
- Live server TTS with a low, restrained, nearly monotone delivery instruction, configurable voice/model and MP3 download when configured.
- Browser TTS fallback, installed-voice selection, pitch/rate settings, speech stop control, optional automatic spoken answers. Text always stays available.
- Browser microphone transcription with feature detection and permission/error handling. Browser speech recognition may send audio to the browser vendor's service; it is not an offline guarantee.
- The recorded introduction, OpenAI TTS and the operating-system fallback are **different voices**. Custom-voice cloning/streaming with the auditioned identity is not configured or promised.
- Actual token usage records for successful chat/content-generation calls; no invented costs.

### Productivity and reporting

- Persistent objectives: create/edit/delete/complete, estimated duration and date.
- Goals: CRUD, targets, units, deadlines, progress and archive action.
- Daily habit check-ins and history counts; no punitive missed-day streaks.
- Weekly reflection creation/history/deletion.
- Focus sessions: configurable work/break durations, an optional owned daily objective, start/pause/resume/finish/cancel, distraction logging and history. Work can transition automatically into a break; starting the next work interval always requires confirmation.
- Timer computes from server deadlines, a client/server clock offset and saved paused time. A global coordinator keeps the timer available across pages and catches up expired work to the original break deadline when a tab wakes. Break time is excluded from learning minutes. Compare-and-set updates prevent concurrent tabs from silently overwriting timer state. Completed reports use accumulated work seconds only; cancelled sessions do not count.
- Dashboard and report metrics derive from database records: completed focus minutes, explored lessons, question accuracy, subject evidence, due reviews, daily objectives and self-rated recall.
- Analytics date range filters; weekly activity chart; assessment history; no placeholder performance series.
- Real in-app reminders derived from due cards, scheduled tasks and goal deadlines, with a functioning pause preference.
- PWA manifest/icon, service worker with an offline reconnect page. **Private data and API responses are deliberately not cached.** Offline editing/sync is not supported.

## 4. Database schema and setup

### Actual schema (implemented)

This release uses a **hybrid resource schema**, not the fully normalized 40+ table schema in the master specification. Course lessons, card reviews and module metadata are JSON payloads. That trade-off is explicit; do not describe the full normalized target as complete.

| Table | Purpose |
|---|---|
| `profiles` | User identity FK (Supabase `auth.users` in cloud); creation timestamp |
| `resources` | UUID PK, owning user FK, constrained resource kind, title, JSON(B) payload, creation/update timestamps |
| `sessions` | Local-only hashed opaque token, profile FK, expiration |
| `rate_limits` | Per-user/per-bucket counts and expiration; protected RPC in cloud |

Resource kinds: `courses`, `notes`, `documents`, `flashcards`, `tasks`, `goals`, `habits`, `habit_entries`, `focus_sessions`, `conversations`, `messages`, `assessment_attempts`, `learning_memory`, `ai_usage_records`, `reflections`, `preferences`, `lesson_progress`.

Indexes cover owner/kind/update time and unique lesson progress, daily habit check-ins, preferences and active focus sessions. The cloud migration also includes JSON/full-text indexes. Deletion workflows remove owned conversation messages and course lesson-progress records. JSON references are not full relational foreign keys, so the schema does not yet have every cross-module cascade of the requested normalized design.

### SQLite

Automatically initialized at `.data/phantom.sqlite`. Set `PHANTOM_DATA_DIR` to a private persistent disk. Database files, cookies, screenshots, dependencies and build output are ignored by Git. Back up SQLite with its WAL-aware backup mechanism; do not copy only the database during active writes.

### Supabase

1. Create a Supabase project.
2. Apply `supabase/migrations/001_foundation.sql` once using the SQL editor or Supabase migrations. It creates tables, a profile trigger, indexes, RLS policies and the bounded rate-limit RPC.
3. Configure email authentication/confirmation and your SMTP provider as appropriate.
4. Add `https://your-domain/api/auth/callback` and the recovery variant to the Auth redirect allowlist. Set your Auth site URL and canonical `APP_URL`.
5. Set the Supabase URL, anon/publishable-compatible key and server service-role key in the environment.
6. Restart. Cloud mode requires sign-in and starts users with an empty workspace. Import explicitly labeled demo content only through Help in an empty workspace.
7. Test signup, email confirmation, login, recovery, refresh-token renewal, logout and a second account's isolation in your own project before deployment.

**Service-role handling:** It is used only for server-derived evidence records after `getUser()` verifies identity. The repository always supplies/filters the authenticated user ID. Direct authenticated-client writes to assessments, progress, focus sessions, habit entries, messages and usage records are denied by RLS; normal user resources remain owner-scoped. Never prefix the service key with `NEXT_PUBLIC_`.

## 5. Environment / external integrations

Copy `.env.example` to `.env.local`. Keep real credentials out of Git.

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL; optional as a pair for demo |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public anon key; RLS required |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only**; required for verified workflows in cloud mode |
| `OPENAI_API_KEY` | **Server only**; real KOJI, generation, speech |
| `OPENAI_MODEL` | Defaults to `gpt-4.1-mini` |
| `OPENAI_TTS_MODEL` | Defaults to `gpt-4o-mini-tts`; must support speech instructions |
| `OPENAI_TTS_VOICE` | Defaults to `onyx` |
| `APP_URL` | Canonical origin for verification/recovery redirects |
| `COOKIE_SECURE` | Set `true` on an HTTPS deployment |
| `PHANTOM_DATA_DIR` | Local-only private persistent disk path |

No credentials were supplied or stored during the build. Configured status means **a key is present**, not that a provider call has succeeded. Live TTS/language model billing and provider data retention apply. This sandbox's outbound network restrictions also prevent calling OpenAI/Supabase even if arbitrary hosts are entered; deploy in an environment that can reach the services.

### Enable real KOJI responses and live voice

1. Use an OpenAI API project with billing/credit and permission to use the configured text and speech models. A ChatGPT subscription does not itself provide API credit.
2. On your own computer/server, create `phantom/.env.local` from `.env.example`; on a managed host use its **server environment/secrets** settings. Set `OPENAI_API_KEY` privately. Never paste it into chat, commit it, or use a `NEXT_PUBLIC_` variable for it.
3. Keep the default `OPENAI_MODEL=gpt-4.1-mini`, `OPENAI_TTS_MODEL=gpt-4o-mini-tts`, and `OPENAI_TTS_VOICE=onyx`, or choose supported models available to your project. The live voice is instructed to be deep, restrained, slow and almost monotone; it is not a clone of the selected recorded introduction.
4. Restart the server after changing secrets. For a deployed production build, rebuild/redeploy as required by your host. The server must have outbound HTTPS access to the API provider; this Arena sandbox currently cannot reach OpenAI. A key alone cannot remove that network restriction.
5. Open **KOJI AI Tutor**, send a real question and verify a complete response. Enable **spoken replies** using the speaker control (or **Speak KOJI’s replies** in Voice studio). The microphone provides optional browser-supported dictation and requires microphone permission; typing always remains available. Browser speech fallback is not the AI reasoning service.
6. Try “Teach me to make a budget, one step at a time.” The configured instructions guide one demonstration/attempt/feedback loop and await the learner’s result before advancing. Rubik’s cube teaching is just one example. These are provider instructions, not a claim that live pedagogical quality has been verified here.

Supabase is **not required to turn on chat or voice** in a persistent local Node deployment. It is the separate account/database service needed for authenticated cross-device sync and ephemeral/serverless deployments. Provider usage is billed separately. Validate real text and speech requests before calling the integration connected.

### Reverse-proxy timer fix

A reproduced preview request with an external Origin and an internal Host previously returned HTTP 401 before it could start the timer. Write-origin validation now accepts the explicit canonical `APP_URL` and the exact current Arena preview origin derived from server-provided sandbox identity. Other preview hosts and spoofed forwarded-host headers do not gain authorization. Set `APP_URL` to the public HTTPS origin on non-Arena deployments. Timer failures also remain visible inline rather than only in a toast. Session ownership checks still apply.

## 6. Deployment

### Persistent Node host / container

- Use Node 22.13+; run `npm ci`, `npm run build`, then `npm run start -- --port 3000`.
- Bind/proxy HTTPS to the provided `0.0.0.0` listener. Set canonical `APP_URL` and `COOKIE_SECURE=true`.
- Local demo requires a private persistent mounted disk. It is not a substitute for real account authentication or suitable for sensitive educational records.
- With cloud credentials, use Supabase and run the migration first.

### Vercel

- Set project root to `phantom`, framework Next.js, supported Node 22+ runtime.
- Configure Supabase and OpenAI environment variables and run the migration **before** enabling users.
- Do **not** use SQLite demo mode on an ephemeral/read-only serverless filesystem. The Vercel deployment must use Supabase.
- Verify function streaming duration, TTS latency, and request upload limits for your plan. The hosting platform may impose a lower body limit than this app's 5 MB upload limit.
- Use managed backups, provider spend caps, monitoring and per-user quotas before public launch.

## 7. Testing

```sh
npm run typecheck
npm run build
npm run start -- --port 3000  # separate terminal, keep running
npm test
npm run test:browser
npm run test:practical
npm run test:preview          # Arena proxy-header reproduction and timer error/retry
npm run test:design           # identity, saved ring updates, honest charts, 320–1440px
npm run test:cycle            # actual one-minute work + one-minute break (~2 minutes)
```

`TEST_URL` can point at a different running local-demo instance. Tests create isolated throwaway demo sessions and must not be aimed at a real populated cloud production environment. Domain, course, timer and worker tests can run with `npm run test:unit` without a server.

**Executed here:**

- TypeScript: passed.
- Optimized Next.js production build: passed.
- `npm audit` (including development dependencies): zero reported vulnerabilities at verification time. Dependencies were upgraded after the initial audit found outdated Next.js/PostCSS and Zod releases.
- 28 domain/HTTP/worker/origin tests: passed. Coverage includes scoring, required answers, mastery evidence gating, spaced repetition, accurate timestamp timing, retrieval authorization, input validation, note CRUD, persistence across requests, cross-user read/write denial, protected assessment evidence, document validation, source/CSRF checks, explicit unconfigured AI errors, idempotent lesson completion, habit check-ins, practical course import, stale-checkpoint invalidation, concurrent timer changes, phase scheduling, impossible cube rejection and verified solutions for real scrambles.
- Real headless Chromium workflows: passed note creation/search/edit/refresh persistence; real PDF upload and text extraction; actual assessment submission and feedback; flashcard review; timer pause/reload/resume/finish; unconfigured-AI question preservation; mobile layout checks for every module and drawer navigation; no page runtime errors.
- Reference-led design browser suite: original identity assets load, objective ring changes after a real checklist update and survives reload, seven-day chart starts empty, dashboard/focus/academy fit 320/360/390/430/768/1024/1440px, and the mobile timer start control is above the floating navigation. Desktop/mobile screenshots inspected; all-module mobile/tablet overflow checks also passed.
- Database restart persistence checked separately using the same session cookie (foundation release).
- Practical browser suite: wrong/right checkpoint feedback, saved lesson resume, video/transcript persistence and opt-in player loading, clipboard JSON course round trip, real browser-worker solving and move navigation, preserved example labels, chat attachment isolation, practical mode, editable dictation/opt-in auto-send, and mobile practical layouts.
- Voice UI tests use **stubbed speech recognition and synthesis** to verify wiring; that is not a test of real microphone capture or audible voice quality. The selected AI-generated introduction is checked as an actual served audio asset.
- Preview-origin timer regression: a real API start/countdown/pause/reload/resume/finish passes through a simulated reverse proxy that translates request headers. An injected failure remains visible inline and retry works. Foreign Origin requests remain rejected even when forwarded-host is spoofed. This supplements local browser tests; it does not pretend to be a test of the user’s own browser.
- Actual real-time browser cycle: one minute of work → automatic break while on another page → pause/reload/resume break → one-minute break completion → saved exactly 60 work seconds. Work does not silently restart. This test uses real server deadlines, not a shortened production timer or a fake success indicator.

**Not executed:** Supabase registration/login/logout/email recovery/verification, live PostgreSQL migration/RLS enforcement, cross-device cloud sync, OpenAI chat/generation/TTS requests, actual microphone capture, OS speech output, PWA installation or human accessibility audit. Their absence is not counted as a passing test. The cloud integration needs a real credentialed staging project.

## 8. Known limitations / incomplete master-spec requirements

- The requested enterprise-scale product is **not finished**. This is a usable integrated release with explicit boundaries.
- Full normalization into the master specification's individual tables remains to be designed/migrated. Current JSON references are application-validated, not relational FKs.
- No server-side paginated library UI. Initial cloud state is capped at 2,000 requested records (the project's Supabase API row cap may be lower). Search runs across loaded records, not a scalable global index. Configure/extend pagination before large libraries.
- No vector embeddings pipeline, OCR/image understanding, web browsing, original-file storage or Supabase Storage bucket integration.
- Chat supports extracted text from attached PDFs, not image interpretation or direct binary multimodal model input. No external-source or video-content verification. Video embedding contacts the user-selected host only after opt-in; transcripts must be pasted explicitly.
- No sophisticated module nesting/reordering, collaborative editing, rich-text editor, first-class folder/collection/tag relationship management, linked-note graph, milestone editor, bookmark manager, vocabulary dictionary, custom assessment authoring or mathematical symbolic validator.
- Assessments are four authored multiple-choice diagnostics. Free-form answers, partial-credit reasoning grading and genuinely verified independent application are not implemented. AI discussion is not authoritative grading.
- Adaptive behavior uses explicit mastery rules and AI teaching instructions based on recent evidence. It is not a validated psychometric model and does not measure intelligence.
- No automatic long-term misconception extraction, learning-preference correction from observed behavior, automatically scheduled calendar lessons or fully generated personalized weekly reports. Reports summarize real records.
- Goals may be archived; the archive list/restore UI exists for courses/knowledge, not goals. Habit recurrence is daily only; recurring task rules and milestone CRUD are not implemented.
- Work/break cycles are functional, but no background alarm/push scheduler is provided. Automatic break reconciliation runs while the app is open or when it wakes; it is not a server job that can ring an alarm after closing the browser. The next work interval and final session completion require confirmation.
- In-app reminders only. Email, push, browser notification delivery and scheduled jobs are not configured.
- Account identity self-deletion is not implemented. Resource erasure removes workspace contents, not your Supabase Auth identity. An administrator must handle account deletion requests.
- No offline database/editor, cross-tab real-time sync, import/restore from exported JSON, or autosave of unsent drafts across browser restarts. Failed saves preserve open editor state.
- Rate limits are per workspace/user (local SQLite or cloud RPC), not a full global abuse-prevention system. Auth email flows rely on Supabase's configured rate limits. Configure proxy body limits and public-demo abuse protection before exposing broadly.
- Source prompts receive bounded documents and instructions to treat them as untrusted data, but prompt injection cannot be guaranteed eliminated. Do not grant model tools privileges or send unauthorized sensitive sources.
- JSON data payload typing is intentionally extensible. Concurrent card reviews, habit toggles and lesson writes are not a fully transactional distributed workflow; timer updates use compare-and-set, but unique constraints prevent duplicate progress/active sessions, but conflict retries need expansion for heavy concurrent use.

The complete master specification should be treated as the roadmap. Do not relabel unavailable integrations, untested security properties or unfinished modules as production-complete.
