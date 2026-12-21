# Hope Mission backend (Express API)

The website's server actions and an Express API (`src/backend/`) run the **same** code for every
operation: validation, business rules, stored documents and audit entries live in shared modules
(`src/lib/submissions.ts`, `src/lib/admin/*`, `src/lib/auth/sessions.ts`). Feature switches decide
which path the website uses; **all switches are off**, so the site still runs entirely on server actions.

```
browser ──► Next.js (site + admin pages, server actions) ──► MongoDB "hope_mission"
              │  /api/v1/* rewrite (only when API_URL is set)
              └────────────► Express API (src/backend) ───────► same database
```

- The API is served on the site's own origin through a Next rewrite, so the admin cookie, `Origin`
  checks and `Set-Cookie` work without CORS or cookie-domain settings.
- **Only the Next app creates collections, validators and indexes** (`src/lib/db.ts`, `applyModels`).
  The API never does; at startup it only *reads* the indexes it depends on and refuses to start if one
  is missing or has the wrong expiry.

## Environment variables

Names only — never commit values. `.env` is excluded from Vercel uploads.

| Variable | Next app | Express API | Purpose |
|---|---|---|---|
| `DATABASE_URL` | required | required | MongoDB connection string (database `hope_mission`). |
| `API_URL` | optional | — | Base URL of the API (e.g. `http://localhost:4000`). Enables the `/api/v1/*` rewrite. **Read at build time.** |
| `API_PROXY_SECRET` | needed with API | required (≥ 32 chars) | Same random value in both apps. The Next proxy signs the visitor IP with it; the API uses only signed IPs for rate limits. |
| `ALLOWED_ORIGINS` | — | required | Comma-separated site origins allowed to make POST/PATCH/DELETE requests, e.g. `https://example.org,https://www.example.org`. |
| `PORT` | — | optional (4000) | API port. |
| `NODE_ENV` | set by Next | **set to `production`** | The admin cookie is `Secure` in production (the API also marks it `Secure` for any HTTPS request). |

## Local development (safe: no live database)

`npm test` never reads `DATABASE_URL`: every database test uses an in-memory MongoDB (`tests/test-db.ts`).
For a manual run, use a disposable database too — **do not point a local API at the live cluster**:

```bash
# 1. Disposable database (prints mongodb://127.0.0.1:27999/)
node --input-type=module -e "import { MongoMemoryServer } from 'mongodb-memory-server'; \
  const m = await MongoMemoryServer.create({ instance: { ip: '127.0.0.1', port: 27999 } }); \
  console.log(m.getUri()); setInterval(() => {}, 1e9);"

# 2. Next app (build: API_URL is baked into the rewrite). Values set here override .env.
export DATABASE_URL=mongodb://127.0.0.1:27999/ API_URL=http://127.0.0.1:4000 API_PROXY_SECRET=<32+ random chars>
npm run build && npx next start -p 3100
curl -s localhost:3100/admin/login > /dev/null   # first request creates collections and indexes

# 3. API (after step 2, so its index check passes)
DATABASE_URL=mongodb://127.0.0.1:27999/ ALLOWED_ORIGINS=http://localhost:3100 \
  API_PROXY_SECRET=<same value> npm run api
```

Startup order matters: the API refuses to start until the Next app has created the indexes.

## Feature switches (`src/lib/api-flags.ts`)

| Switch | When on | Rollback |
|---|---|---|
| `contact`, `application`, `chapterRequest`, `donation` | The public form posts to the API instead of its server action. | Set to `false` and redeploy. |
| `receipt` | The receipt page reads through the API. | Same. |
| `auth` | Admin sign-in/sign-out use the API. Sessions are shared, so switching back logs nobody out. | Same. |

The admin screens always use server actions. Switches are compile-time constants: changing one needs a
rebuild, and a switch must only be turned on in a build that also has `API_URL` set.

## API reference (`/api/v1`)

Requests are JSON. Field names are the website form's field names (strings; checkboxes are `"on"`).
Errors are `{ "error": string }` plus, for form validation, `fieldErrors` and the submitted `values`.
Every POST/PATCH/DELETE must carry an `Origin` listed in `ALLOWED_ORIGINS` (otherwise **403**).

### Public

| Route | Success | Errors |
|---|---|---|
| `GET /health` | 200 `{ ok: true }` | |
| `POST /contact` | 201 `{ ok: true }` | 400 fields, 429 rate limit (5/hour/IP/form) |
| `POST /applications` (`kind`: `member`/`volunteer`) | 201 | 400 (incl. duplicate open application), 429 |
| `POST /chapter-requests` | 201 | 400 (incl. duplicate open request), 429 |
| `POST /donations` | 201 `{ ok, token, receiptNo }` | 400, 429 |
| `GET /donations/receipt/:token` | 200 public receipt fields, `no-store` | 404 |

A filled-in hidden `website` field (honeypot) gets `200 { ok: true }` and nothing is stored.

