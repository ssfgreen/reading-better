# Recall — Architecture Plan

> Voice notes → structured knowledge → spaced repetition. Standalone API + web client.

---

## Guiding Principles

1. **Prove the loop first.** Capture → Process → Review is the entire product.
2. **API-first from day one.** Standalone server that any client (web, iOS, Mac) can call. No coupling to a web framework.
3. **Own your data.** Notes are markdown with YAML frontmatter. The database indexes them; it doesn't own them.
4. **TDD everything.** Red → green → refactor. Business logic is pure functions. Routes are thin. Dependencies are injected. Every layer is testable without spinning up infrastructure.
5. **AI is a pipeline, not a feature.** Whisper transcribes, Claude structures. The pipeline is swappable and testable behind interfaces.

---

## Tech Stack

| Concern | Choice | Why |
|---|---|---|
| **Runtime** | Bun | Fast, native TypeScript, built-in test runner, built-in SQLite. One tool replaces Node + tsx + Vitest + esbuild. |
| **Server** | Hono | Lightweight, fast, runs on Bun. `app.request()` lets you test routes without HTTP — perfect for TDD. |
| **Web client** | Vite + React | Pure SPA. No SSR needed when the server owns everything. Fast HMR, minimal config. |
| **Database** | PostgreSQL + Drizzle ORM | Relational data. Drizzle is lightweight, SQL-like, great TypeScript inference. Supports pgvector later. |
| **Auth** | Better Auth or Lucia | Lightweight, framework-agnostic. No NextAuth bloat. Works with any HTTP server. |
| **Transcription** | OpenAI Whisper API | Best accuracy. ~$0.006/min. |
| **LLM** | Claude API (Anthropic) | Best for structured output. |
| **Audio storage** | S3-compatible (Cloudflare R2 or AWS S3) | Presigned upload URLs. Cheap. CDN-ready. |
| **Testing** | `bun test` | Built-in, fast, Jest-compatible API. No extra dependencies. |
| **Monorepo** | Bun workspaces | Native workspace support. No Turborepo needed until V2. |
| **Styling** | Tailwind v4 + Radix | Utility CSS + accessible primitives. |

---

## Phase Overview

| | MVP | V1 | V2 |
|---|---|---|---|
| **Goal** | Prove the core loop | Full-featured web app | Native + multi-platform |
| **Users** | Just you | Early adopters | General availability |
| **Platform** | Web | Web (PWA) | Web + iOS + Mac |
| **Server** | Hono on Bun | + BullMQ worker | + WebSocket, push notifications |
| **Data** | PostgreSQL | + pgvector + FTS | + iCloud sync + CDN |

---

## MVP — "Does the loop work?"

### What's In

| Epic | Stories Covered | Notes |
|---|---|---|
| Voice Capture | 1.1, 1.3, 1.6, 1.7 | Browser MediaRecorder. No AirPods/Siri. |
| Processing | 2.1, 2.2, 2.3, 2.6, 2.7, 2.9 | Synchronous pipeline. Whisper + Claude. |
| Note Vault | 3.3, 3.4, 3.6 | List view, basic search, read/edit. |
| Spaced Repetition | 4.1, 4.2, 4.3, 4.5 | SM-2 algorithm. Cards due + review. |

### What's Out

- Source tagging/metadata (1.4, 1.5)
- Suggested tags/links (2.4, 2.5)
- Graph view (3.5), markdown export (3.8)
- TTS (Epic 5), podcast integration (Epic 6)
- Daily dashboard beyond card count (Epic 7)
- Mobile app

### Project Structure

