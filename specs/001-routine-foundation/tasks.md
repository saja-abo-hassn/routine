---
description: "Dependency-ordered implementation tasks for Routine Project Foundation"
---

# Tasks: Routine Project Foundation

**Input**: Design documents from `specs/001-routine-foundation/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`

**Organization**: Tasks follow the requested dependency sequence: monorepo/tooling, shared package, database/API, design system and i18n/theme, layout, Welcome page, then CI. User-story labels map implementation work to the specification. The P2 API story is scheduled before the P1 web stories because the user explicitly requested the backend slice first.

**Tests**: Test tasks are included because the request explicitly asks for endpoint, preference, Welcome, and responsive-layout checks. Write the focused tests before their implementations and verify each story independently.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel because the files differ and prerequisites are complete.
- **[Story]**: User story label from `spec.md`.
- Every task names the exact file path or paths it creates or updates.

## Phase 1: Setup — Monorepo and Tooling

**Purpose**: Establish the root workspace, package scripts, strict TypeScript, and quality tools before feature work.

- [X] T001 Create the private root package manifest, pin Node/pnpm metadata, and define root `dev`, `lint`, `typecheck`, `test`, and `test:e2e` scripts in `package.json`.
- [X] T002 [P] Define the `apps/*` and `packages/*` workspace globs in `pnpm-workspace.yaml`.
- [X] T003 [P] Add the strict shared compiler settings and workspace-specific compiler settings in `tsconfig.base.json`, `apps/web/tsconfig.json`, `apps/api/tsconfig.json`, and `packages/shared/tsconfig.json`.
- [X] T004 [P] Configure ESLint flat rules and Prettier formatting in `eslint.config.js`, `.prettierrc.json`, and `.prettierignore`.
- [X] T005 Create the three package manifests and minimum runnable web/API entrypoints in `apps/web/package.json`, `apps/web/vite.config.ts`, `apps/web/index.html`, `apps/web/src/main.tsx`, `apps/api/package.json`, `apps/api/src/server.ts`, and `packages/shared/package.json`.
- [X] T006 Install the pinned workspace dependency graph and create `pnpm-lock.yaml` from `package.json`, `apps/web/package.json`, `apps/api/package.json`, and `packages/shared/package.json`.

**Checkpoint**: The repository is a strict TypeScript pnpm workspace with lint, typecheck, unit-test, and browser-test commands available.

---

## Phase 2: Foundational — Shared Package

**Purpose**: Establish the shared preference and health contracts before either app consumes them.

- [X] T007 [P] Write failing Zod validation tests for the preference record in `packages/shared/src/schemas/preferences.test.ts`; cover `language` values `"ar" | "en"`, `theme` values `"light" | "dark"`, and `version` equal to `1`.
- [X] T008 [P] Write failing health-response schema tests in `packages/shared/src/schemas/health.test.ts`; cover statuses `"ok" | "degraded"` and database states `"connected" | "unavailable" | "migration_pending"`.
- [X] T009 Implement and export the shared preference and health Zod schemas and inferred types in `packages/shared/src/schemas/preferences.ts`, `packages/shared/src/schemas/health.ts`, `packages/shared/src/schemas/index.ts`, and `packages/shared/src/index.ts`; enforce the field constraints quoted in T007 and T008, then run the schema tests from T007 and T008.

**Checkpoint**: Web and API packages can consume the same validated preference and health types through `packages/shared`.

---

## Phase 3: Foundational — Database and API Structure

**Purpose**: Set up the database, migrations, environment validation, and modular service structure before implementing story behavior.

- [X] T010 [P] Define local PostgreSQL and idle Redis services, readiness health checks, and safe local defaults in `docker-compose.yml`, `.env.example`, and `.gitignore`.
- [X] T011 [P] Define the Prisma schema and committed initial migration at `apps/api/prisma/schema.prisma`, `apps/api/prisma.config.ts`, `apps/api/prisma/migrations/20261204000000_initial_foundation/migration.sql`, and `apps/api/prisma/migrations/migration_lock.toml`; create the singleton schema marker with `id` exactly `"routine"`, `schemaVersion` a positive integer initially equal to `1`, and `updatedAt`.
- [X] T012 [P] Validate API environment values at startup and create one reusable Prisma client in `apps/api/src/config/env.ts` and `apps/api/src/lib/prisma.ts`.
- [X] T013 [P] Create the Express app shell, exact-origin CORS/security middleware, centralized error handler, and redacted request logging in `apps/api/src/app.ts`, `apps/api/src/routes/index.ts`, `apps/api/src/middleware/security.ts`, `apps/api/src/middleware/error-handler.ts`, and `apps/api/src/middleware/request-logger.ts`.
- [X] T014 Add the root development orchestrator in `scripts/dev.mjs` and wire `package.json` so `pnpm dev` waits for Compose health, applies migrations, starts web and API together, and stops child processes cleanly.

