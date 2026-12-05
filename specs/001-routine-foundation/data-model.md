# Data Model: Routine Project Foundation

This phase has no authenticated users or user-owned productivity records. It stores display preferences in the visitor's browser and uses one small database marker to make schema readiness explicit.

## Display Preferences

**Purpose**: Retain the visitor's language and theme across reloads and navigation in the same browser.

| Field | Type | Validation | Default |
|---|---|---|---|
| `language` | `"ar" \| "en"` | Shared Zod enum | `"en"` |
| `theme` | `"light" \| "dark"` | Shared Zod enum | System preference if available; otherwise `"light"` |
| `version` | integer | Must equal the supported preference record version | `1` |

**Persistence**: One namespaced localStorage record, `routine.ui-preferences.v1`. The Zustand store and pre-paint theme bootstrap use the same key and validation rules. Corrupt, unsupported, or missing data falls back to defaults. No preference is sent to the API.

## Schema Version Marker

**Purpose**: Report a database that is reachable but not compatible with the running API as not ready.

| Field | Type | Validation | Notes |
|---|---|---|---|
| `id` | fixed string | Exactly `"routine"` | Enforces one singleton row |
| `schemaVersion` | positive integer | Must equal the API's expected version | Initial migration writes `1`; each later migration updates it with the schema change |
| `updatedAt` | timestamp | Database-generated or migration-set | Updated when the marker changes |

**Persistence**: PostgreSQL through Prisma. The initial migration creates the marker table and singleton row. This row supplements, but does not replace, Prisma's `_prisma_migrations` history. Application code does not expose a general CRUD operation for it.

## Prisma Migration Record

Prisma owns the migration history table and records each migration's name, checksum, and execution state. It is managed only by Prisma migration commands; it is not an application domain entity and is not returned by the API.

## Service Readiness Snapshot

**Purpose**: A computed, non-persistent result returned by the API health endpoint.

| Field | Type | Meaning |
|---|---|---|
| `status` | `"ok" \| "degraded"` | Overall readiness |
| `service` | string literal | Identifies the Routine API |
| `dependencies.database` | `"connected" \| "unavailable" \| "migration_pending"` | Database connection and schema-marker result |
| `checkedAt` | ISO-8601 timestamp | Time the readiness check completed |

**State transitions**: `ok/connected` becomes `degraded/unavailable` when the DB probe fails, or `degraded/migration_pending` when the schema marker is absent or mismatched. It returns to `ok/connected` after connectivity and schema compatibility are restored.

## Relationships

- Display Preferences are local to a browser and have no account or database relationship.
- The Schema Version Marker is updated by ordered schema migrations.
- Service Readiness Snapshot reads the database and marker but is never persisted.
