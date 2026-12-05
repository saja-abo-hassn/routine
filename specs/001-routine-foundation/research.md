# Research: Routine Project Foundation

**Date**: 2026-12-04

The planning request fixes the application stack and constraints. Research resolved version compatibility and integration behavior; no technology choices remain open.

## Runtime and Workspace

**Decision**: Use TypeScript strict mode and Node.js 22.13 or later on a supported LTS release. Pin the exact Node and pnpm versions in repository metadata and CI. Define the workspace globs for `apps/*` and `packages/*`, and reference `packages/shared` with the `workspace:` protocol.

**Rationale**: Current Vitest guidance requires Node 22.12 or later and ESLint's current supported range includes Node 22.13; that floor satisfies both documented tool requirements. A local workspace protocol prevents a registry package with the same name from being selected accidentally. Parallel workspace scripts have no dependency ordering, so the shared package must be directly consumable as TypeScript or be built in an explicit preceding step.

**Alternatives considered**: A monorepo build orchestrator is unnecessary for three packages and one local dev command. Keep root scripts and explicit pnpm filters; add task caching only if later phases require it.

Sources: [pnpm workspaces](https://pnpm.io/workspaces/), [pnpm run](https://pnpm.io/cli/run), [Vitest guide](https://vitest.dev/guide/), [ESLint getting started](https://eslint.org/docs/latest/use/getting-started/), [TypeScript strict](https://www.typescriptlang.org/tsconfig/strict.html).

## Web Routes, RTL, and Preferences

**Decision**: Use React Router's static route table with lazy route implementations. Keep the public Welcome page and workspace routes separate so placeholder pages do not enter the initial bundle. Use semantic CSS variables for light and dark values and map them into Tailwind tokens. Use logical spacing and positioning utilities (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`) throughout shared layouts.

**Rationale**: Lazy route components create route-level chunks without requiring advanced route discovery. Tailwind theme variables can consume CSS custom properties, and logical utilities preserve layout in RTL. Keep the Welcome animation in its route chunk; configure Motion to follow the device's reduced-motion setting and replace movement with safe opacity changes when appropriate.

Sources: [React Router route objects](https://reactrouter.com/start/data/route-object), [React Router modes](https://reactrouter.com/start/modes), [Tailwind theme variables](https://tailwindcss.com/docs/theme), [Tailwind logical margins](https://tailwindcss.com/docs/margin), [Tailwind logical padding](https://tailwindcss.com/docs/padding), [Motion accessibility](https://motion.dev/docs/react-accessibility), [Motion configuration](https://motion.dev/docs/react-motion-config).

**Decision**: Use the Zustand preference store as the single persisted source for language and theme. Store `ar|en` and `light|dark` in one validated localStorage record. Keep `ar` and `en` i18next resources in the web app; a single language-change action updates i18next plus the document's `lang` and `dir`. An early, small script in the document head reads the same theme key, validates it, and applies the theme attribute before CSS paints.

**Rationale**: A second language-detector cache would create two persistence sources. Zustand's localStorage persistence is synchronous in the browser but still initializes with the app; the early theme bootstrap meets the explicit no-flash requirement. Invalid or stale values fall back to documented defaults. Use a CSP hash for the inline bootstrap script rather than broadening the production script policy.

Sources: [i18next language API](https://www.i18next.com/overview/api), [react-i18next configuration](https://react.i18next.com/latest/i18next-instance), [Zustand persist middleware](https://zustand.docs.pmnd.rs/reference/middlewares/persist), [MDN `font-display`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40font-face/font-display).

**Decision**: Self-host only the needed font weights in WOFF2, use `font-display: swap`, prefer Alexandria for Arabic with IBM Plex Sans Arabic fallback, and Inter for English.

**Rationale**: The fallback is painted while local web fonts load; local assets avoid third-party font requests and make the Content Security Policy simpler.

## API, Database, and Local Services

**Decision**: Use Express 5 routers for route composition; keep controllers limited to HTTP input/output mapping, with readiness and persistence checks in services. Parse and validate environment variables once at startup with Zod; fail fast on invalid configuration. Use a single Prisma client per API process and close it on graceful shutdown.

**Rationale**: Express routers are mountable sub-applications and Promise rejections from Express 5 handlers reach error middleware. Prisma's client manages its connection pool. Structured error handling and redacted logs preserve useful diagnostics without returning internals to clients.

Sources: [Express routing](https://expressjs.com/en/guide/routing/), [Express error handling](https://expressjs.com/guide/error-handling/), [Prisma connection management](https://docs.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections/connection-management), [Zod API](https://zod.dev/api?id=stringbool), [Pino redaction](https://github.com/pinojs/pino/blob/main/docs/redaction.md).

**Decision**: Use Prisma ORM 7, the stable line in the current Prisma documentation, and commit migration history. Use `migrate dev` for authoring locally and `migrate deploy` for deterministic local startup, CI, and deployments. The initial migration creates a singleton schema-version marker at version 1. `GET /api/v1/health` performs a lightweight DB query and compares that marker with the API's expected schema version; DB failure or mismatch returns HTTP 503 with a generic, secret-free body.

**Rationale**: A connectivity-only `SELECT 1` cannot distinguish a reachable database with an outdated schema from a ready one, which the feature specification requires. A single version marker makes that readiness condition explicit. Prisma migration history remains the authority for applied changes; the marker is a small runtime compatibility check, not a second migration system. Avoid `db push`, which does not provide the committed migration history required here.

Sources: [Prisma getting started](https://docs.prisma.io/docs/getting-started), [Prisma Migrate getting started](https://www.prisma.io/docs/orm/v7/prisma-migrate/getting-started), [Prisma migrate deploy](https://docs.prisma.io/docs/cli/migrate/deploy).

**Decision**: Compose starts PostgreSQL and Redis and waits for their health checks. Root `pnpm dev` waits for Compose readiness, applies migrations, then launches web and API concurrently. Redis is available but no Phase 1 code connects to it. CI provisions PostgreSQL only.

**Rationale**: Compose's startup ordering waits for container health only when a dependency is marked `service_healthy`; container creation alone does not prove PostgreSQL is ready. Keeping Redis out of Phase 1 app dependencies avoids adding unused code while satisfying the requested local environment.

Source: [Docker Compose startup order](https://docs.docker.com/compose/how-tos/startup-order).

**Decision**: Configure CORS with one exact allowed web origin per environment and no credential allowance in this phase. Apply Helmet's headers, with CSP explicitly allowing only local self-hosted assets and the hash of the early theme bootstrap. Use Pino structured logs with request/response body logging disabled by default and redaction for cookies, authorization, and database connection values.

**Rationale**: CORS controls whether browsers expose responses; it is not authentication or API access control. A narrow policy avoids treating it as a security boundary. CSP must account for the required inline first-paint bootstrap without permitting arbitrary inline scripts.

Sources: [Express CORS middleware](https://expressjs.com/en/resources/middleware/cors/), [Helmet](https://github.com/helmetjs/helmet), [Pino redaction](https://github.com/pinojs/pino/blob/main/docs/redaction.md).

## Tests, Formatting, and CI

**Decision**: Use Vitest for package and API tests, React Testing Library for user-visible browser component behavior, and Supertest for the health endpoint contract. Use ESLint flat config, Prettier with local pinned dependencies, and a shared strict TypeScript base config. CI installs from the lockfile and runs lint, typecheck, and tests with PostgreSQL available.

**Rationale**: Vitest shares Vite's transforms and supports TypeScript/JSX; React Testing Library emphasizes user interaction rather than component internals. CI installs the same dependency graph recorded by the lockfile. Pin third-party GitHub Actions to full commit SHAs and document the upstream action versions in the workflow.

Sources: [Vitest features](https://vitest.dev/guide/features), [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/), [ESLint configuration files](https://eslint.org/docs/latest/use/configure/configuration-files), [Prettier installation](https://prettier.io/docs/install), [GitHub Actions Node workflow](https://docs.github.com/en/actions/tutorials/build-and-test-code/nodejs), [GitHub Actions secure use](https://docs.github.com/en/actions/reference/security/secure-use), [Vite features](https://vite.dev/guide/features).

**Decision**: Use Playwright Test for the final browser acceptance matrix. Define deterministic phone and desktop viewports and exercise both locales and both themes in browser contexts; run the same test through a dedicated `pnpm test:e2e` command and CI.

**Rationale**: Playwright supports device/viewport emulation and projects configured for different browser contexts. That verifies the actual responsive shell and persisted preferences together, which component tests alone cannot establish.

Sources: [Playwright configuration](https://playwright.dev/docs/test-configuration), [Playwright emulation](https://playwright.dev/docs/emulation).

**Decision**: Set a planning budget of 200 KiB gzip for initial JavaScript, excluding font files. Use lazy route components and keep animation features within the Welcome route chunk; review the production build report during CI implementation.

**Rationale**: The spec calls for a minimal initial bundle but provides no numeric limit. This target is a bounded, reviewable planning assumption and can be revised if the shell's required dependencies cannot meet it without harming the experience.