**Checkpoint**: PostgreSQL and Redis start locally; API configuration, middleware, Prisma, and migration structure are ready for the health story.

---

## Phase 4: User Story 4 — Confirm Service and Data Readiness (Priority: P2)

**Goal**: Give maintainers an unauthenticated health check that reports API/database readiness without leaking secrets.

**Independent Test**: With the schema marker current, the endpoint returns HTTP 200 and `connected`; with the database unavailable or the marker absent/mismatched, it returns HTTP 503 with `unavailable` or `migration_pending` and no credentials or internal error details.

### Tests for User Story 4

- [X] T015 [P] [US4] Write failing Supertest cases in `apps/api/src/routes/health.test.ts` for ready, database unavailable, schema mismatch, status codes, and secret-free response bodies.

### Implementation for User Story 4

- [X] T016 [US4] Implement the database probe and schema-marker comparison in `apps/api/src/services/health-service.ts`, map the result to the shared response contract in `apps/api/src/controllers/health-controller.ts`, and mount `GET /api/v1/health` in `apps/api/src/routes/health.ts` and `apps/api/src/routes/index.ts`.
- [X] T017 [US4] Run the focused endpoint tests in `apps/api/src/routes/health.test.ts` and confirm the ready, unavailable, migration-pending, and no-secret cases pass.

**Checkpoint**: The API health contract works independently against a migrated PostgreSQL database and reports unavailable dependencies safely.

---

## Phase 5: User Story 3 — Set and Keep Display Preferences (Priority: P1)

**Goal**: Establish the design tokens, Arabic/English direction, and persisted light/dark preferences used by the whole experience.

**Independent Test**: Switch language and theme from a clean browser, verify all current UI text and document direction update, reload, and confirm both choices remain active without a theme flash.

### Tests for User Story 3

- [X] T018 [P] [US3] Write failing locale-switching tests in `apps/web/src/i18n/language-direction.test.tsx`; verify translated content plus document `lang="ar"`/`dir="rtl"` and `lang="en"`/`dir="ltr"`.
- [X] T019 [P] [US3] Write failing persistence tests in `apps/web/src/state/preferences.test.ts`; verify language and theme values survive reload, invalid stored values fall back safely, and both themes are applied.

### Implementation for User Story 3

- [X] T020 [P] [US3] Add light/dark CSS-variable tokens, Routine brand colors, rounded-card/shadow styles, and self-hosted Alexandria, IBM Plex Sans Arabic, and Inter fonts with `font-display: swap` in `apps/web/src/styles/tokens.css`, `apps/web/src/styles/base.css`, `apps/web/src/styles/fonts.css`, `apps/web/public/fonts/Alexandria-Variable.woff2`, `apps/web/public/fonts/IBMPlexSansArabic-Variable.woff2`, `apps/web/public/fonts/Inter-Variable.woff2`, `apps/web/public/fonts/OFL-Alexandria.txt`, `apps/web/public/fonts/OFL-IBM-Plex-Sans-Arabic.txt`, and `apps/web/public/fonts/OFL-Inter.txt`.
- [X] T021 [P] [US3] Add `ar` and `en` i18next namespaces and a language-direction helper in `apps/web/src/i18n/index.ts`, `apps/web/src/i18n/language-direction.ts`, `apps/web/src/i18n/locales/ar/common.json`, and `apps/web/src/i18n/locales/en/common.json`; ensure the helper updates i18next and the document language/direction together.
- [X] T022 [US3] Implement the Zustand preference store and accessible language/theme controls in `apps/web/src/state/preferences.ts` and `apps/web/src/components/LanguageThemeControls.tsx`; persist only validated `ar|en` and `light|dark` values through the shared schemas.
- [X] T023 [US3] Apply the validated saved theme before first paint using `apps/web/public/theme-bootstrap.js` and load that script synchronously before styles from `apps/web/index.html`.
- [X] T024 [US3] Run the focused language/RTL and theme persistence tests in `apps/web/src/i18n/language-direction.test.tsx` and `apps/web/src/state/preferences.test.ts`; confirm reload and invalid-storage cases pass.

