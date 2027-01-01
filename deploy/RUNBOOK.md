# Deploying TheTripi API to the client VPS

Pending from the client: VPS SSH access, the domain (we plan on `api.<domain>` for the API), the MSG91 credentials, and the Stripe keys.

1. **Server prep:** install Docker and Caddy, open ports 80 and 443 only, and use SSH keys (no password login).
2. `git clone` this repo to `/opt/thetripi-api`.
3. `cp .env.example deploy/.env && chmod 600 deploy/.env`, then fill in these values:
   - `POSTGRES_PASSWORD` (generate with `openssl rand -hex 24`)
   - `OTP_PEPPER` and `ADMIN_API_KEY` (generate each with `openssl rand -hex 32`)
   - `APP_URL=https://api.<domain>`, `FRONTEND_URL=https://<domain>`, `CORS_ORIGINS=https://<domain>,https://www.<domain>`
   - `SMS_PROVIDER=msg91` with `MSG91_AUTH_KEY` and `MSG91_TEMPLATE_ID` (needs a DLT-approved template with an `OTP` variable)
   - `PAYMENT_PROVIDER=stripe` with `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`

   The app refuses to start in production with the console SMS provider or mock payments.
4. Start the stack: `cd deploy && docker compose --env-file .env up -d --build`. Migrations run on start.
5. Seed the launch catalogue once: `docker compose exec api npx tsx prisma/seed.ts`. If `tsx` isn't in the image, run the seed from a checkout with `DATABASE_URL` tunnelled.
6. Point Caddy at `127.0.0.1:4000` using `Caddyfile.example`, then check `https://api.<domain>/api/health`.
7. In the Stripe dashboard, add the webhook `https://api.<domain>/api/payments/stripe/webhook` with these events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`.
8. Set up backups with a nightly `docker compose exec -T db pg_dump -U tripi tripi | gzip > /var/backups/tripi-$(date +%F).sql.gz`, and keep a copy off the box.
9. Optionally add a cron job that calls `POST /api/admin/sweep` with `x-admin-key` every 5 minutes. Read paths already sweep expired holds, so this is a safety net.

**Rollback:** `git checkout <previous sha> && docker compose up -d --build`. Migrations are additive in v1.
