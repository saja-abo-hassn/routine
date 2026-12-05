# Feature Specification: Routine Project Foundation

**Feature Branch**: Not created (the workspace is not configured with a Git branch)

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Build the foundation of Routine: a working monorepo with a web app shell and an API with a health-check endpoint, connected to a database with migration support. Include the design system (brand colors, Alexandria/IBM Plex Sans Arabic for Arabic, Inter for English, rounded cards, soft shadows), Arabic/English switching with automatic RTL/LTR, light/dark theme switching, both persisted. Include the layout shell: desktop sidebar, mobile bottom navigation, localized footer crediting Eng. Saja Mohammed Abu Hassan. Include the public Welcome page (not a landing page): \"Hello, this is a website helping you clarify your goals and achieve them\" (with Arabic equivalent), animated, with \"Start building your goals\" and \"Sign in\" buttons and language/theme toggles."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Understand Routine and choose a next step (Priority: P1)

As a visitor, I want to understand what Routine helps me do and choose whether to begin or sign in, so I can enter the appropriate account flow.

**Why this priority**: The Welcome page is the public entry point and establishes the product's purpose before account features are available.

**Independent Test**: Open the public Welcome page without an account and verify the promise, both actions, and language and theme controls are available and usable.

**Acceptance Scenarios**:

1. **Given** a visitor opens the public Welcome page in English, **When** the page loads, **Then** it shows “Hello, this is a website helping you clarify your goals and achieve them” and the “Start building your goals” and “Sign in” actions.
2. **Given** a visitor switches the Welcome page to Arabic, **When** the language change takes effect, **Then** it displays “مرحبًا، هذا موقع يساعدك على توضيح أهدافك وتحقيقها” and uses right-to-left reading order and alignment.
3. **Given** a visitor selects either action, **When** the action is activated, **Then** the visitor reaches the corresponding registration or sign-in entry point, with an informative placeholder if that account flow is not yet available.

### User Story 2 - Use the workspace shell on desktop and mobile (Priority: P1)

As a user, I want a consistent navigation shell that adapts to my screen, so I can find the product's main spaces from a desktop or phone.

**Why this priority**: The shell is the structure every private feature will use and must work before those spaces are built.

**Independent Test**: Open the workspace shell at desktop and mobile viewport sizes and verify the appropriate navigation pattern, destinations, and localized footer.

**Acceptance Scenarios**:

1. **Given** the workspace shell is open at a desktop width, **When** the page renders, **Then** a persistent sidebar presents the main destinations and the content area remains usable.
2. **Given** the workspace shell is open at a mobile width, **When** the page renders, **Then** a bottom navigation presents the same main destinations without covering page content.
3. **Given** the locale is English or Arabic, **When** the shell is displayed, **Then** navigation labels and the footer are localized, direction is correct, and the footer credits Eng. Saja Mohammed Abu Hassan.

### User Story 3 - Set and keep display preferences (Priority: P1)

As a visitor or user, I want to choose Arabic or English and a light or dark appearance, so the experience remains comfortable when I return.

**Why this priority**: Language direction and appearance affect every page in the bilingual product and need to be established at the foundation.

**Independent Test**: Change each preference, navigate between the Welcome page and workspace shell, reload, and verify the choices remain active.

**Acceptance Scenarios**:

1. **Given** the visitor selects Arabic or English, **When** the selection is applied, **Then** all visible interface text changes locale and the document direction changes to RTL for Arabic or LTR for English.
2. **Given** the visitor selects light or dark appearance, **When** the selection is applied, **Then** the page colors change to the selected theme while maintaining readable text and controls.
3. **Given** a visitor has selected a language and theme, **When** they reload or move between public and workspace pages in the same browser, **Then** both preferences remain selected.
4. **Given** no saved preference exists or a saved value is invalid, **When** the page loads, **Then** the application uses its documented first-visit defaults and remains usable.

### User Story 4 - Confirm service and data readiness (Priority: P2)

As a maintainer, I want a health check that reflects both the application and its database readiness, so I can tell whether the foundation is operating correctly.

**Why this priority**: The health check and repeatable database setup make the web foundation supportable and prepare it for later features.

**Independent Test**: Start the service with a migrated database and query its health check; then make the database unavailable and verify the reported status changes without exposing secrets.

**Acceptance Scenarios**:

1. **Given** the application and database are available and the schema is current, **When** a maintainer queries the health check, **Then** it reports that the service is ready.
2. **Given** the database is unavailable or its schema is not ready, **When** a maintainer queries the health check, **Then** it reports a not-ready or degraded state without returning credentials or other secret values.
3. **Given** a fresh database, **When** the documented schema migration process is applied, **Then** the database reaches the version required by the application and the health check can report readiness.

### Edge Cases

