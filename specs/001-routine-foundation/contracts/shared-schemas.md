# Shared Zod Schemas

`packages/shared` contains dependency-light schemas and inferred TypeScript types used by both web and API workspaces.

## UI Preferences

- `LanguageSchema`: `"ar" | "en"`.
- `ThemeSchema`: `"light" | "dark"`.
- `DisplayPreferencesSchema`: `{ language, theme, version }`, with version `1`.
- Invalid localStorage data is discarded and replaced by documented defaults; it is never trusted as an arbitrary CSS value or document attribute.

## Health Response

- `HealthStatusSchema`: `"ok" | "degraded"`.
- `DatabaseReadinessSchema`: `"connected" | "unavailable" | "migration_pending"`.
- `HealthResponseSchema`: `{ status, service: "routine-api", dependencies: { database }, checkedAt }`.
- A `"ok"` response requires `database: "connected"`; all other database states require `status: "degraded"`.

The schemas define transport-safe values only. They do not import Express, Prisma, React, or browser APIs, preventing a dependency cycle between workspaces.
