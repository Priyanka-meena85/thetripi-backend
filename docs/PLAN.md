# TheTripi backend: implementation plan

Status: draft 1 · 2027-01-01 · owner: Kartik (merges) · frontend: Priyanka (`Priyanka-meena85/thetripi`)

## 1. Scope (from the brief)

| # | Requirement | Notes |
|---|---|---|
| R1 | Login by **mobile OTP only** | No Google / email / password. India numbers (+91) first. |
| R2 | **Stripe** payment | The client supplies the Stripe account / endpoint. We hold the integration behind config until then. |
| R3 | Quick launch **before 3 Jan 2027**: 4 itineraries | 2 × Rajasthan, 2 × Himachal. |
| R4 | **Fixed-departure calendar with seats** | Users can't pick arbitrary dates. They pick from predefined departures (e.g. 7th, 14th, 21st), each with a seat count. |
| R5 | TypeScript, full type safety, **MVC**, Next.js | Separate backend repo (this folder). |
| R6 | Localhost now, client VPS + domain later | Deployment artefacts must be ready so moving to the VPS is mechanical. |

Out of scope for v1: admin UI (a CLI/seed + admin-key API covers it), Google sign-in, email, multi-currency, reviews/blogs in the DB (they stay static in the frontend).

## 2. Architecture

- **Runtime:** Next.js 16 (App Router), **API-only** app. Route handlers under `src/app/api/**/route.ts` stay thin and only delegate to controllers. This is how "everything through Next.js" is read here: same framework and deploy story as the frontend, separate process and repo.
- **MVC layering**
  - `src/models/`: Prisma schema (DB models) plus repository functions (the only code that touches Prisma).
  - `src/services/`: business rules (OTP lifecycle, seat holds, booking state machine, payments). No HTTP here.
  - `src/controllers/`: parse and validate the request (zod), call services, return a view.
  - `src/views/`: response serializers/DTOs, so DB shapes never leak to clients.
  - `src/lib/`: env (zod-validated), db client, errors, http helpers, rate limiter, auth/session, logger.
  - `src/providers/`: pluggable adapters, `sms/` (console | msg91 | twilio) and `payments/` (stripe | mock).
- **DB:** PostgreSQL (Docker locally, same on the VPS) via Prisma with the `@prisma/adapter-pg` driver adapter.
- **Validation / types:** zod at every boundary, with `strict` TS and no `any`. The API contract lives in `src/contracts/` (zod schemas + inferred types) so the frontend can copy or import it.
- **Auth:** OTP → opaque session token (random 32 bytes, SHA-256 hashed in DB) in an `httpOnly; Secure; SameSite=Lax` cookie, plus `Authorization: Bearer` support. Sessions are revocable server-side. No JWT secrets to rotate.
- **CORS:** allow-list from `CORS_ORIGINS` env, credentials on.

## 3. Data model (v1)

```
User(id, phone E.164 unique, name?, email?, createdAt)
OtpChallenge(id, phone, codeHash, expiresAt, attempts, consumedAt, ip, createdAt)
Session(id, userId, tokenHash unique, expiresAt, createdAt, revokedAt?)
Package(id, slug unique, title, destination, region, state, nights, days, basePricePaise,
        summary, highlights[], inclusions[], exclusions[], heroImage, gallery[], status DRAFT|PUBLISHED)
ItineraryDay(id, packageId, day, title, description)
Departure(id, packageId, startDate DATE, endDate DATE, capacity, seatsBooked, seatsHeld,
          pricePaise (override), status OPEN|CLOSED|CANCELLED, unique(packageId,startDate))
Booking(id, ref "TTP-XXXXXX", userId, departureId, travellers, amountPaise, currency,
        status PENDING_PAYMENT|CONFIRMED|EXPIRED|CANCELLED, holdExpiresAt, contact json, travellerDetails json)
Payment(id, bookingId, provider, providerRef unique, status, amountPaise, raw json)
Enquiry(id, name, phone, message?, context?, createdAt)   // the site's "request a callback" forms
```

Money is in integer paise. Dates are `DATE` (no timezone) and interpreted as IST.

## 4. Seat logic (the core invariant)

`seatsBooked + seatsHeld <= capacity`, enforced atomically in SQL:

```sql
UPDATE "Departure" SET "seatsHeld" = "seatsHeld" + $n
WHERE id = $id AND status = 'OPEN' AND "startDate" > today
  AND "seatsBooked" + "seatsHeld" + $n <= capacity
RETURNING ...
```