- A narrow viewport or device rotation must not hide navigation controls or make the footer overlap content.
- Changing language while a menu or control is open must preserve the current page and update text, alignment, and direction together.
- If the preferred display font is unavailable, text must remain legible using an available fallback font.
- When reduced motion is requested by the device, the Welcome page must avoid nonessential animation while keeping its content and actions available.
- A database connection failure must not be reported as a healthy, ready service.
- Reapplying an already-applied migration must not corrupt existing data or create duplicate schema changes.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The project MUST provide a coordinated workspace containing the web experience and its service as parts of one product foundation.
- **FR-002**: The public Welcome page MUST present the exact English product statement supplied in the feature description and its Arabic equivalent: “مرحبًا، هذا موقع يساعدك على توضيح أهدافك وتحقيقها”.
- **FR-003**: The Welcome page MUST provide distinct “Start building your goals” and “Sign in” actions leading to their corresponding account entry points; until those flows are implemented, each destination MUST explain that it is not yet available.
- **FR-004**: The Welcome page MUST include language and theme controls, and MUST use nonessential animation to support the requested animated presentation.
- **FR-005**: The interface MUST provide English and Arabic for all foundation navigation, Welcome content, controls, and footer text.
- **FR-006**: Selecting Arabic MUST set right-to-left direction and appropriate alignment; selecting English MUST set left-to-right direction and appropriate alignment across the current page.
- **FR-007**: A visitor MUST be able to select light or dark appearance, and each selection MUST be reflected by the Welcome page and workspace shell.
- **FR-008**: The selected language and appearance MUST persist when the same visitor reloads the site or moves between its public and workspace pages in the same browser.
- **FR-009**: On first visit, the application MUST use a documented locale default and a documented theme default; invalid saved preferences MUST fall back safely.
- **FR-010**: The design system MUST use the Routine brand palette (#6741B9, #A98AE5, #E9B6D1, #F5F0FC, and #FFFFFF), rounded cards, and soft shadows while preserving readable contrast in both themes.
- **FR-011**: Arabic text MUST use Alexandria with IBM Plex Sans Arabic as an available fallback; English text MUST use Inter with a readable system fallback.
- **FR-012**: The Welcome page and workspace shell MUST respect the visitor's reduced-motion preference.
- **FR-013**: The workspace shell MUST present a desktop sidebar at desktop widths and a bottom navigation at mobile widths. Both patterns MUST expose the same main destinations without obscuring content.
- **FR-014**: The foundation shell MUST include clear placeholder destinations for the Dashboard, Health, Work & Focus, Faith, Self-care, and Culture & Learning spaces; full module behavior is outside this feature.
- **FR-015**: The Welcome page and workspace shell MUST display a localized footer crediting Eng. Saja Mohammed Abu Hassan.
- **FR-016**: The service MUST provide a health-check endpoint that reports application and database readiness, including a non-ready state when the database is unavailable or not current.
- **FR-017**: The health check MUST NOT expose credentials, tokens, or other secret configuration values.
- **FR-018**: The project MUST support versioned database schema migrations that can bring a fresh database to the application's required schema and can be safely reapplied.
- **FR-019**: The foundation MUST provide an app shell and useful loading, unavailable, and failure states for the service and database readiness paths.

### Key Entities

- **Display Preference**: A visitor's selected language and appearance, retained for later visits in the same browser.
- **Schema Migration Record**: The ordered record of database schema changes that have been applied.
- **Service Readiness Status**: The health-check result describing whether the application and required database are ready.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In both supported languages, a first-time visitor can identify Routine's purpose and reach either account entry point using one visible action from the Welcome page.
- **SC-002**: In the supported desktop and mobile layouts, 100% of the defined main destinations remain visible and reachable without navigation covering the page content.
- **SC-003**: In the supported locale and theme combinations, a selected language and appearance remain active after a page reload in the same browser in 100% of acceptance checks.
- **SC-004**: The foundation displays the correct text direction for Arabic and English on the Welcome page and workspace shell in 100% of acceptance checks.
- **SC-005**: A fresh database can be brought to the application's required schema by applying the documented migrations, and repeating the migration operation leaves the schema unchanged.
- **SC-006**: The health check reports ready only when the application and database are ready; a simulated database outage is reported as not ready or degraded without secret values in the response.
- **SC-007**: Visitors using reduced-motion settings can access the same Welcome content and actions without nonessential animation.

## Assumptions

- This is the Project Foundation phase. Account creation, sign-in, dashboard behavior, and the five feature spaces are not implemented here; their destinations may show clearly labeled placeholders.
- English is the first-visit language when no locale preference has been saved. The first-visit theme follows the device preference when available and otherwise uses light appearance.
- Preferences are retained in the current browser without requiring an account and do not follow the visitor to another device.
- Alexandria is the preferred Arabic font, with IBM Plex Sans Arabic as a fallback; Inter is the preferred English font.
- The desktop/mobile breakpoint and exact page content for placeholder destinations will be selected during planning, provided the layouts remain usable on common screen sizes.
- The project plan's core destinations are Dashboard, Health, Work & Focus, Faith, Self-care, and Culture & Learning.
- The service health check is intended for operational readiness checks; its exact route and response shape are determined during planning.
- No authentication, personal productivity records, email delivery, or feature-specific database entities are in scope for this foundation.
