# PulseWatch

A personal API observability dashboard with durable event ingestion, rolling-window metrics, and incident detection. Built with React, TypeScript, Vinext, and SQLite (Cloudflare D1). No paid API or third-party data service is required. Hosting usage remains subject to ChatGPT Sites availability and limits; this is not unlimited infrastructure.

## Run

Node 22.13+ required.

```
npm ci
npm run db:generate
npm run build
npm start
```

For development, use `npm run dev`. Apply the SQL files in `drizzle/` to your local D1 database before using Live data. The Sites publisher applies migrations in production automatically. `npm start` uses the built Worker locally.

## What works

- Demo data is labeled and never written to the live database.
- Live metrics refresh every 10 seconds; windows: 1, 6, and 24 hours.
- POST /api/events accepts 1–100 events, validates fields, deduplicates IDs, and persists data.
- At least 10 requests in a rolling five-minute window: error rate >5% or P95 latency >800 ms opens an incident.
- Incidents can be acknowledged and resolved. A partial unique index prevents multiple active incidents of the same type per service.
- Live storage retains up to 24 hours, with a 10,000-event workspace cap. Old rows are cleaned on the next ingestion. This is a bounded personal monitor, not a high-volume telemetry service.
- GET /api/events returns live events and the latest 100 incidents. Incident history is retained independently of event retention.

## Access boundary

The deployment is owner-private and relies on the Sites access gateway. Ingestion via the authenticated in-app JSON console works within that boundary. An unauthenticated external application cannot POST to this private URL. Server-to-server ingestion is not advertised as available here. Before public deployment, add API-key authentication, request-size enforcement at the gateway, rate limits, and workspace isolation. Do not expose the current endpoints anonymously.

## Migrate to another cloud

All application source, schema and migrations are included. No ChatGPT AI API is used.

1. Simplest: deploy the Worker output to your own Cloudflare account with a D1 database; replace the Sites build/hosting plugin with your own Wrangler configuration and apply the same SQL migrations.
2. Other providers: retain `app/page.tsx`, styles and `lib/metrics.ts`; replace `lib/store.ts` and the route database adapter with SQLite or PostgreSQL, and run on a supported React/Next.js server. Translate the schema/index migration for PostgreSQL.
3. Replace the private Sites gateway with your own authentication before accepting external traffic. Add a scoped ingest token, never ship it in browser code.
4. Export your D1 data from the hosting account before switching. Verify counts and IDs after import. The frontend and ingestion JSON schema can remain unchanged.

This implementation does not use Java, Kafka, or Docker. Detection runs synchronously after a durable batch insert; it is not a Kafka pipeline. Do not claim those technologies for this version on a resume. A queue-backed adapter can be added during migration if needed.

## Reliability boundaries

Events are inserted atomically as a database batch; detection follows insertion. If detection fails, replay the same IDs to retry without duplicating events. The workspace cap is a simple personal-use guard, not a concurrency-safe quota. Incidents require manual resolution; there is no background uptime probe or outbound alerting service.

## Public source export

The original private hosting project identifier and local runtime state are excluded. Configure your own hosting project before deployment; the existing access-boundary and migration requirements above still apply.
