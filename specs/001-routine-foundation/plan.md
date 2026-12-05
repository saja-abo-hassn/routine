# Implementation Plan: Routine Project Foundation

**Branch**: `001-routine-foundation` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-routine-foundation/spec.md` and the explicit stack and constraints in the planning request.

## Summary

Create the first runnable foundation for Routine: a public bilingual Welcome page, responsive workspace shell, persistent language and theme preferences, and an API readiness endpoint backed by a migrated PostgreSQL database. Use a pnpm workspace with `apps/web`, `apps/api`, and `packages/shared`; keep shared Zod contracts small, load routes lazily, and start local services through one root `pnpm dev` command.

## Technical Context

**Language/Version**: TypeScript strict mode for web, API, and shared package; Node.js 22.13 or later on a supported LTS line; pin exact Node and pnpm versions in project metadata and CI.

**Primary Dependencies**: pnpm workspaces; React, Vite, React Router, Tailwind CSS, Motion, i18next, Zustand; Express 5, Zod, Pino, Helmet, Prisma; Vitest, React Testing Library, Supertest, Playwright, ESLint, Prettier.

**Storage**: PostgreSQL through Prisma with a committed initial migration; browser `localStorage` for display preferences; Redis container in local Compose, intentionally unused in this phase.

**Testing**: Vitest for shared/API/web tests, React Testing Library for UI behavior, Supertest for API contracts, Playwright for the phone/desktop × locale/theme acceptance matrix; CI runs lint, typecheck, unit/integration tests, and browser tests against a migrated PostgreSQL service.

**Target Platform**: Modern desktop and mobile browsers; Node.js service; local development on Docker Compose and CI on GitHub Actions.

**Project Type**: pnpm monorepo with one browser app, one REST API, and one shared schema/type package.

**Performance Goals**: Lazy-load noninitial routes; target an initial JavaScript payload at or below 200 KiB gzip, excluding self-hosted font assets; avoid loading animation features for routes that do not use them.

**Constraints**: Mobile-first; no hardcoded user-facing strings; Arabic RTL and English LTR with logical CSS utilities; theme set before first paint; reduced-motion support; no business logic in controllers; CORS allowlist restricted to the web origin; readiness output contains no secrets.

**Scale/Scope**: One public Welcome route, one placeholder workspace shell with six destinations, registration/sign-in placeholders, `GET /api/v1/health`, one initial schema migration, and no user-owned productivity records.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

**Gate result: PASS against the explicit constraints in the planning request.** The checked-in `.specify/memory/constitution.md` is still the unfilled Spec Kit template, so it contains no ratified principles to evaluate. This plan uses the user-provided stack and constraints as its source of truth and records the constitution gap for later ratification; it invents no additional constitutional rules. No requested stack element conflicts with the feature scope. Re-check implementation decisions against a ratified constitution before implementation.

## Project Structure

### Documentation (this feature)

```text
specs/001-routine-foundation/
├── plan.md              # This file ($speckit-plan command output)
├── research.md          # Phase 0 output ($speckit-plan command)
├── data-model.md        # Phase 1 output ($speckit-plan command)
├── quickstart.md        # Phase 1 output ($speckit-plan command)
├── contracts/           # Phase 1 output ($speckit-plan command)
└── tasks.md             # Phase 2 output ($speckit-tasks command - NOT created by $speckit-plan)
```

### Source Code (repository root)
```text
apps/
├── web/
│   ├── index.html                 # early theme bootstrap before first paint
│   └── src/
│       ├── app/                   # router, providers, lazy route table
│       ├── components/            # shell, sidebar, bottom nav, footer, controls
│       ├── features/welcome/      # public Welcome page and its animation
│       ├── features/account-entry/ # registration/sign-in placeholders only
│       ├── features/workspace/    # shell preview and placeholder destinations
│       ├── i18n/locales/{ar,en}/  # namespaced translations
│       ├── state/                 # persisted language/theme store
│       └── styles/                # CSS-variable tokens and base styles
└── api/
    ├── prisma/
    │   ├── schema.prisma
    │   └── migrations/            # initial migration and migration history
    └── src/
        ├── app.ts                 # middleware and route mounting
        ├── server.ts              # validated startup and graceful shutdown
        ├── routes/                # route registration
        ├── controllers/           # HTTP translation only
        ├── services/              # readiness and database checks
        ├── schemas/               # request/response validation
        └── middleware/            # errors and request logging
packages/
└── shared/
    └── src/
        ├── schemas/               # Zod preference and health contracts
        └── types/                 # inferred shared TypeScript types
docker-compose.yml                 # PostgreSQL and idle Redis
scripts/dev.mjs                    # local service startup and process cleanup
package.json                       # pinned toolchain and root commands
pnpm-workspace.yaml
.github/workflows/ci.yml
tsconfig.base.json
eslint.config.js
```

**Structure Decision**: Use exactly the three requested workspaces. `/` serves the public Welcome page; `/app/*` serves the workspace shell and six placeholder destinations; `/register` and `/login` are account-entry placeholders. Keep Prisma schema and migration history under `apps/api`; keep shared Zod contracts in `packages/shared`; keep translations and visual tokens in `apps/web`. Controllers only map HTTP requests and responses; readiness and database behavior live in services. The root development command starts and waits for PostgreSQL and Redis, applies pending migrations, then runs web and API dev scripts concurrently. It stops child processes on exit while leaving containers available.

## Post-Design Constitution Check

**Gate result: PASS against the explicit planning constraints; formal constitution review remains unavailable.** The design keeps the requested three workspaces, strict TypeScript, shared Zod schemas/types, route/controller/service separation, bilingual resources without hardcoded UI copy, RTL logical utilities, reduced-motion behavior, exact-origin CORS, redacted logs, and required CI checks. No additional principle was inferred from the placeholder constitution. Ratify the constitution before implementation and re-run this gate against its finalized principles.

## Complexity Tracking

No deviations from the requested three-workspace structure. The schema-version marker described in `data-model.md` is required so readiness can distinguish a reachable but outdated database from a ready database; a bare connectivity query cannot satisfy the specification's schema-readiness requirement.