- Booking creation places a **hold** (default 15 min) → `PENDING_PAYMENT`.
- Payment success (Stripe webhook) → hold converts to booked → `CONFIRMED`. This is idempotent on the provider event ID.
- Hold expiry → a sweeper (on read plus a periodic job) releases seats → `EXPIRED`.
- The calendar API returns only defined departures with `seatsLeft`. There is no free-date selection anywhere.

## 5. API (v1)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | – | liveness + DB check |
| POST | `/api/auth/otp/send` | – | `{phone}` → sends OTP (rate-limited, 30 s resend cooldown) |
| POST | `/api/auth/otp/verify` | – | `{phone, code}` → creates user if new, sets session cookie |
| GET | `/api/auth/me` | user | current user |
| POST | `/api/auth/logout` | user | revoke session |
| PATCH | `/api/me` | user | name / email |
| GET | `/api/packages` | – | published packages (filter `state`, `region`) |
| GET | `/api/packages/:slug` | – | package + itinerary + upcoming departures |
| GET | `/api/departures` | – | calendar feed: `?from&to&package=` → departures with seatsLeft |
| POST | `/api/bookings` | user | `{departureId, travellers, contact}` → hold + booking |
| GET | `/api/bookings` | user | my bookings |
| GET | `/api/bookings/:ref` | user | one booking |
| POST | `/api/bookings/:ref/checkout` | user | → payment redirect URL (Stripe Checkout) |
| POST | `/api/bookings/:ref/cancel` | user | cancel unpaid booking, release hold |
| POST | `/api/payments/stripe/webhook` | Stripe sig | confirm / fail |
| POST | `/api/enquiries` | – | lead capture (rate-limited) |
| * | `/api/admin/*` | `ADMIN_API_KEY` | create/close departures, adjust capacity, list bookings |

Errors use a single envelope: `{ error: { code, message, details? } }` with correct status codes.

## 6. Security baseline

OTP: 6 digits, `crypto.randomInt`, stored as a peppered HMAC hash, 5 min expiry, 5 attempts, 30 s resend, 5 sends/hour/phone, plus per-IP limits, and constant-time compare. Payment amounts are always computed server-side. Stripe webhook signatures are verified on the raw body. No secrets in the repo: `.env.example` only. Security headers, body-size limits, and audit-friendly logs with phone numbers masked.

## 7. Blocked on client config (held; the work continues around them)

| Item | Needed from | Placeholder until then |
|---|---|---|
| SMS/OTP provider account (MSG91 / Twilio / 2Factor) + DLT template (India) | Client | `SMS_PROVIDER=console`, which logs the OTP to the server console |
| Stripe keys / "endpoint" + webhook secret (and whether it is Checkout or a Payment Link) | Client | `PAYMENT_PROVIDER=mock`, a local fake checkout that confirms bookings |
| Final itinerary content, prices, seat capacity, departure dates | Client | Drafted seed data (marked `DRAFT-CONTENT`) |
| VPS SSH + domain | Client | Docker Compose + runbook in `deploy/` |

Note: Stripe in India has restrictions on new accounts, so confirm which Stripe entity the client has (India vs. foreign).

## 8. Phases

1. **Foundation:** repo, Next.js API app, strict TS, lint, env validation, Prisma + Postgres (Docker), error/response helpers, health route.
2. **Auth:** OTP send/verify, sessions, me/logout, rate limits, console SMS provider. Tests.
3. **Catalogue + calendar:** packages, itinerary, departures feed, seed with 2 Rajasthan + 2 Himachal trips, departures on the 7th/14th/21st.
4. **Bookings:** holds, booking state machine, expiry sweeper, my bookings. Concurrency tests.
5. **Payments:** provider interface, mock provider, Stripe Checkout + webhook (activates when keys exist).
6. **Enquiries + admin API.**
7. **Frontend integration (PR to `thetripi`):** API client, real OTP login, calendar from API, booking flow, account bookings. Kartik merges.
8. **Deploy kit:** Dockerfile, compose (app + postgres), Caddy/nginx example, backup script, runbook for the client VPS.

## 9. Verification

Vitest unit and integration tests against a real Postgres (Docker), covering the OTP lifecycle, seat overbooking under concurrency, booking expiry, and webhook idempotency. Also `tsc --noEmit`, lint, and an e2e smoke script (`scripts/smoke.sh`) that walks OTP → booking → mock payment with curl.