**Checkpoint**: Both locales and themes work and persist independently of the shell or Welcome page implementation.

---

## Phase 6: User Story 2 — Use the Workspace Shell on Desktop and Mobile (Priority: P1)

**Goal**: Provide responsive, localized navigation for the dashboard and five future Routine spaces.

**Independent Test**: Render the shell and verify its six destinations and localized credit footer; responsive visibility and non-overlap are covered by the final browser matrix.

### Tests for User Story 2

- [X] T025 [US2] Write failing shell tests in `apps/web/src/components/layout/WorkspaceLayout.test.tsx` for destination labels, localized footer credit, and accessible navigation landmarks.

### Implementation for User Story 2

- [X] T026 [US2] Implement desktop sidebar, mobile bottom navigation, localized footer, and shared workspace layout in `apps/web/src/components/layout/DesktopSidebar.tsx`, `apps/web/src/components/layout/MobileBottomNavigation.tsx`, `apps/web/src/components/layout/LocalizedFooter.tsx`, and `apps/web/src/components/layout/WorkspaceLayout.tsx`; use logical Tailwind utilities and avoid covering page content.
- [X] T027 [US2] Add lazy workspace routes and localized placeholder destinations for Dashboard, Health, Work & Focus, Faith, Self-care, and Culture & Learning in `apps/web/src/app/router.tsx`, `apps/web/src/features/workspace/WorkspaceHomePage.tsx`, and `apps/web/src/features/workspace/PlaceholderPage.tsx`.
- [X] T028 [US2] Run the shell tests in `apps/web/src/components/layout/WorkspaceLayout.test.tsx` and confirm navigation, footer, and locale cases pass.

**Checkpoint**: The same main destinations are reachable from the desktop sidebar and mobile bottom navigation.

---

## Phase 7: User Story 1 — Understand Routine and Choose a Next Step (Priority: P1)

**Goal**: Deliver the public Welcome page and direct visitors to the appropriate account-entry placeholder.

**Independent Test**: Open `/` in English and Arabic; verify the exact product statement, both actions, language/theme controls, localized footer, and reduced-motion behavior.

### Tests for User Story 1

- [X] T029 [US1] Write failing Welcome page tests in `apps/web/src/features/welcome/WelcomePage.test.tsx` for the exact English and Arabic copy, registration/sign-in destinations, controls, and reduced-motion-safe content.

### Implementation for User Story 1

- [X] T030 [US1] Implement the animated public Welcome page and lazy route in `apps/web/src/features/welcome/WelcomePage.tsx`, `apps/web/src/features/welcome/WelcomePage.css`, `apps/web/src/app/router.tsx`, `apps/web/src/i18n/locales/en/common.json`, and `apps/web/src/i18n/locales/ar/common.json`; include the exact requested English statement, its Arabic equivalent, and links to `/register` and `/login`.
- [X] T031 [US1] Run the focused Welcome page tests in `apps/web/src/features/welcome/WelcomePage.test.tsx` and confirm copy, navigation, controls, and reduced-motion cases pass.

**Checkpoint**: A visitor can understand Routine and choose either account-entry path without authentication being part of this phase.

---

## Phase 8: Polish — CI and Final Cross-Cutting Verification

**Purpose**: Make the checks repeatable in GitHub Actions and verify the complete responsive/language/theme matrix.

- [X] T032 [P] Configure Playwright projects, deterministic phone/desktop viewports, web-server startup, and the `test:e2e` script in `playwright.config.ts` and `package.json`.
- [X] T033 [P] Write the end-to-end matrix assertions in `apps/web/e2e/foundation-layout.spec.ts` for phone and desktop, `ar` and `en`, and light and dark themes; verify no navigation/footer overlap and confirm preferences survive reload.
- [X] T034 Add GitHub Actions CI in `.github/workflows/ci.yml` to install with the frozen pnpm lockfile, provision PostgreSQL, apply migrations, and run lint, typecheck, unit/integration tests, and Playwright browser tests; pin actions to full commit SHAs.
- [X] T035 Validate the commands and expected outputs in `specs/001-routine-foundation/quickstart.md`, then run `pnpm test:e2e` and fix the assertions in `apps/web/e2e/foundation-layout.spec.ts` until phone and desktop each pass in both languages and both themes.

