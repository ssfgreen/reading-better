# Recall — Architecture Plan

> Voice notes → structured knowledge → spaced repetition. Server + web app.

---

## Guiding Principles

1. **Prove the loop first.** Capture → Process → Review is the entire product. Everything else is enhancement.
2. **One deployable unit until it hurts.** Next.js API routes handle server needs until async processing demands a separate worker.
3. **Own your data.** Notes are markdown with YAML frontmatter. The database is the index, not the source of truth for note content.
4. **AI is a pipeline, not a feature.** Whisper transcribes, Claude structures. The pipeline is swappable and testable in isolation.

---

## Phase Overview

| | MVP | V1 | V2 |
|---|---|---|---|
| **Goal** | Prove the core loop | Full-featured web app | Native + multi-platform |
| **Users** | Just you | Early adopters | General availability |
| **Platform** | Web only | Web (PWA) | Web + iOS + Mac |
| **Infra** | Next.js (single unit) | Next.js + job queue | API server + workers + mobile |
| **Data** | PostgreSQL | PostgreSQL + FTS | + iCloud sync + CDN |

---

## MVP — "Does the loop work?"

### What's In

| Epic | Stories Covered | Notes |
|---|---|---|
| Voice Capture | 1.1, 1.3, 1.6, 1.7 | Browser MediaRecorder. No AirPods/Siri. |
| Processing | 2.1, 2.2, 2.3, 2.6, 2.7, 2.9 | Synchronous. Whisper API + Claude API. |
| Note Vault | 3.3, 3.4, 3.6 | List view, basic search, read/edit. |
| Spaced Repetition | 4.1, 4.2, 4.3, 4.5 | SM-2 algorithm. Cards due + review flow. |

### What's Out

- No source tagging/metadata (1.4, 1.5)
- No suggested tags/links (2.4, 2.5)
- No graph view (3.5)
- No markdown export (3.8)
- No TTS (Epic 5)
- No podcast integration (Epic 6)
- No daily dashboard beyond card count (Epic 7)
- No mobile app

### Architecture

```
recall/
├── web/                          # Next.js app (UI + API)
│   ├── src/
│   │   ├── app/
│   │   │   ├── (auth)/
│   │   │   │   ├── login/
│   │   │   │   └── register/
│   │   │   ├── dashboard/        # Home — cards due count, record button
│   │   │   ├── inbox/            # Pending notes to review/approve
│   │   │   ├── vault/            # All approved notes
│   │   │   ├── review/           # Spaced repetition session
│   │   │   └── api/
│   │   │       ├── auth/
│   │   │       ├── voice/
│   │   │       │   └── transcribe/   # Upload audio → Whisper → transcript
│   │   │       ├── notes/
│   │   │       │   ├── process/      # Transcript → Claude → note + cards
│   │   │       │   └── [id]/         # CRUD
│   │   │       └── cards/
│   │   │           ├── due/          # GET cards due today
│   │   │           └── review/       # POST rating → SM-2 update
│   │   ├── components/
│   │   │   ├── voice-recorder.tsx    # MediaRecorder + live waveform
│   │   │   ├── transcript-view.tsx   # Shows live/final transcript
│   │   │   ├── note-editor.tsx       # Edit processed note before saving
│   │   │   ├── card-reviewer.tsx     # Flip card, rate recall
│   │   │   └── ui/                   # Shared primitives
│   │   ├── lib/
│   │   │   ├── ai/
│   │   │   │   ├── transcribe.ts     # Whisper API client
│   │   │   │   └── process-note.ts   # Claude prompt + parsing
│   │   │   ├── sr/
│   │   │   │   └── sm2.ts            # SM-2 algorithm (pure function)
│   │   │   ├── db.ts                 # Prisma client
│   │   │   └── auth.ts              # Auth helpers
│   │   └── hooks/
│   │       ├── use-recorder.ts       # MediaRecorder hook
│   │       └── use-review-session.ts # Review session state
│   ├── prisma/
│   │   └── schema.prisma
│   ├── package.json
│   └── tsconfig.json
└── ARCHITECTURE.md
```

