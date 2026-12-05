# Routine (روتين) — Project Plan

> **Tagline:** Your life, your goals, your routine. | رتّب يومك، واصنع نسختك الأفضل.
> **Owner:** Eng. Saja Mohammed Abu Hassan
> **Method:** Spec-Driven Development with [GitHub Spec Kit](https://github.com/github/spec-kit). One phase = one spec = one feature branch.

---

## Executive Summary

**Routine** is a bilingual (Arabic/English) personal productivity and lifestyle platform that helps people clarify their goals and build a daily routine that supports them. After signing in, users get a dashboard with five personal development spaces, tied together by a customizable daily/weekly routine and a streak system that rewards consistent activity.

### The five spaces

| Space | What users do |
|---|---|
| **Health** | Track height, weight and target weight; plan 3 meals + 2 snacks daily; plan workouts (type, days per week); keep a workout video library; see monthly weight progress |
| **Work & Focus** | Monthly/weekly/daily calendar, tasks with priorities and deadlines, appointments, reminders |
| **Faith** | Morning, evening and sleep Adhkar; Quran reading/memorization tracker; reflections and favorite verses |
| **Self-care** | Skin, hair and body routines; daily water tracker with a customizable target |
| **Culture & Learning** | Books (with progress and takeaways), articles, podcasts |

### Core differentiators
- **Integrated routine:** an hourly daily planner where every activity links to a space; completing it updates that space, the streak and the dashboard.
- **Streaks:** a monthly activity heatmap and a fresh monthly chain. A day counts only when a real activity is completed, not just a login.
- **Bilingual by design:** full Arabic RTL and English LTR, light/dark themes, PDF reports in both languages.
- **Private by default:** every record is scoped to its owner.

### Brand & experience
Purple, lavender, pink and white (`#6741B9`, `#A98AE5`, `#E9B6D1`, `#F5F0FC`, `#FFFFFF`), suitable for all users. Rounded cards, soft shadows, smooth animations with reduced-motion support. Mobile-first, fast, and accessible. A localized copyright footer credits Eng. Saja Mohammed Abu Hassan on every page.

### Technology
- **Frontend:** React, TypeScript, Vite, React Router, Tailwind, Motion, TanStack Query, Zustand, React Hook Form + Zod, i18next, Recharts
- **Backend:** Node.js, Express, TypeScript, PostgreSQL, Prisma, Redis + BullMQ, Zod, Argon2id, Pino
- **Testing:** Vitest, React Testing Library, Supertest, Playwright
- **Hosting:** Vercel (web), Render/Railway (API), managed PostgreSQL and Redis
- **API:** REST under `/api/v1`

### Success criteria
A production-ready, secure, responsive, bilingual platform where each feature has: UI, API, database operations, validation, loading/error states, tested responsive layout, tested AR/EN layouts, verified data ownership, and passing tests.

---

## How We Work with Spec Kit

```bash
uv tool install specify-cli --from git+https://github.com/github/spec-kit.git
specify init routine --integration claude
```

Once: `/speckit.constitution`. Then for every phase:

```
/speckit.specify → /speckit.clarify → /speckit.plan → /speckit.tasks → /speckit.analyze → /speckit.implement
```

Specs describe **what and why**; the tech stack goes in the constitution and `/speckit.plan`. Merge each phase to `main` before starting the next. (Some agents use `/speckit-*` instead of `/speckit.*`.)

### Constitution (paste into `/speckit.constitution`)

```
Create the constitution for "Routine" (روتين), a bilingual personal productivity platform.
1. Security & privacy: all private data scoped to the authenticated user ID; Argon2id, HTTP-only secure cookies, rate limiting, Zod validation, CORS, CSRF.
2. Bilingual: Arabic + English, full RTL/LTR, no hardcoded strings, correct date/time formats, persisted language and theme. User content stays in its original language.
3. Mobile-first and responsive.
4. Performance: lazy loading, code splitting, pagination, indexes, caching; animations respect prefers-reduced-motion.
5. Accessibility: contrast, keyboard navigation, semantic HTML, light/dark modes.
6. Clean architecture: routes → controllers → services → validation → data access; strict TypeScript; no business logic in controllers.
7. Testing: Vitest, RTL, Supertest, Playwright; every feature tests happy path, validation and data isolation.
8. Definition of Done: UI, API, DB, validation, loading/error states, responsive, AR+EN, ownership verified, tests pass.
9. Religious content only from verified texts.
10. Branding: #6741B9, #A98AE5, #E9B6D1, #F5F0FC, #FFFFFF; footer credits Eng. Saja Mohammed Abu Hassan.
Stack: React+TS+Vite, Tailwind, Motion, TanStack Query, Zustand, RHF+Zod, i18next, Recharts; Node+Express+TS, PostgreSQL, Prisma, Redis+BullMQ, Pino; monorepo apps/web, apps/api, packages/shared; API prefix /api/v1.
```

---

## Phase Overview

| # | Phase | Depends on | Outcome |
|---|---|---|---|
| 1 | Project Foundation | — | Monorepo, design system, i18n, themes, layout, Welcome page |
| 2 | Authentication | 1 | Register, verify, login, reset, protected routes |
| 3 | Dashboard & Settings | 2 | Dashboard, five cards, goals, account settings |
| 4 | Health | 3 | Profile, weight, meals, workouts, videos |
| 5 | Work & Focus | 3 | Calendar, tasks, events, reminders |
| 6 | Faith | 3 | Adhkar, Quran tracker, reflections |
| 7 | Self-care | 3 | Care routines, water tracker |
| 8 | Culture & Learning | 3 | Books, articles, podcasts |
| 9 | Routine System | 4–8 | Weekly and daily planner linked to modules |
| 10 | Progress & Streaks | 9 | Heatmap, streaks, monthly chain, charts |
| 11 | Notifications & PDF Reports | 5, 9, 10 | Reminders, bilingual PDF reports |
| 12 | Hardening & Deployment | all | E2E, security, performance, production |

Phases 4–8 are independent of each other and can be done in any order after Phase 3.

---

## Phase 1 — Project Foundation
**Goal:** A running skeleton everything else builds on.
**Scope:** Monorepo; web shell; API with health check; database with migrations; design system and typography; AR/EN with RTL/LTR; light/dark themes; layout (desktop sidebar, mobile bottom nav, localized footer); public Welcome page.
**Done when:** One command runs everything locally; CI passes lint, typecheck and tests; shell looks right on phone and desktop, in both languages and both themes.

<details><summary>/speckit.specify prompt</summary>

```
Build the foundation of Routine: a working monorepo with a web app shell and an API with a health-check endpoint, connected to a database with migration support. Include the design system (brand colors, Alexandria/IBM Plex Sans Arabic for Arabic, Inter for English, rounded cards, soft shadows), Arabic/English switching with automatic RTL/LTR, light/dark theme switching, both persisted. Include the layout shell: desktop sidebar, mobile bottom navigation, localized footer crediting Eng. Saja Mohammed Abu Hassan. Include the public Welcome page (not a landing page): "Hello, this is a website helping you clarify your goals and achieve them" (with Arabic equivalent), animated, with "Start building your goals" and "Sign in" buttons and language/theme toggles.
```
</details>

## Phase 2 — Authentication
**Goal:** Secure accounts.
**Scope:** Registration, email verification, login with remember-me, logout, forgot/reset password with expiring links, session expiry and rotation, rate limiting, protected routes, first-login welcome message ("Let's start building your goals and your daily routine").
**Done when:** Full auth flow works in both languages; errors never reveal whether an email exists; unauthenticated users cannot reach private pages.

<details><summary>/speckit.specify prompt</summary>

```
Users can create an account (full name, email, password, confirm password), verify their email, sign in (with remember-me), sign out, request a password reset by email, set a new password via a secure expiring link, and stay signed in via secure sessions that expire and rotate. Unauthenticated users cannot reach private pages; signed-in users skip auth pages. Failed logins and reset requests are rate limited. Errors never reveal whether an email exists. Forms validate inline in both languages. After first login, show an animated welcome sentence "Let's start building your goals and your daily routine", then enter the dashboard.
```
</details>

## Phase 3 — Dashboard & Account Settings
**Goal:** The home users return to every day.
**Scope:** Greeting, date, daily progress, five animated cards, quick actions, goals management, routine/calendar placeholders; settings (profile, password, language, theme, notifications, data export, delete account).
**Done when:** Dashboard is responsive with empty states; settings persist; account deletion removes all user data.

<details><summary>/speckit.specify prompt</summary>

```
After sign-in, users land on a dashboard with a personalized greeting, today's date, an overall daily progress indicator, five animated cards (Health, Work & Focus, Faith, Self-care, Culture & Learning) each opening its own dedicated space, quick actions, and placeholder areas for the daily routine and monthly activity calendar. Users can set and manage personal goals. Account settings: edit profile, change password, language, theme, notification preferences, export personal data, delete account (with confirmation). Cards show real progress once modules exist and an empty state before that.
```
</details>

## Phase 4 — Health
**Goal:** Healthy body tracking.
**Scope:** Height, weight, target weight and ideal-weight guidance; weight log with monthly progress charts; meals (3 + 2 snacks daily); workout plan (type, days per week, default 3); workout completion log; workout video library with embeds.
**Done when:** All entries are private, charted correctly, and usable on mobile.

<details><summary>/speckit.specify prompt</summary>

```
A Health space where users enter height, weight and target weight, and see ideal-weight guidance; log weight over time and see monthly gain/loss charts; plan daily meals (breakfast, lunch, dinner, two snacks) and choose what to eat each day; plan workouts (type and days per week, default 3) and log completions; keep a personal workout video library with YouTube and other links with embedded playback where supported; see exercise completion history.
```
</details>

## Phase 5 — Work & Focus
**Goal:** Organize work and time.
**Scope:** Monthly/weekly/daily calendar; tasks (priority, deadline, status); events with times; custom reminders; productivity summaries.
**Done when:** Users can pick any date, manage its tasks and events, and see completed vs pending.

<details><summary>/speckit.specify prompt</summary>

```
A Work & Focus space with monthly, weekly and daily calendar views. Users add tasks (priority, deadline, status) and events/appointments (date, start/end time), pick any date to see and edit what's due, mark tasks complete, and set custom reminders (e.g. 30 minutes before). Show daily and weekly productivity summaries.
```
</details>

## Phase 6 — Faith
**Goal:** A daily spiritual companion.
**Scope:** Morning, evening, sleep Adhkar from verified texts with daily completion; Quran reading/memorization/understanding tracker; reflections; favorite verses; daily spiritual progress.
**Done when:** Adhkar content is verified and cited; trackers save per user.

<details><summary>/speckit.specify prompt</summary>

```
A Faith space with morning, evening and sleep Adhkar from verified texts with daily completion checkboxes; a Quran tracker for what the user read, memorized and understood (surah and verse ranges, dates); personal reflections and favorite verses; daily spiritual progress summary.
```
</details>

## Phase 7 — Self-care
**Goal:** Personal care habits.
**Scope:** Custom skin (morning/evening), hair and body routines; daily tick-off; water tracker with healthy default target, customizable, quick-add and progress ring; completion summaries.
**Done when:** Routines and water logs persist daily and roll into summaries.

<details><summary>/speckit.specify prompt</summary>

```
A Self-care space where users build their own routines for skin (morning/evening), hair and body with custom steps and schedules, and tick them off daily. Include a daily water tracker with a healthy default target that users can customize, quick-add buttons and a progress ring. Show daily and weekly care completion.
```
</details>

## Phase 8 — Culture & Learning
**Goal:** Reading and learning library.
**Scope:** Books (author, pages, progress, dates, takeaways); articles (URL, status, notes); podcasts (episode, link, status, notes); status filters and overall progress.
**Done when:** All three libraries support add, edit, delete, filter and notes.

<details><summary>/speckit.specify prompt</summary>

```
A Culture & Learning space with three libraries. Books: title, author, total pages, current page, progress, start/finish dates, notes on what the user gained. Articles: title, URL, reading status, notes. Podcasts: name, episode, link, listening status, notes. Users can filter by status and see overall progress.
```
</details>

## Phase 9 — Routine System
**Goal:** The heart of the product.
**Scope:** Weekly planner (day, time, linked space, recurrence, edit/delete/reorder, per-week customization); daily hourly planner; completion updates the linked module, routine, history and dashboard; history is immutable after routine changes.
**Done when:** Completing a workout updates Health, daily completion, history and dashboard; past records survive routine edits.

<details><summary>/speckit.specify prompt</summary>

```
A weekly planner where users create activities with day, start/end time, and a link to one of the five modules, with recurrence, edit, delete, reorder and per-week customization. A daily planner showing today's date and an hourly timeline with category and completion status. Completing an activity updates the linked module, daily routine completion, activity history and dashboard stats. Past completed activities remain unchanged when the weekly routine changes later.
```
</details>

## Phase 10 — Progress & Streaks
**Goal:** Motivation through consistency.
**Scope:** Monthly heatmap with color levels; active-day rule (at least one completed activity); current and longest streak; active days per month; monthly chain that resets each month with history kept; charts and summaries on the dashboard.
**Done when:** Streak logic is tested across month boundaries and time zones.

<details><summary>/speckit.specify prompt</summary>

```
A monthly activity calendar/heatmap where each day is colored by progress level; a day counts as active only when at least one qualifying activity is completed (not just login). Show current streak, longest streak, active days per month, monthly summaries and charts, with a fresh monthly chain that resets each month while history is preserved. Surface it on the dashboard.
```
</details>

## Phase 11 — Notifications & PDF Reports
**Goal:** Reminders and shareable progress.
**Scope:** Task, appointment, workout, routine and custom reminders via browser notification (explicit permission) and optional email at user-chosen times; PDF reports (daily, weekly, monthly) in Arabic or English with correct RTL; optional report history.
**Done when:** Scheduled reminders fire reliably; Arabic PDFs render correctly.

<details><summary>/speckit.specify prompt</summary>

```
Users get reminders (tasks, appointments, workouts, routine activities, custom) by browser notification (with explicit permission) and optionally email, at times they choose. Users can generate PDF reports (daily, weekly, monthly; workouts, weight, reading, habits, streaks) in Arabic or English with correct RTL layout, and optionally see report history.
```
</details>

## Phase 12 — Hardening & Deployment
**Goal:** Production readiness.
**Scope:** E2E tests of core flows in both languages and themes on mobile and desktop; data-isolation tests across all modules; security review; performance audit (bundle, queries, mobile Lighthouse); monitoring, logging, backups; deployment (Vercel, Render/Railway, managed Postgres and Redis, email, HTTPS, domain, env vars, production migrations).
**Done when:** Live on the production domain, monitored, backed up, with all Definition-of-Done checks passed.

<details><summary>/speckit.specify prompt</summary>

```
Prepare Routine for production: end-to-end tests of core flows in both languages and themes on mobile and desktop, user-data isolation tests across all modules, a security review, a performance audit (bundle size, queries, Lighthouse mobile), error monitoring, logging, backups, and deployment (frontend on Vercel, API on Render/Railway, managed Postgres, Redis, transactional email, HTTPS, domain, env vars, production migrations).
```
</details>

---

## Definition of Done (every phase)

1. UI implemented
2. API implemented
3. Database operations work
4. Validation complete
5. Loading and error states
6. Responsive layout tested
7. Arabic and English layouts tested
8. Data ownership verified
9. Relevant tests pass