**Final Checkpoint**: The full foundation acceptance path is reproducible locally and in CI.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies; complete the root workspace and tooling first.
- **Shared package (Phase 2)**: Depends on Setup; blocks API and web consumers.
- **Database/API structure (Phase 3)**: Depends on the shared package; compose, migrations, API configuration, and root orchestration can proceed in parallel where marked.
- **US4 Health (Phase 4)**: Depends on the API structure and initial migration; tests precede endpoint implementation.
- **US3 Preferences (Phase 5)**: Depends on shared schemas; design tokens and i18n resources can proceed in parallel after test cases are written.
- **US2 Workspace shell (Phase 6)**: Depends on US3 language/theme controls and design tokens.
- **US1 Welcome (Phase 7)**: Depends on US3 preferences and the shared route/layout primitives from US2, following the requested order.
- **CI and final checks (Phase 8)**: Depends on all user stories; CI and Playwright setup precede the final full-matrix run.

### User Story Order and Independent Test Criteria

- **US4 (P2)** is intentionally implemented before web stories because the requested sequence places database/API before design and UI. Independent criterion: 200/connected only for a reachable database with the expected schema marker; 503 for unavailable or pending schema, with no secrets.
- **US3 (P1)**: Language switches update all visible translated text and `html lang/dir`; theme and language persist after reload, and the early bootstrap prevents a theme flash.
- **US2 (P1)**: Desktop and mobile navigation expose the same six destinations, remain accessible, and display the localized footer.
- **US1 (P1)**: Welcome copy and CTA destinations match the spec in both languages; reduced-motion settings preserve content and actions.

### Parallel Opportunities

- **Setup**: T002, T003, and T004 touch separate configuration files after T001.
- **Shared**: T007 and T008 author independent schema test files; T009 follows both.
- **Database/API**: T010, T011, T012, and T013 touch independent files after the workspace exists; T014 waits for all four.
- **US4**: No safe parallel implementation after the contract test; use T015 → T016 → T017.
- **US3**: T018 and T019 test files can be written in parallel; after those tests are in place, T020 and T021 can be implemented in parallel, followed by T022 and T023.
- **US2**: Keep the shared layout components and router task sequential to avoid import conflicts.
- **US1**: Test, page implementation, and focused verification are sequential.
- **Polish**: T032 and T033 can be authored in parallel; T034 depends on both; T035 is last.

### Parallel Execution Examples

```text
After T001, work in parallel:
- T002 pnpm-workspace.yaml
- T003 tsconfig.base.json and workspace tsconfigs
- T004 eslint.config.js and Prettier configuration

After Phase 1, author shared schema tests in parallel:
- T007 packages/shared/src/schemas/preferences.test.ts
- T008 packages/shared/src/schemas/health.test.ts

After the shared package is ready, backend setup can split by file set:
- T010 docker-compose.yml and .env.example
- T011 apps/api/prisma/schema.prisma and initial migration
- T012 apps/api/src/config/env.ts and apps/api/src/lib/prisma.ts
- T013 apps/api/src/app.ts and middleware files

For the preference story, after tests are written:
- T020 apps/web/src/styles/tokens.css and font assets
- T021 apps/web/src/i18n/index.ts and locale resources

After the UI is complete:
- T032 playwright.config.ts
- T033 apps/web/e2e/foundation-layout.spec.ts
```

## Implementation Strategy

### MVP First

The smallest user-facing MVP is **US1 Welcome** after Setup, Shared, US3 preferences/design tokens, and the route/layout primitives required by the requested sequence. It can be demonstrated without account authentication. The full Phase 1 foundation is complete only after US2, US4, CI, and the final matrix also pass.

### Incremental Delivery

1. Complete Setup and Shared schemas.
2. Complete database/API structure and US4 health readiness.
3. Add US3 design system and persisted language/theme.
4. Add US2 responsive shell and placeholders.
5. Add US1 Welcome page and account-entry navigation.
6. Add CI, validate the quickstart, and pass the final browser matrix.

## Notes

- Task IDs are sequential in execution order; `[P]` marks only separate file sets with complete prerequisites.
- User-story task counts: US1 = 3, US2 = 4, US3 = 7, US4 = 3.
- Setup and foundational task count: 14. Polish and cross-cutting task count: 4. Total: 35 tasks.
- This task list plans implementation; it does not create or run the application tests now.