```
recall/
├── packages/
│   ├── server/                       # Hono API server
│   │   ├── src/
│   │   │   ├── index.ts              # Entrypoint: creates app, starts server
│   │   │   ├── app.ts                # Hono app factory (no side effects — testable)
│   │   │   ├── routes/
│   │   │   │   ├── auth.ts           # POST /auth/register, /auth/login
│   │   │   │   ├── voice.ts          # POST /voice/transcribe
│   │   │   │   ├── notes.ts          # CRUD /notes, POST /notes/process
│   │   │   │   └── cards.ts          # GET /cards/due, POST /cards/review
│   │   │   ├── services/             # Business logic (pure, injectable)
│   │   │   │   ├── transcription.ts  # Interface + Whisper implementation
│   │   │   │   ├── note-processor.ts # Interface + Claude implementation
│   │   │   │   ├── sm2.ts            # Pure function, zero dependencies
│   │   │   │   └── auth.ts           # Password hashing, token generation
│   │   │   ├── db/
│   │   │   │   ├── schema.ts         # Drizzle table definitions
│   │   │   │   ├── migrate.ts        # Migration runner
│   │   │   │   └── index.ts          # DB client factory
│   │   │   └── middleware/
│   │   │       ├── auth.ts           # JWT verification
│   │   │       └── error.ts          # Error handling
│   │   ├── test/
│   │   │   ├── services/
│   │   │   │   ├── sm2.test.ts       # Pure logic — no mocks needed
│   │   │   │   ├── note-processor.test.ts
│   │   │   │   └── transcription.test.ts
│   │   │   ├── routes/
│   │   │   │   ├── voice.test.ts     # app.request() — no HTTP server
│   │   │   │   ├── notes.test.ts
│   │   │   │   └── cards.test.ts
│   │   │   └── helpers/
│   │   │       ├── test-app.ts       # App factory with mocked services
│   │   │       └── fixtures.ts       # Shared test data
│   │   ├── drizzle/                  # Generated migrations
│   │   ├── package.json
│   │   └── tsconfig.json
│   ├── web/                          # Vite + React SPA
│   │   ├── src/
│   │   │   ├── main.tsx
│   │   │   ├── router.tsx            # React Router routes
│   │   │   ├── pages/
│   │   │   │   ├── dashboard.tsx     # Home — cards due count, record button
│   │   │   │   ├── inbox.tsx         # Pending notes to review/approve
│   │   │   │   ├── vault.tsx         # All approved notes
│   │   │   │   ├── note.tsx          # Single note view/edit
│   │   │   │   ├── review.tsx        # Spaced repetition session
│   │   │   │   └── login.tsx
│   │   │   ├── components/
│   │   │   │   ├── voice-recorder.tsx
│   │   │   │   ├── transcript-view.tsx
│   │   │   │   ├── note-editor.tsx
│   │   │   │   ├── card-reviewer.tsx
│   │   │   │   └── ui/
│   │   │   ├── lib/
│   │   │   │   ├── api-client.ts     # Typed fetch wrapper for server API
│   │   │   │   └── auth.ts           # Token storage, auth context
│   │   │   ├── hooks/
│   │   │   │   ├── use-recorder.ts
│   │   │   │   ├── use-review-session.ts
│   │   │   │   └── use-api.ts        # Generic query/mutation hooks
│   │   │   └── test/
│   │   │       ├── components/
│   │   │       └── hooks/
│   │   ├── index.html
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── shared/                       # Shared types + validation
│       ├── src/
│       │   ├── types.ts              # Note, Card, User, etc.
│       │   ├── schemas.ts            # Zod schemas (request/response validation)
│       │   └── constants.ts          # Enums, config values
│       ├── test/
│       │   └── schemas.test.ts       # Schema validation tests
│       ├── package.json
│       └── tsconfig.json
├── package.json                      # Workspace root
├── bunfig.toml
└── ARCHITECTURE.md
```

### TDD Strategy

The architecture is designed for testability at every layer:

**1. Services — pure business logic, no mocks needed**

```typescript
// server/src/services/sm2.ts
export type SM2Input = {
  quality: 0 | 1 | 2 | 3;        // Again | Hard | Good | Easy
  repetitions: number;
  easeFactor: number;
  intervalDays: number;
};

export type SM2Output = {
  repetitions: number;
  easeFactor: number;
  intervalDays: number;
  nextReview: Date;
};

export function sm2(input: SM2Input): SM2Output { ... }

// server/test/services/sm2.test.ts
import { describe, it, expect } from "bun:test";
import { sm2 } from "../../src/services/sm2";

describe("sm2", () => {
  it("resets repetitions on Again rating", () => {
    const result = sm2({ quality: 0, repetitions: 5, easeFactor: 2.5, intervalDays: 30 });
    expect(result.repetitions).toBe(0);
    expect(result.intervalDays).toBe(1);
  });

  it("increases interval on Good rating", () => {
    const result = sm2({ quality: 2, repetitions: 2, easeFactor: 2.5, intervalDays: 6 });
    expect(result.intervalDays).toBe(15);
    expect(result.repetitions).toBe(3);
  });
});
```

**2. Services with dependencies — inject interfaces, mock in tests**

```typescript
// server/src/services/transcription.ts
export interface TranscriptionService {
  transcribe(audio: Blob): Promise<{ text: string }>;
}

export class WhisperTranscription implements TranscriptionService {
  constructor(private apiKey: string) {}
  async transcribe(audio: Blob) { /* calls OpenAI API */ }
}

// server/test/services/transcription.test.ts
// Test the interface contract, mock the HTTP call
```

**3. Routes — test via `app.request()`, no HTTP needed**

