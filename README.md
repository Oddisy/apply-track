# ApplyTrack

ApplyTrack is a job application management platform for organizing companies, tracking applications, managing follow-ups, and understanding job search progress. The idea came from my own experience managing applications across spreadsheets and wanting a single place to keep the process organized.

**Live demo:** [apply-track-indol-seven.vercel.app](https://apply-track-indol-seven.vercel.app/login)

## Features

- Account registration, email verification, secure sign-in, and session renewal.
- Company and job application management.
- Application search, status filtering, and pagination.
- Dashboard analytics with date filtering, status and activity charts, and interview and offer rate insights.
- Upcoming and overdue follow-up tracking.
- CSV and Excel application import with a downloadable template, preview, row validation, company matching and creation, duplicate detection, progress, and partial failure reporting.
- Responsive interface for desktop and mobile.

## Technology

| Technology | Role |
| --- | --- |
| Next.js App Router | Application UI, server rendering, and Backend for Frontend (BFF) route handlers |
| TypeScript | Application and API types |
| Tailwind CSS v4 | Styling and design tokens |
| shadcn/ui patterns, Radix UI, Lucide | Locally maintained accessible UI primitives and icons |
| TanStack Query | Account-scoped server state, caching, and invalidation |
| React Hook Form and Zod | Form state and shared client/server input validation |
| Anythink | Authentication, project APIs, and persistent entity storage |
| PapaParse | CSV parsing |
| SheetJS (`xlsx`) | Excel workbook parsing |
| Vercel | Live application hosting |

## Architecture

The browser talks to same-origin Next.js route handlers. Those handlers validate requests, manage the session boundary, and call Anythink with the user's bearer token. The browser never receives Anythink credentials.

```mermaid
flowchart LR
  B[Browser UI\nReact and TanStack Query] -->|Same-origin requests| N[Next.js BFF\nPages and route handlers]
  N -->|User bearer token\nValidated API calls| A[Anythink API]
  A -->|Auth, entities, persistence| D[(Anythink project data)]
  N -->|HttpOnly session cookies| B
```

The BFF centralizes input validation, error handling, CSRF checks, session renewal, and ownership checks. This keeps provider tokens out of client code and gives the UI one same-origin API, with an extra network hop as the trade-off. Session cookies are `HttpOnly` and `SameSite=Lax`; production uses `Secure` host cookies. Access sessions can be renewed with the refresh token, and logout clears the local session.

Entity reads are filtered by the authenticated user's profile ID, and returned records are checked against that owner. Create operations attach the server-derived owner; mutations first verify record ownership. This protects requests passing through ApplyTrack. Anythink's own row-level permissions must also be configured and independently verified for direct API access.

For imports, PapaParse and SheetJS parse CSV and Excel files in the browser for preview. The BFF validates the submitted rows again, matches companies by normalized name, creates missing companies, and detects duplicates using company, job title, and application date. It processes rows sequentially within bounded batches of up to 20; each API request accepts at most 200 rows. Row failures are returned alongside successes. Duplicate detection is read-before-write, so simultaneous imports from separate sessions are not made atomic by this feature.

See [docs/architecture.md](docs/architecture.md) and [docs/application-import.md](docs/application-import.md) for implementation details.

## Getting started

### Prerequisites

- Node.js 20 or later and npm.
- An Anythink project with its API base URL and organization/project ID.
- A configured Anythink data model and authentication flow (see below).

### Install and configure

```bash
git clone https://github.com/Oddisy/apply-track.git
cd apply-track
npm install
```

Copy `.env.example` to `.env.local`, then set the required server-only variables:

```dotenv
ANYTHINK_API_BASE_URL=<your Anythink API base URL>
ANYTHINK_ORG_ID=<your Anythink organization or project ID>
```

Do not commit `.env.local` or put secrets in `NEXT_PUBLIC_*` variables. Configure the same variables in the Vercel project environment for deployments.

### Anythink project configuration

Use an Anythink project that supports the documented sign-in, registration, email confirmation, token refresh, logout, user profile, and entity endpoints. The configured ID is used under `/org/{id}`. Create `company` and `application` entities accessible to authenticated users, with fields compatible with the schemas in `src/features/companies/schema.ts` and `src/features/applications/schema.ts`. Applications reference a company; both entities use an `owner` text field containing the authenticated profile ID. Ensure Anythink enforces row-level access for this ownership model. The BFF checks ownership for its own requests, but provider-side rules are required to protect direct API access.

Review the open checks in [docs/company-verification.md](docs/company-verification.md) and [docs/application-verification.md](docs/application-verification.md) before using an independently configured project with real data.

### Run locally

```bash
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

Other commands:

```bash
npm run typecheck
npm run lint
npm run build
npm run start
npm run test:session
```

`test:session` is a Node test command and expects a production build first, as described in the test file and project scripts.

## Project structure

```text
src/
  app/                 App Router pages, layouts, and API route handlers
  components/ui/       Shared UI primitives
  features/             Auth, companies, applications, and dashboard features
  lib/server/           Server-only Anythink integration
  types/                Third-party type declarations
docs/                   Architecture and verification notes
  screenshots/          Application UI screenshots
tests/                  Analytics and session tests
```

## Technical decisions

- **Next.js BFF:** API calls stay same-origin, and provider credentials remain on the server. The added hop enables centralized validation and session handling.
- **Server-managed sessions:** HttpOnly cookies and server-side token renewal keep access and refresh tokens out of browser JavaScript. Session changes clear account data in the client cache.
- **Ownership enforcement:** The BFF derives the owner from the verified session and checks ownership on reads and mutations. Provider-level row permissions remain necessary for direct API isolation.
- **Server state:** TanStack Query caches account-scoped collections and invalidates them after successful mutations. Forms keep transient edits in React Hook Form.
- **Reusable UI:** Shared, locally maintained shadcn/ui-style primitives use Radix UI; feature-specific workflows live beside their schemas and data clients.
- **Import processing:** PapaParse and SheetJS cover the two file formats without adding a server-side file upload path. Zod validates both preview data and server requests. Sequential processing avoids duplicate races within a request; bounded batches allow visible progress and limit each request's work. The trade-off is that multiple batches repeat server-side directory reads.

## Screenshots

### Dashboard

![ApplyTrack dashboard overview](docs/screenshots/dashboard.png)

### Applications

![Applications list](docs/screenshots/applications.png)

### Companies

![Company management list](docs/screenshots/companies.png)

### Import preview

![CSV and Excel import preview with row validation](docs/screenshots/application-import-preview.png)

## Current limitations and verification

- The import feature has not yet been exercised end-to-end against a configured Anythink project. Live provider behavior, including entity field compatibility, needs verification.
- Duplicate checks cannot guarantee uniqueness across simultaneous requests from separate sessions because the backing API exposes no atomic uniqueness operation for this feature.
- A company can remain in the directory when its creation succeeds but its application write fails; the row reports the failure and a retry reuses the company.
- Provider-side row-level ownership enforcement and two-account isolation checks remain open. See the application and company verification documents.
- TypeScript typechecking passed during implementation. The automated test suite was not run for this README update; the session and analytics tests are available under `tests/`.

## Author

**Odunayo Ogunleye**

GitHub: [Oddisy](https://github.com/Oddisy)