### Data Model (MVP)

```
User
  id            String    @id @default(cuid())
  email         String    @unique
  password_hash String
  created_at    DateTime  @default(now())

VoiceRecording
  id            String    @id @default(cuid())
  user_id       String
  audio_url     String              # Local file path or object storage URL
  duration_sec  Int
  created_at    DateTime  @default(now())

Note
  id              String    @id @default(cuid())
  user_id         String
  recording_id    String?            # Links back to voice recording
  title           String
  content_md      String             # Processed markdown content
  raw_transcript  String             # Original transcript, always preserved
  status          NoteStatus         # INBOX | VAULT | ARCHIVED
  created_at      DateTime  @default(now())
  updated_at      DateTime  @updatedAt

Card
  id              String    @id @default(cuid())
  note_id         String
  question        String
  answer          String
  ease_factor     Float     @default(2.5)
  interval_days   Int       @default(0)
  repetitions     Int       @default(0)
  next_review     DateTime  @default(now())
  created_at      DateTime  @default(now())

ReviewLog
  id              String    @id @default(cuid())
  card_id         String
  user_id         String
  rating          Int                # 0=Again, 1=Hard, 2=Good, 3=Easy
  reviewed_at     DateTime  @default(now())
```

### Tech Stack (MVP)

| Concern | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router) | Already using it. API routes = no separate server. |
| Database | PostgreSQL | Relational data, good FTS later, Vercel Postgres or Supabase. |
| ORM | Prisma | Type-safe, migrations, introspection. |
| Auth | NextAuth.js (Auth.js) | Simple email/password to start. |
| Transcription | OpenAI Whisper API | Best accuracy. ~$0.006/min. |
| LLM | Claude API (Anthropic) | Already a dependency. Best for structured output. |
| Audio storage | Local filesystem / S3 | Upload to presigned URL, reference in DB. |
| Styling | Tailwind + Radix | Already using both in parent project. |
| Testing | Vitest + Testing Library | Already configured in parent project. |

### MVP Request Flow

```
User taps record
  → MediaRecorder captures audio (browser)
  → User taps stop
  → Audio blob uploaded to POST /api/voice/transcribe
    → Server saves audio file (S3 or local)
    → Server calls Whisper API → transcript
    → Returns { recording_id, transcript }
  → Client shows transcript, user taps "Process"
  → POST /api/notes/process { recording_id, transcript }
    → Server calls Claude API with transcript
    → Claude returns { title, content_md, cards[] }
    → Server creates Note (status=INBOX) + Card rows
    → Returns processed note
  → User lands in Inbox, sees processed note
  → User edits if needed, taps "Approve"
  → PATCH /api/notes/{id} { status: VAULT }
  → Cards become available in review queue

User opens Review
  → GET /api/cards/due → cards where next_review <= now
  → User flips card, rates recall
  → POST /api/cards/review { card_id, rating }
    → Server runs SM-2, updates ease/interval/next_review
    → Logs to ReviewLog
```

---

## V1 — "Make it good"

### What's Added

| Epic | Stories Added | Notes |
|---|---|---|
| Voice Capture | 1.4, 1.5 | Source type picker, metadata fields. |
| Processing | 2.3, 2.4, 2.5, 2.8 | Tags, wiki-links, re-process. |
| Note Vault | 3.1, 3.5, 3.7, 3.8, 3.9 | YAML frontmatter, graph view, manual notes, Obsidian export, source view. |
| Spaced Repetition | 4.4, 4.6, 4.7, 4.8, 4.9 | Source link, daily limit, edit cards, stats, retirement. |
| Audio | 5.1, 5.2, 5.3 | TTS read-aloud, original audio playback. |
| Daily Loop | 7.1, 7.3, 7.5 | Dashboard, quick review, weekly summary. |