```typescript
// server/test/routes/cards.test.ts
import { describe, it, expect } from "bun:test";
import { createApp } from "../helpers/test-app";

describe("GET /cards/due", () => {
  it("returns cards with next_review <= now", async () => {
    const app = createApp({
      // inject mock DB or test DB
    });

    const res = await app.request("/cards/due", {
      headers: { Authorization: "Bearer test-token" },
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.cards).toHaveLength(3);
  });
});
```

**4. Shared schemas — validate at the boundary**

```typescript
// shared/src/schemas.ts
import { z } from "zod";

export const ProcessNoteRequest = z.object({
  recordingId: z.string(),
  transcript: z.string().min(1),
});

export const ReviewCardRequest = z.object({
  cardId: z.string(),
  quality: z.number().int().min(0).max(3),
});

// shared/test/schemas.test.ts — validate edge cases
```

**Test pyramid:**
- **Unit tests (most):** SM-2 logic, note processing, schema validation, auth helpers
- **Integration tests (some):** Route handlers with `app.request()`, DB queries against test database
- **E2E tests (few):** Full flow from record → process → review (web + server together)

### Data Model (MVP)

```typescript
// server/src/db/schema.ts (Drizzle)

export const users = pgTable("users", {
  id:           text("id").primaryKey().$defaultFn(cuid),
  email:        text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt:    timestamp("created_at").defaultNow().notNull(),
});

export const voiceRecordings = pgTable("voice_recordings", {
  id:          text("id").primaryKey().$defaultFn(cuid),
  userId:      text("user_id").references(() => users.id).notNull(),
  audioUrl:    text("audio_url").notNull(),
  durationSec: integer("duration_sec").notNull(),
  createdAt:   timestamp("created_at").defaultNow().notNull(),
});

export const notes = pgTable("notes", {
  id:            text("id").primaryKey().$defaultFn(cuid),
  userId:        text("user_id").references(() => users.id).notNull(),
  recordingId:   text("recording_id").references(() => voiceRecordings.id),
  title:         text("title").notNull(),
  contentMd:     text("content_md").notNull(),
  rawTranscript: text("raw_transcript").notNull(),
  status:        text("status", { enum: ["inbox", "vault", "archived"] }).notNull().default("inbox"),
  createdAt:     timestamp("created_at").defaultNow().notNull(),
  updatedAt:     timestamp("updated_at").defaultNow().notNull(),
});

export const cards = pgTable("cards", {
  id:           text("id").primaryKey().$defaultFn(cuid),
  noteId:       text("note_id").references(() => notes.id).notNull(),
  question:     text("question").notNull(),
  answer:       text("answer").notNull(),
  easeFactor:   doublePrecision("ease_factor").notNull().default(2.5),
  intervalDays: integer("interval_days").notNull().default(0),
  repetitions:  integer("repetitions").notNull().default(0),
  nextReview:   timestamp("next_review").defaultNow().notNull(),
  createdAt:    timestamp("created_at").defaultNow().notNull(),
});

export const reviewLogs = pgTable("review_logs", {
  id:         text("id").primaryKey().$defaultFn(cuid),
  cardId:     text("card_id").references(() => cards.id).notNull(),
  userId:     text("user_id").references(() => users.id).notNull(),
  quality:    integer("quality").notNull(),    // 0=Again, 1=Hard, 2=Good, 3=Easy
  reviewedAt: timestamp("reviewed_at").defaultNow().notNull(),
});
```

### API Endpoints (MVP)

```
Auth
  POST   /auth/register          { email, password } → { token }
  POST   /auth/login             { email, password } → { token }

Voice
  POST   /voice/upload-url       → { uploadUrl, recordingId }  (presigned S3 URL)
  POST   /voice/transcribe       { recordingId } → { transcript }

Notes
  POST   /notes/process          { recordingId, transcript } → { note, cards[] }
  GET    /notes                  → { notes[] }  (filterable by status)
  GET    /notes/:id              → { note }
  PATCH  /notes/:id              { title?, contentMd?, status? } → { note }
  DELETE /notes/:id

Cards
  GET    /cards/due              → { cards[], count }
  POST   /cards/:id/review       { quality } → { card }  (updated schedule)
  PATCH  /cards/:id              { question?, answer? } → { card }

Dashboard
  GET    /dashboard              → { dueCount, inboxCount }
```

### Request Flow (MVP)

