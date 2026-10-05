# Project Context

## Purpose

Quality Control Site Inspection & Monitoring System for the Narmada Water Resources, Water Supply & Kalpsar Department, Quality Control Sub-Division, Jamnagar, Gujarat.

The domain model treats each site as a permanent record. Visits, checklists, observations, measurements, tests, photos, issues, re-inspections, reports, and documents remain linked to that site.

## Technology

- Next.js 16 App Router with React 19
- TypeScript
- Tailwind CSS v4 and shadcn/ui
- Native PostgreSQL access through pg
- JWT sessions using jose
- bcrypt password verification
- Zod validation
- jsPDF and jspdf-autotable for inspection reports
- npm package manager
- ESLint and TypeScript checks
- No automated test framework is currently configured

## Architecture

- Server Components load protected page data through query modules under lib/queries.
- Server Actions under app/actions validate input, enforce roles, mutate PostgreSQL, and revalidate paths.
- proxy.ts performs an optimistic session check and redirects unauthenticated requests.
- lib/auth.ts performs the authoritative session/database check.
- Authenticated route handlers serve uploaded photos, documents, and reports.
- The root layout provides the navbar, sidebar, mobile navigation, and toast notifications.

## Important folders

- app/: routes, layouts, server actions, and file route handlers
- components/: shared navigation, site/map components, and UI primitives
- lib/: authentication, database pool, validation, formatting, PDF generation, types, and queries
- db/migrations/: PostgreSQL schema
- db/seed.sql: demo/reset data; destructive and not suitable for production execution
- scripts/: migration and seed runners
- public/: static assets
- storage/: local uploaded artifacts; ignored by Git

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| DATABASE_URL | Yes | PostgreSQL/Neon connection string |
| AUTH_SECRET | Yes | JWT signing and verification secret, minimum 32 characters |

.env.local is used for this machine and is ignored by Git. Secret values are intentionally not documented here.

## Database status

The configured Neon database is reachable read-only and contains the expected 15 application tables. It currently contains a sparse dataset rather than the repository seed dataset. No migration, seed, reset, truncate, drop, or schema mutation was executed.

There is no migration metadata table. The repository migration and live schema are inconsistent around re-inspections: the live table has no visit_id, while the repository query inserts it and the repository migration refers to it in a trigger definition.

## Authentication and authorization

- Public route: /login
- Protected pages and file routes call requireAuth().
- Mutations generally require ADMIN or OFFICER.
- Site deletion requires ADMIN.
- VIEWER is intended to be read-only.
- Resource-level ownership checks still need strengthening for checklist updates, issue status updates, and photo deletion.

## Known issues

1. Re-inspection migration/query mismatch must be resolved without altering existing data.
2. Some mutation actions are not connected to lifecycle UI.
3. Several mutation paths do not verify that the target record belongs to the requested site.
4. Zod UUID validation rejects the repository's seeded UUID-shaped identifiers.
5. File storage is local filesystem storage and is not durable or multi-instance safe.
6. Missing uploaded artifacts return placeholder content instead of a 404.
7. The seed script truncates application data.
8. The application has no automated tests.
9. The site and visit pages load more data than the selected view needs.

## Development commands

    npm install
    npm run dev
    npm run lint
    npx tsc --noEmit
    npm run build

Database scripts exist as npm run db:migrate and npm run db:seed, but they must not be run against the existing Neon database without an explicit, data-preserving migration plan.

## Current verification

- Dependencies installed with npm.
- Dev server responds on /login.
- Unauthenticated protected routes redirect to /login.
- An authenticated dashboard request returned HTTP 200.
- Neon connectivity and schema metadata were verified without mutation.
- Lint, TypeScript, and production build pass with local environment configuration.