### Architecture Changes

**1. Async processing pipeline**

MVP processes synchronously in API routes. V1 introduces a job queue so users aren't blocked waiting for Whisper + Claude.

```
Upload audio → API route saves recording → enqueues job → returns 202
                                                ↓
                                          Job worker picks up
                                            ├── Whisper API → transcript
                                            ├── Claude API → note + cards
                                            ├── Tag suggestion (against existing tags)
                                            └── Link suggestion (embedding similarity)
                                                ↓
                                          Note appears in Inbox (WebSocket/SSE push)
```

**2. Full-text search**

PostgreSQL `tsvector` + `tsquery` for note search. No external search service needed.

**3. Embedding store for link suggestions**

Store note embeddings (via Claude or OpenAI) in pgvector. When a new note is processed, find nearest neighbors and suggest `[[wiki-links]]`.

**4. Markdown export**

Notes stored with YAML frontmatter. Export = zip of `.md` files. Compatible with Obsidian vault structure.

### Updated Structure

```
recall/
├── web/                          # Next.js app (UI + BFF)
│   ├── src/
│   │   ├── app/
│   │   │   ├── dashboard/        # Full dashboard: due cards, inbox, streak, weekly summary
│   │   │   ├── inbox/
│   │   │   ├── vault/
│   │   │   │   └── graph/        # Note graph visualization
│   │   │   ├── review/
│   │   │   ├── sources/          # Browse by source
│   │   │   └── api/
│   │   │       ├── voice/
│   │   │       ├── notes/
│   │   │       │   ├── process/
│   │   │       │   ├── reprocess/
│   │   │       │   ├── search/
│   │   │       │   └── export/
│   │   │       ├── cards/
│   │   │       ├── tags/
│   │   │       └── stats/
│   │   ├── components/
│   │   │   ├── voice-recorder.tsx
│   │   │   ├── source-picker.tsx     # NEW: source type + metadata
│   │   │   ├── note-editor.tsx
│   │   │   ├── note-graph.tsx        # NEW: d3/force graph
│   │   │   ├── card-reviewer.tsx
│   │   │   ├── stats-dashboard.tsx   # NEW: streak, retention
│   │   │   └── tts-player.tsx        # NEW: text-to-speech
│   │   └── lib/
│   │       ├── ai/
│   │       │   ├── transcribe.ts
│   │       │   ├── process-note.ts
│   │       │   ├── suggest-tags.ts   # NEW
│   │       │   ├── suggest-links.ts  # NEW (embedding similarity)
│   │       │   └── embeddings.ts     # NEW
│   │       ├── sr/
│   │       │   └── sm2.ts
│   │       ├── search.ts             # NEW: PostgreSQL FTS
│   │       ├── export.ts             # NEW: Obsidian-compatible MD export
│   │       └── queue.ts              # NEW: job queue client
│   └── prisma/
│       └── schema.prisma             # + Tags, NoteLinks, Sources, Embeddings
├── worker/                           # NEW: Background job processor
│   ├── src/
│   │   ├── index.ts                  # BullMQ worker entrypoint
│   │   ├── jobs/
│   │   │   ├── transcribe.ts
│   │   │   ├── process-note.ts
│   │   │   ├── generate-embedding.ts
│   │   │   └── suggest-links.ts
│   │   └── lib/                      # Shared AI/DB code (or import from web)
│   └── package.json
├── shared/                           # NEW: shared types + schemas
│   ├── types/
│   │   ├── note.ts
│   │   ├── card.ts
│   │   └── source.ts
│   ├── schemas/                      # Zod schemas for validation
│   └── package.json
└── ARCHITECTURE.md
```

### Additional Data Model (V1)