```
User taps record
  → MediaRecorder captures audio (browser)
  → User taps stop
  → POST /voice/upload-url → { uploadUrl, recordingId }
  → Client uploads audio blob directly to S3 via presigned URL
  → POST /voice/transcribe { recordingId }
    → Server fetches audio from S3
    → Calls Whisper API → transcript
    → Returns { transcript }
  → Client shows transcript, user taps "Process"
  → POST /notes/process { recordingId, transcript }
    → Server calls Claude API with transcript
    → Claude returns { title, contentMd, cards[] }
    → Server creates Note (status=inbox) + Card rows
    → Returns { note, cards }
  → User lands in Inbox, sees processed note
  → User edits if needed, taps "Approve"
  → PATCH /notes/{id} { status: "vault" }
  → Cards become available in review queue

User opens Review
  → GET /cards/due → { cards }
  → User flips card, rates recall
  → POST /cards/{id}/review { quality: 2 }
    → Server runs SM-2 (pure function), updates card schedule
    → Logs to review_logs
    → Returns updated card
```

### Deployment (MVP)

| Component | Where | Notes |
|---|---|---|
| Server | Railway or Fly.io | Bun runtime. Single process. |
| Web | Vercel or Cloudflare Pages | Static SPA. Zero config. |
| Database | Supabase or Neon | Managed PostgreSQL. Free tier to start. |
| Audio | Cloudflare R2 | S3-compatible. No egress fees. |

---

## V1 — "Make it good"

### What's Added

| Epic | Stories Added | Notes |
|---|---|---|
| Voice Capture | 1.4, 1.5 | Source type picker, metadata fields. |
| Processing | 2.4, 2.5, 2.8 | Suggested tags, wiki-links, re-process. |
| Note Vault | 3.1, 3.5, 3.7, 3.8, 3.9 | YAML frontmatter, graph view, manual notes, Obsidian export, source view. |
| Spaced Repetition | 4.4, 4.6, 4.7, 4.8, 4.9 | Source link, daily limit, edit cards, stats, card retirement. |
| Audio | 5.1, 5.2, 5.3 | TTS read-aloud, original audio playback. |
| Daily Loop | 7.1, 7.3, 7.5 | Dashboard, quick review, weekly summary. |

### Architecture Changes

**1. Async processing pipeline**

MVP processes synchronously. V1 adds a job queue so users aren't blocked.

```
Upload audio → POST /voice/transcribe → enqueues job → returns 202
                                              ↓
                                        BullMQ worker
                                          ├── Whisper API → transcript
                                          ├── Claude API → note + cards
                                          ├── Tag suggestion
                                          └── Link suggestion (embedding similarity)
                                              ↓
                                        Note appears in Inbox (SSE push to client)
```

**2. Full-text search** — PostgreSQL `tsvector` + `tsquery`.

**3. Embeddings for link suggestions** — pgvector. On new note, find nearest neighbors, suggest `[[wiki-links]]`.

**4. Markdown export** — Notes with YAML frontmatter. Export = zip of `.md` files. Obsidian-compatible.

### Structure Changes

```
recall/
├── packages/
│   ├── server/                       # + new routes, services
│   │   ├── src/
│   │   │   ├── routes/
│   │   │   │   ├── ...existing...
│   │   │   │   ├── tags.ts           # NEW
│   │   │   │   ├── sources.ts        # NEW
│   │   │   │   ├── stats.ts          # NEW
│   │   │   │   └── export.ts         # NEW
│   │   │   ├── services/
│   │   │   │   ├── ...existing...
│   │   │   │   ├── embeddings.ts     # NEW: generate + search embeddings
│   │   │   │   ├── tag-suggester.ts  # NEW
│   │   │   │   └── link-suggester.ts # NEW
│   │   │   └── jobs/                 # NEW: BullMQ job handlers
│   │   │       ├── transcribe.ts
│   │   │       ├── process-note.ts
│   │   │       └── generate-embedding.ts
│   ├── web/                          # + new pages, components
│   │   ├── src/
│   │   │   ├── pages/
│   │   │   │   ├── ...existing...
│   │   │   │   ├── graph.tsx         # NEW: note graph visualization
│   │   │   │   ├── sources.tsx       # NEW: browse by source
│   │   │   │   └── stats.tsx         # NEW: review stats
│   │   │   ├── components/
│   │   │   │   ├── ...existing...
│   │   │   │   ├── source-picker.tsx # NEW
│   │   │   │   ├── note-graph.tsx    # NEW: d3-force
│   │   │   │   ├── stats-dashboard.tsx # NEW
│   │   │   │   └── tts-player.tsx    # NEW
│   └── shared/                       # + source types, tag types
```

### Additional Data Model (V1)

```
tags, note_tags, note_links, sources, note_embeddings, user_settings
(see previous version for details — unchanged)
```

