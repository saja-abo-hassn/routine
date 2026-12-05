# Quickstart: Validate Routine Foundation

This guide validates the foundation after implementation. It is a runnable acceptance path, not implementation code.

## Prerequisites

- Node.js 24.11.1, matching the pinned project version.
- The pinned pnpm version from the root `package.json`.
- Docker Compose v2.

## Start the project

1. Install the lockfile-defined dependencies:

   ```sh
   pnpm install --frozen-lockfile
   ```

2. Create a local environment file from `.env.example` if it does not already exist. Use the local PostgreSQL URL and web origin documented there. Do not commit secrets.

3. Start the full local foundation:

   ```sh
   pnpm dev
   ```

   The root command starts PostgreSQL and Redis, waits for their health checks, applies pending Prisma migrations, then starts the web and API workspaces. Redis remains unused by application code in this phase.

4. Open `http://localhost:5173` and verify the Welcome page in English and Arabic, light and dark themes, the two account-entry actions, animation, and localized footer.

5. Change the language and theme, reload the page, and verify both preferences persist. Confirm the document uses `lang="ar"` with `dir="rtl"` for Arabic and `lang="en"` with `dir="ltr"` for English.

6. Open `/dashboard` at desktop and mobile widths. Verify the sidebar and bottom navigation expose the same six destinations, the footer remains visible, and placeholder destinations explain their status.

## Verify the API and database

Query the health endpoint:

```sh
curl -i http://localhost:3000/api/v1/health
```

With PostgreSQL available and the schema marker current, expect HTTP 200 with `status: "ok"` and `dependencies.database: "connected"`. The exact body is defined in [contracts/health-api.md](contracts/health-api.md).

To validate the unavailable-database state, stop PostgreSQL while the API remains running:

```sh
docker compose stop postgres
curl -i http://localhost:3000/api/v1/health
```

Expect HTTP 503 and `dependencies.database: "unavailable"`, with no credentials or raw database error in the body. Restore the service with `docker compose start postgres`, wait for it to become healthy, and confirm readiness returns to HTTP 200.

To validate migration drift, change the local schema marker to a nonmatching version in a disposable development database and query the health endpoint. Expect HTTP 503 and `dependencies.database: "migration_pending"`. Then restore the schema with the migration command and confirm readiness returns to HTTP 200.

## Run repository checks

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
```

These are also the required GitHub Actions CI checks. CI provisions PostgreSQL, applies committed migrations, and runs the unit, integration, and browser acceptance tests; Redis is not required by Phase 1 tests. The Playwright matrix checks phone and desktop layouts in Arabic and English, each in light and dark appearance.

## Stop local services

Stop app processes with Ctrl+C. Stop containers while preserving local data with:

```sh
docker compose down
```
