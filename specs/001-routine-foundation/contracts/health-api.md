# Health API Contract

## `GET /api/v1/health`

Unauthenticated readiness endpoint for local tooling, CI, and deployment checks. It confirms both database connectivity and compatibility with the schema version expected by the API. The route does not expose connection strings, SQL errors, tokens, or configuration values.

### Ready response

**HTTP 200** when the database responds and the schema-version marker matches the running API.

```json
{
  "status": "ok",
  "service": "routine-api",
  "dependencies": {
    "database": "connected"
  },
  "checkedAt": "2026-12-04T12:00:00.000Z"
}
```

### Not-ready response

**HTTP 503** when the database probe fails or the schema marker is absent/mismatched. `database` is `unavailable` for a failed connection and `migration_pending` for an incompatible schema. The public body contains no internal error details.

```json
{
  "status": "degraded",
  "service": "routine-api",
  "dependencies": {
    "database": "migration_pending"
  },
  "checkedAt": "2026-12-04T12:00:00.000Z"
}
```

### Shared schema

`packages/shared/src/schemas/health.ts` exports `HealthResponseSchema` and its inferred type. The API validates the response shape before sending it; consumers may validate the response with the same schema.

### Operational behavior

- The endpoint is mounted under `/api/v1` and accepts GET only.
- The DB probe is bounded by a short timeout; on timeout it is treated as unavailable.
- Internal failures are sent to the centralized error handler and Pino logs with sensitive values redacted.
- The exact allowed browser origin is configured per environment. CORS is not authentication and does not block non-browser callers.
- No cookies or credentials are required for this endpoint in Phase 1.