### V1 Tech Additions

| Concern | Choice | Why |
|---|---|---|
| Job queue | BullMQ + Redis (Upstash) | Reliable, retries, job progress. |
| Embeddings | pgvector | Stays in PostgreSQL. No separate vector DB. |
| Graph viz | d3-force | Lightweight, client-side. |
| TTS | Web Speech API | Browser-native, free. |
| Real-time | Server-Sent Events | Simpler than WebSocket. Push inbox updates. |

---

## V2 — "Go native"

### What's Added

| Epic | Stories Added | Notes |
|---|---|---|
| Voice Capture | 1.2 | AirPods, Siri Shortcuts (native only). |
| Note Vault | 3.2 | iCloud sync. |
| Audio | 5.4, 5.5 | Voice selection, speed, playlists. |
| Podcast | 6.1–6.4 | Full podcast bookmark flow. |
| Daily Loop | 7.2, 7.4 | Push notifications, evening reflection. |

### Architecture Changes

The server already exists as a standalone API — mobile just plugs in.

**1. Mobile app** — React Native (Expo). Calls the same API.
**2. WebSocket layer** — Real-time sync across devices.
**3. Push notifications** — APNs/FCM for morning reminders.
**4. Turborepo** — Build caching across growing number of packages.

### Structure Changes

```
recall/
├── apps/
│   ├── web/                          # Vite + React (moved from packages/)
│   ├── mobile/                       # NEW: Expo (React Native)
│   │   ├── src/
│   │   │   ├── screens/
│   │   │   ├── components/
│   │   │   └── native/              # AirPods, Siri, iCloud
│   │   └── app.json
│   └── server/                       # Hono (moved from packages/)
│       ├── src/
│       │   ├── ...existing...
│       │   ├── ws/                   # NEW: WebSocket handlers
│       │   └── notifications/        # NEW: push service
├── packages/
│   ├── shared/                       # Types, schemas, constants
│   ├── db/                           # Drizzle schema + migrations (extracted)
│   ├── sr-engine/                    # SM-2 (extracted, shared with mobile offline)
│   └── ai-pipeline/                  # Transcription + LLM (extracted)
├── infrastructure/
│   ├── docker/
│   └── deploy/
├── turbo.json
└── ARCHITECTURE.md
```

### V2 Tech Additions

| Concern | Choice | Why |
|---|---|---|
| Mobile | Expo (React Native) | Shared TS. Expo modules for native APIs. |
| Real-time | WebSocket (via Hono) | Bi-directional. Cross-device sync. |
| Push | expo-notifications + APNs/FCM | Expo simplifies push. |
| Audio CDN | Cloudflare R2 + CDN | Range requests for mobile playback. |
| iCloud | Expo file-system + iCloud container | Markdown files sync as-is. |
| Monorepo | Turborepo | Build caching, task orchestration. |
| Deploy | Docker + Fly.io | Persistent connections for WebSocket. |

---

## Migration Path

Each phase builds on the previous. No rewrites.

**MVP → V1:**
- Add BullMQ + Redis for async processing
- Add new DB tables (tags, sources, note_links, note_embeddings)
- Add SSE endpoint for real-time inbox updates
- New routes, services, pages

**V1 → V2:**
- Move `packages/server` → `apps/server`, `packages/web` → `apps/web`
- Add `apps/mobile/` with Expo
- Extract `sr-engine` and `ai-pipeline` into `packages/` for sharing
- Add WebSocket layer + push notification service
- Switch to Turborepo

The key payoff: **the server never changes shape**. It's the same Hono API from MVP through V2. Mobile just becomes another client calling the same endpoints.

---

## What to Build First (MVP Sprint Plan)

Each step produces something testable. TDD throughout.

1. **Project scaffolding** — Bun workspaces, packages/server + packages/web + packages/shared, Drizzle + PostgreSQL
2. **SM-2 engine** — Pure function, test-first. No infrastructure needed.
3. **Auth** — Register/login endpoints, JWT middleware, tests via `app.request()`
4. **Notes CRUD** — Create, read, update, list, filter by status. Tests against test DB.
5. **Voice recording + transcription** — Upload URL endpoint, Whisper integration, transcription service with interface for mocking
6. **Note processing** — Claude integration behind interface, process transcript → note + cards
7. **Cards + review** — Due cards endpoint, review + SM-2 scheduling, review log
8. **Web: voice recorder** — MediaRecorder hook, upload flow
9. **Web: inbox + vault** — List notes, approve/edit, search
10. **Web: review session** — Flip cards, rate, see progress
11. **Web: dashboard** — Cards due, inbox count, record button
