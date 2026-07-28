# API overview

Interactive schema: `GET /api/openapi`

## Auth

Better Auth endpoints are mounted at `/api/auth/*` (email/password).

Session cookies are required for protected REST routes.

## Resources

| Method | Path | Description |
| --- | --- | --- |
| GET | /api/health | Health checks |
| GET/POST | /api/projects | List / create |
| GET/PATCH/DELETE | /api/projects/:id | Project CRUD |
| POST | /api/upload | Multipart asset upload |
| POST | /api/projects/:id/analyze | Queue music analysis |
| POST | /api/projects/:id/story | Queue storyboard |
| POST | /api/projects/:id/generate | Queue generation |
| POST | /api/projects/:id/merge | Queue FFmpeg merge |
| GET/PATCH/POST/DELETE | /api/projects/:id/scenes/:sceneId | Scene ops |
| POST | /api/projects/:id/editor | Autosave / undo / redo / snapshot |
| GET/POST | /api/characters | Character library |
| GET | /api/assets | Asset library |
| GET/POST | /api/payments | Credit packs / checkout |
| POST | /api/webhooks/stripe | Stripe webhooks |
| POST | /api/webhooks/provider | Provider callbacks |
| GET | /api/admin/* | Admin analytics & ops |