```
Tag
  id            String    @id @default(cuid())
  user_id       String
  name          String
  @@unique([user_id, name])

NoteTag
  note_id       String
  tag_id        String
  @@id([note_id, tag_id])

NoteLink
  from_note_id  String
  to_note_id    String
  @@id([from_note_id, to_note_id])

Source
  id            String    @id @default(cuid())
  user_id       String
  type          SourceType            # PODCAST | BOOK | ARTICLE | LECTURE | THOUGHT
  title         String
  author        String?
  metadata      Json?                 # Episode number, chapter, URL, etc.

NoteEmbedding
  note_id       String    @id
  embedding     Float[]               # pgvector
  model         String                # Which embedding model was used

-- Note gains:
  source_id     String?
  tags          NoteTag[]
  outgoing_links NoteLink[] @relation("from")
  incoming_links NoteLink[] @relation("to")

-- Card gains:
  retired       Boolean   @default(false)

-- New: UserSettings
  daily_new_card_limit  Int   @default(20)
  review_reminder_time  String?        # "08:00"
```

### V1 Tech Additions

| Concern | Choice | Why |
|---|---|---|
| Job queue | BullMQ + Redis | Reliable, retries, job progress. Hosted Redis (Upstash) for serverless. |
| Embeddings | pgvector extension | Stays in PostgreSQL. No separate vector DB. |
| Graph viz | d3-force or vis-network | Lightweight, runs client-side. |
| TTS | Web Speech API (free) | Browser-native. Upgrade to cloud TTS later if quality matters. |
| Real-time updates | Server-Sent Events | Simpler than WebSocket. Push inbox updates after async processing. |
| Monorepo | npm workspaces | Simple. Turborepo if build caching becomes needed. |

---

## V2 — "Go native"

### What's Added

| Epic | Stories Added | Notes |
|---|---|---|
| Voice Capture | 1.2 | AirPods, Siri Shortcuts (native only). |
| Note Vault | 3.2 | iCloud sync. |
| Audio | 5.4, 5.5 | Voice selection, speed control, playlists. |
| Podcast | 6.1, 6.2, 6.3, 6.4 | Full podcast bookmark flow. |
| Daily Loop | 7.2, 7.4 | Push notifications, evening reflection. |

### Architecture Changes

**1. Dedicated API server**

Extract API from Next.js into a standalone server. The web app becomes a pure frontend that talks to the API. The mobile app uses the same API.

**2. Mobile app**

React Native (Expo) for iOS + Android. Shares types/schemas with web via the `shared` package.

**3. Real-time sync**

WebSocket connection for live updates across devices. Note changes propagate immediately.

**4. Push notifications**

FCM (Android) + APNs (iOS) for morning review reminders.

**5. Audio CDN**

CloudFront or similar for serving audio files to mobile with range requests.

### Updated Structure

```
recall/
├── apps/
│   ├── web/                      # Next.js — frontend only (SSR + client)
│   │   ├── src/
│   │   │   ├── app/
│   │   │   ├── components/
│   │   │   └── lib/              # API client, hooks
│   │   └── package.json
│   ├── mobile/                   # React Native (Expo)
│   │   ├── src/
│   │   │   ├── screens/
│   │   │   ├── components/
│   │   │   ├── native/           # AirPods, Siri, iCloud integrations
│   │   │   └── lib/
│   │   ├── app.json
│   │   └── package.json
│   └── server/                   # Standalone API (Fastify or Hono)
│       ├── src/
│       │   ├── routes/
│       │   ├── services/
│       │   ├── jobs/             # Absorbed from worker/
│       │   ├── ws/               # WebSocket handlers
│       │   └── notifications/    # Push notification service
│       └── package.json
├── packages/
│   ├── shared/                   # Types, schemas, constants
│   ├── db/                       # Prisma client + migrations
│   ├── sr-engine/                # SM-2 algorithm (pure, testable)
│   └── ai-pipeline/              # Transcription + LLM processing
├── infrastructure/
│   ├── docker/
│   │   ├── Dockerfile.server
│   │   ├── Dockerfile.web
│   │   └── docker-compose.yml
│   └── deploy/                   # IaC (Terraform, Pulumi, or platform config)
├── turbo.json
└── ARCHITECTURE.md
```