### Admin sign-in

| Route | Success | Errors |
|---|---|---|
| `POST /admin/login` `{ email, password }` | 200 `{ ok: true }` + `hm_admin` cookie (HttpOnly, SameSite=Lax, Path=/, 8 h) | 400 invalid input, 401 wrong credentials, 429 after 5 failures in 15 min (per email) |
| `POST /admin/logout` | 204, session deleted, cookie cleared | |
| `GET /admin/me` | 200 `{ admin: { _id, email, name, role, active, chapterId? } }` | 401 |

### Admin (cookie session; **401** without one, **403** without the permission)

| Area | Routes | Permission |
|---|---|---|
| Dashboard | `GET /admin/dashboard`, `GET /admin/visitors?days=1\|7\|30\|90&page=` | `dashboard.view` |
| Messages | `GET /admin/messages?q=&status=&unread=1&page=`, `GET /admin/messages/:id` (marks read), `PATCH /admin/messages/:id`, `DELETE /admin/messages/:id` (any message) | `messages.manage` |
| Members | `GET /admin/members?q=&status=&department=&page=`, `GET /admin/members/export` (CSV), `GET /admin/members/:id`, `PATCH /admin/members/:id`, `DELETE /admin/members/:id`, `POST /admin/members/:id/decision`, `POST /admin/members/:id/active` `{ active: boolean }`, `GET /admin/members/:id/card` | `members.manage` (approving and deleting also need `chapters.approve`) |
| Volunteers | same as members under `/admin/volunteers`, without the card | `volunteers.manage` |
| Chapter requests | `GET /admin/chapter-requests`, `GET /admin/chapter-requests/:id`, `POST /admin/chapter-requests/:id/decision` (approving also creates the published chapter), `DELETE /admin/chapter-requests/:id` | `chapters.approve` |
| Chapters | `GET /admin/chapters`, `GET /admin/chapters/:id`, `PATCH /admin/chapters/:id` | `chapters.manage` (chapter admins: own chapter only) |
| | `POST /admin/chapters`, `DELETE /admin/chapters/:id` (members, tasks and chapter admins are unlinked, not deleted), `GET /admin/chapters/prefill?from=<requestId>` | `chapters.approve` |
| Projects | `GET /admin/projects?q=&status=`, `GET /admin/projects/:id`, `POST /admin/projects`, `PATCH /admin/projects/:id`, `DELETE /admin/projects/:id` (donations keep the project title). Photos: `photoData` (JPEG data URL), `removePhoto` `"on"` | `projects.manage` |
| Blood donation | `GET /admin/blood-donors?q=&group=&status=eligible\|recent&page=` (eligible: no donation in the last 3 months), `PATCH`/`DELETE /admin/blood-donors/:id`, `GET /admin/blood-requests?type=&page=`, `POST /admin/blood-requests/:id/handled`, `DELETE /admin/blood-requests/:id` | `volunteers.manage` |
| Donations | `GET /admin/donations?q=&status=&project=`, `GET /admin/donations/:id` | `donations.view` |
| | `PATCH /admin/donations/:id` `{ status, note }`, `DELETE /admin/donations/:id` (verified ones answer 409) | `donations.verify` |
| Admin users | `GET /admin/users`, `POST /admin/users`, `PATCH /admin/users/:id` `{ role, active: "true"\|"false", chapterId, name? }`, `DELETE /admin/users/:id` (not yourself) | `admins.manage` |
| Audit | `GET /admin/audit?q=&page=` (read-only) | `audit.view` |

Chapter admins only see records of their own chapter; anything else answers **404**. Decisions on
already-decided records, duplicate slugs/emails and the one-active-chapter-per-city rule answer **409**.
Every change is written to `auditLogs`, as in the admin screens.

## Before turning on any switch in production

1. Deploy the API with `NODE_ENV=production`, `DATABASE_URL`, `ALLOWED_ORIGINS` (every site origin,
   with and without `www`) and `API_PROXY_SECRET`; set `API_URL` and the same `API_PROXY_SECRET` on the
   Next app, then **rebuild** it.
2. On a **preview deployment**, confirm that Vercel's rewrite passes `Origin`, `Cookie` and `Set-Cookie`
   unchanged and replaces a client-sent `X-Forwarded-For` with the real visitor IP (verified only for
   `next start` locally so far).
3. Turn on one switch at a time, rebuild, and watch the audit log and API logs.
4. Rollback: set the switch back to `false` and redeploy. No data migration is ever needed: both paths
   write identical documents.

## Known limitations

- The admin login lockout is per email, so anyone who knows an admin's email can lock that account
  for 15 minutes (unchanged from the original app).
- The admin pages and the API each have their own copy of the read queries; they should be merged when
  the admin screens move to the API.
- Dashboard counts are not limited to a chapter admin's chapter, and opening a message marks it read
  (both unchanged from the admin screens).
