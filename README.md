# Prowider - Lead Generation and Automatic Distribution

Live demo: YOUR-LIVE-URL

Pages: `/request-service`, `/dashboard`, `/test-tools` (password shared privately)

Stack: Next.js, TypeScript, Tailwind CSS, Prisma, PostgreSQL (Neon), Vercel

## Setup

Create `.env`:

```
DATABASE_URL="postgresql://..."
ADMIN_KEY="password for test tools"
WEBHOOK_SECRET="long random string"
```

Then run:

```
npm install
npx prisma migrate deploy
npx tsx --env-file=.env prisma/seed.ts
npm run dev
```

Deployment: import the repository into Vercel, add the three variables and deploy. The database is hosted on Neon.

## Database design

- Service: the three services and each rotation cursor
- Provider: quota, usage, month, active and subscription flags
- ProviderService: which services a provider offers, and whether it is mandatory
- Lead: enquiry and status. Unique on (mobile, serviceId)
- Assignment: lead to provider. Unique on (leadId, providerId)
- Notification: delivery status and attempts per assignment
- Payment and WebhookEvent: payment history. Event ID is the primary key

## Lead distribution

1. The lead is saved first, so it is never lost.
2. Mandatory providers are read from ProviderService.
3. The remaining slots are filled by round robin, using a cursor stored per service.
4. If three eligible providers are not available, nothing is assigned and the lead stays PENDING with a reason.

## Concurrency

Allocation runs in one database transaction. It locks the service row, then the provider rows in ID order, so competing requests wait their turn. This protects quotas and rotation. Unique constraints block duplicate leads and assignments.

## API

| Method | Path | Body | Result |
|---|---|---|---|
| POST | /api/leads | name, mobile, city, serviceId, description | 201, 202, 400, 409 or 500 |
| GET | /api/dashboard | query: q,

@'
# Prowider - Lead Generation and Automatic Distribution

Live demo: YOUR-LIVE-URL

Pages: `/request-service`, `/dashboard`, `/test-tools` (password shared privately)

Stack: Next.js, TypeScript, Tailwind CSS, Prisma, PostgreSQL (Neon), Vercel

## Setup

Create `.env`:

```
DATABASE_URL="postgresql://..."
ADMIN_KEY="password for test tools"
WEBHOOK_SECRET="long random string"
```

Then run:

```
npm install
npx prisma migrate deploy
npx tsx --env-file=.env prisma/seed.ts
npm run dev
```

Deployment: import the repository into Vercel, add the three variables and deploy. The database is hosted on Neon.

## Database design

- Service: the three services and each rotation cursor
- Provider: quota, usage, month, active and subscription flags
- ProviderService: which services a provider offers, and whether it is mandatory
- Lead: enquiry and status. Unique on (mobile, serviceId)
- Assignment: lead to provider. Unique on (leadId, providerId)
- Notification: delivery status and attempts per assignment
- Payment and WebhookEvent: payment history. Event ID is the primary key

## Lead distribution

1. The lead is saved first, so it is never lost.
2. Mandatory providers are read from ProviderService.
3. The remaining slots are filled by round robin, using a cursor stored per service.
4. If three eligible providers are not available, nothing is assigned and the lead stays PENDING with a reason.

## Concurrency

Allocation runs in one database transaction. It locks the service row, then the provider rows in ID order, so competing requests wait their turn. This protects quotas and rotation. Unique constraints block duplicate leads and assignments.

## API

| Method | Path | Body | Result |
|---|---|---|---|
| POST | /api/leads | name, mobile, city, serviceId, description | 201, 202, 400, 409 or 500 |
| GET | /api/dashboard | query: q, service, page | providers, pending leads, pages |
| POST | /api/subscribe | providerId | pending payment |
| POST | /api/webhook/payment-success | eventId, paymentId, status (success or failed) | PROCESSED, IGNORED or DUPLICATE |
| POST | /api/test-tools | action, providerId (header x-admin-key) | operation result |

## Webhook security

The webhook needs an `x-signature` header: an HMAC-SHA256 of the raw body using WEBHOOK_SECRET, compared in constant time. A repeated event ID is rejected, and only a PENDING payment can change, so one payment resets quota once.

## Recovery

Email delivery is simulated. A failure is recorded on the Notification row. Retry updates that row only, so assignments are never duplicated. Retry also re-runs pending allocations.

## Decisions and limitations

- A quota cycle restarts each calendar month (UTC) or after a successful payment, so a provider can receive more than 10 leads in a month after paying.
- The dashboard polls every 3 seconds. It is public, as the brief asks for a common testing dashboard; a real product would need provider login.
- Pending leads are retried from the test tools, not automatically.