### V2 Tech Additions

| Concern | Choice | Why |
|---|---|---|
| API server | Hono or Fastify | Lightweight, fast, good TypeScript support. |
| Mobile | Expo (React Native) | Shared JS/TS. Expo modules for native features. |
| Real-time | WebSocket (via server) | Bi-directional. Live sync across devices. |
| Push | expo-notifications + APNs/FCM | Expo simplifies push setup. |
| Audio storage | S3 + CloudFront | CDN delivery for mobile, range request support. |
| iCloud | expo-file-system + iCloud container | iOS native. Markdown files sync as-is. |
| Monorepo | Turborepo | Build caching, task orchestration across apps/packages. |
| Deploy | Docker + Railway/Fly.io | Server needs persistent WebSocket connections. |

---

## Cross-Cutting Concerns

### AI Pipeline (all phases)

```
Audio → Whisper API → Raw Transcript
                          ↓
                    Claude API Prompt:
                    "Given this transcript of a {source_type},
                     produce:
                     1. A title
                     2. A permanent note in clear prose
                     3. 1-3 Q&A flashcards
                     4. Suggested tags (from: {existing_tags})
                     5. Suggested links (from: {similar_note_titles})"
                          ↓
                    Structured JSON output
                          ↓
                    Note (INBOX) + Cards created
```

The prompt evolves per phase:
- **MVP**: Just title + note + cards
- **V1**: Add tags, links, source awareness
- **V2**: Add podcast timestamp context, multi-language support

### SM-2 Algorithm

Pure function, no external dependencies. Same implementation across all phases.

```typescript
type SM2Input = {
  quality: 0 | 1 | 2 | 3;        // Again | Hard | Good | Easy
  repetitions: number;
  ease_factor: number;
  interval_days: number;
};

type SM2Output = {
  repetitions: number;
  ease_factor: number;
  interval_days: number;
  next_review: Date;
};

function sm2(input: SM2Input): SM2Output { ... }
```

### Authentication

- **MVP**: Email/password via NextAuth. Simple.
- **V1**: Add magic link, possibly OAuth (Google).
- **V2**: Add Apple Sign-In (required for iOS App Store).

### Deployment

- **MVP**: Vercel (Next.js) + Vercel Postgres or Supabase. Zero ops.
- **V1**: Vercel + Upstash Redis (BullMQ) + Supabase (Postgres + pgvector). Still mostly managed.
- **V2**: Railway or Fly.io for the API server (WebSocket support). Vercel for web. Expo EAS for mobile builds.

---

## Migration Path

Each phase builds on the previous. No rewrites.

**MVP → V1:**
- Add `worker/` and `shared/` directories
- Install Redis, add BullMQ
- Migrate synchronous API calls to job queue
- Add new DB tables (Tags, Sources, NoteLinks, Embeddings)
- New UI pages (graph, sources, stats)

**V1 → V2:**
- Extract API routes into `apps/server/`
- Web app switches from calling API routes to calling the standalone server
- Add `apps/mobile/` with Expo
- Add WebSocket layer to server
- Add push notification service
- Move to Turborepo for monorepo management

---

## What to Build First (MVP Sprint Plan)

Suggested order to build the MVP, each step producing something testable:

1. **Project scaffolding** — Next.js app in `recall/web/`, Prisma + PostgreSQL, basic auth
2. **Voice recorder component** — MediaRecorder hook, audio blob capture, waveform viz
3. **Transcription endpoint** — Upload audio → Whisper API → return transcript
4. **Processing endpoint** — Transcript → Claude API → structured note + cards
5. **Inbox UI** — See processed notes, edit, approve to vault
6. **Vault UI** — List notes, search, read/edit
7. **Review UI** — Cards due today, flip/rate flow, SM-2 scheduling
8. **Dashboard** — Cards due count, inbox count, record button
