# TheTripi API

This is the backend for [thetripi](https://github.com/Priyanka-meena85/thetripi). It's an API-only Next.js 16 app written in strict TypeScript, using PostgreSQL through Prisma. It's organised as MVC.

It covers:
- **mobile OTP login** (no other sign-in)
- the **fixed-departure calendar** with live seat counts
- **bookings** with seat holds
- **Stripe** payments (a mock provider stands in until the client's keys arrive)
- **enquiries** from the site's callback forms
- a small **admin API**

Plan and decisions are in [docs/PLAN.md](docs/PLAN.md). The endpoints for the frontend are in [docs/API.md](docs/API.md). The VPS steps are in [deploy/RUNBOOK.md](deploy/RUNBOOK.md).

## Run locally

```bash
npm install
cp .env.example .env          # dev defaults: console SMS, mock payments
npm run db:up                 # Postgres 18 in Docker on 127.0.0.1:55434
npx prisma migrate deploy && npx prisma generate
npm run db:seed               # 2 Rajasthan + 2 Himachal trips, departures on the 7th/14th/21st
npm run dev                   # http://localhost:4000/api/health
```

In dev, the OTP isn't sent by SMS. It's printed in the server log as a `dev_otp` line.

## Checks

```bash
npm run typecheck && npm run lint && npm test    # tests use the separate tripi_test database
scripts/smoke.sh http://localhost:4000 <server-log-path>   # OTP → booking → mock payment over HTTP
```

## Layout

```
src/app/api/**/route.ts   thin Next.js route handlers (routing only)
src/controllers/          parse + validate the request (zod), call services, return views
src/services/             business rules: OTP, sessions, seat holds, bookings, payments
src/models/               repositories: the only code that touches Prisma / SQL
src/views/                response serializers (the API's output shapes)
src/contracts/            request schemas shared with the frontend
src/providers/            swappable adapters: sms (console | msg91), payments (mock | stripe)
src/lib/                  env validation, db, errors, http helpers, rate limits, dates
prisma/                   schema, migrations, seed (+ seed-data/ launch content)
```

## Waiting on the client

- MSG91 account and DLT-approved OTP template → set `SMS_PROVIDER=msg91`
- Stripe secret key and webhook secret → set `PAYMENT_PROVIDER=stripe`
- final itinerary copy, prices, seat counts and dates (the seed content is a draft)
- VPS access and the domain
