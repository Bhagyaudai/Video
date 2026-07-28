# AI Music Video Studio

Production-ready SaaS for generating complete cinematic AI music videos from a song, character references, and a story brief.

Upload music → detect musical transitions → generate storyboard → render scenes via multi-provider AI → merge with FFmpeg → edit on a timeline.

## Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Framer Motion, Zustand, React Hook Form, Zod, Shadcn-style UI
- **Backend:** Next.js Route Handlers, PostgreSQL, Prisma, Redis, BullMQ
- **Auth:** Better Auth
- **Storage:** Local disk (dev) or S3-compatible (MinIO / AWS / R2)
- **Payments:** Stripe credit packs
- **Video:** FFmpeg merge with fades, cross-dissolves, motion blur, audio sync

## Features

- Dashboard, create project, uploads (music / characters / logo / backgrounds)
- Lyrics + prompt input, story AI, scene editor, storyboard, timeline
- Character library with consistency locks (face, clothes, hijab, hairstyle, accessories, colors, proportions)
- Asset library, project history, downloads, settings
- Music analysis: BPM, beats, chorus/verse/bridge/silence, duration — chapters follow music transitions (not fixed 10s cuts)
- Providers: Google Veo, Runway, Kling, PixVerse, Hailuo, Pika, LTX, Wan + MOCK demo provider
- Queue with retries, webhooks, progress, notifications
- Admin panel: users, credits, jobs, providers, logs, analytics
- Security: rate limiting, Zod validation, CSP, XSS sanitization, prompt sanitization
- OpenAPI at `/api/openapi`
- Docker Compose, GitHub Actions, Vercel-ready

## Quick start

### Prerequisites

- Node.js 20+
- PostgreSQL 16
- Redis 7
- FFmpeg on `PATH`

### Install & run

```bash
cp .env.example .env
npm install --legacy-peer-deps
npx prisma migrate dev
npm run db:seed   # optional demo users
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Optional worker (BullMQ). Dev also runs jobs inline:

```bash
npm run worker
```

### Docker

```bash
docker compose up --build
```

### Seeded accounts (after `npm run db:seed`)

| Email | Password | Role |
| --- | --- | --- |
| admin@amvs.local | Admin123! | ADMIN |
| creator@amvs.local | Creator123! | USER |

## Environment

See `.env.example` for all variables. Important ones:

- `DATABASE_URL` — PostgreSQL
- `REDIS_URL` — Redis / BullMQ
- `BETTER_AUTH_SECRET` — long random secret
- `STORAGE_DRIVER=local|s3` — local `.storage/` or S3-compatible
- Provider API keys (`GOOGLE_VEO_API_KEY`, `RUNWAY_API_KEY`, …) — when unset / `DEMO_MODE=true`, MOCK provider generates real FFmpeg clips so the pipeline stays end-to-end
- Stripe keys for live checkout; without them, credit purchases grant demo credits

## API

- REST under `/api/*`
- OpenAPI JSON: `GET /api/openapi`
- Health: `GET /api/health`

Core flows:

1. `POST /api/projects` — create project  
2. `POST /api/upload` — music / character / logo / background  
3. `POST /api/projects/:id/analyze` — music analysis  
4. `POST /api/projects/:id/story` — story + scenes  
5. `POST /api/projects/:id/generate` — provider generation  
6. `POST /api/projects/:id/merge` — FFmpeg final video  

## Tests

```bash
npm test
npx playwright install chromium
npm run test:e2e
```

## Vercel

1. Import the repo  
2. Set env vars from `.env.example`  
3. Attach Postgres + Redis  
4. Deploy — `vercel.json` is included  

For background jobs on Vercel, run the `worker` process on a persistent host or queue worker service.

## Project layout

```
src/app              # App Router pages + API routes
src/components       # UI, editor, layout
src/lib              # auth, db, queue, music, story, video, security
src/providers        # Veo, Runway, Kling, PixVerse, Hailuo, Pika, LTX, Wan, Mock
src/stores           # Zustand editor store
prisma               # schema + migrations
worker               # BullMQ worker
tests                # unit, integration, Playwright e2e
```

## License

Proprietary — built as a production reference application.
