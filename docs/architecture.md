# ApplyTrack architecture

## Application boundaries

Next.js App Router pages and layouts default to Server Components. The root layout mounts a small client provider for TanStack Query and a Sonner toaster. Each mounted provider owns its query cache, so server renders never share a global cache. Query defaults apply until a feature needs a different freshness policy.

Keep routing and composition in `src/app`, reusable primitives in `src/components/ui`, and server integrations in `src/lib/server`. As features arrive, colocate their forms, schemas, queries, and domain logic under `src/features/<feature>`. Create a feature directory with its first implementation.

## Anythink boundary

Next.js acts as the Backend for Frontend so browser JavaScript never needs an Anythink token. Same-origin handlers centralize validation, session cookies and error filtering. This adds a network hop for browser requests. Server Components call the integration directly. User requests use only that user's credentials.

Copy `.env.example` to `.env.local` for development. Set both variables in the deployment environment. The `server-only` guard blocks client imports. Zod validates configuration on use, so unrelated pages can build without backend access.

`anythinkFetch` accepts root-relative paths and returns the native Fetch Response. Callers check status and validate payloads against documented contracts. Disabling caching and redirects avoids sharing private responses or forwarding credentials to another origin, at the cost of extra requests.

## Authentication

The [Anythink sign-in guide](https://docs.anythink.cloud/guides/authentication/sign-in) defines the contracts under `/org/{project_id}`. Forms and handlers share Zod validation. Registration treats the observed duplicate-specific 500 like the plain-text success to limit account disclosure. Other 500s produce a generic failure. Resend accepts Anythink's empty 204 response.

Auth POSTs require a matching Origin, JSON and a custom header to prevent CSRF. Proxies must preserve the public host and scheme. Responses use `private, no-store` and omit upstream errors and tokens. Both cookies are HttpOnly, SameSite=Lax and scoped to `/` so server pages can detect a renewable session. Production requires HTTPS and uses Secure cookies with the `__Host-` prefix.

The dashboard and session API call `GET /org/{project_id}/users/me` with the user's bearer token. Access requires HTTP 200 and a valid, active profile. Live checks returned 401 with `application/problem+json` for both missing and invalid bearer tokens. The BFF rejects 401 and 403 without parsing the error body. Unexpected statuses, malformed profiles and outages withhold private data and report temporary unavailability.

This adds one provider call per access check. The project's `POST /auth/v1/validate-token` documentation lists a 200 result without defining how to distinguish valid and invalid tokens, so ApplyTrack does not use it.

Access expires after `expires_in` seconds. With only a refresh token or a rejected access token, protected pages withhold private content while a POST rotates the single-use token pair and verifies the new session. A successful renewal reloads the current route. Concurrent callers in a tab share one renewal promise. Web Locks serialize session changes across supporting tabs. The refresh cookie lasts 30 days. Logout clears both cookies locally even if provider revocation fails.

Login, logout and failed renewal clear TanStack Query and replace the document to discard router state. BroadcastChannel signals other tabs to clear and reload without transmitting credentials. Restoring a page from the browser's back-forward cache also triggers revalidation.

## Authenticated workspace

The `(workspace)` route group shares navigation and account controls across `/dashboard`, `/companies` and `/applications`. Layouts persist during navigation, so each page also checks its session. React's `cache` deduplicates the profile lookup within one server render. Only display names and email reach the navigation component.

The shared workspace client retries once after session renewal. The server wrapper checks CSRF on mutations, verifies the session and binds Anythink calls to the authenticated user. The company lookup verifies both record ID and owner before returning display fields.

## Applications

The BFF maps `/api/applications` to `/entities/application/items`. It filters by the signed-in profile ID as text, checks every returned owner and verifies the record ID and ownership before a detail read, update or deletion. Strict input validation rejects a browser-supplied owner. Only creation writes the server-derived owner. Both create and edit verify the selected company's ID and ownership with a fresh server read.

The application editor shares the account-scoped company query. Expanded company objects are reduced to IDs. Only the authenticated company directory supplies company names. The BFF validates each owner-filtered page before returning the collection. Search across titles, companies and notes and exact status filtering precede ten-row pagination. Successful mutations invalidate the account's application query. Empty 204 responses are never parsed.

ApplyTrack requires a company, title and nonblank status. The editor suggests statuses already present in the user's records without imposing an undocumented enum. The live list returned `items` with expanded company objects and local midnight timestamps for both calendar dates. On list and detail reads, the server removes the exact `T00:00:00` suffix before validating the calendar day. Forms and writes keep `YYYY-MM-DD` without timezone conversion. Empty dates are omitted on creation, and clearing a saved date sends `null`. The project's required fields, date clearing, status restrictions and provider-side isolation need [live verification](application-verification.md).

## Companies

The BFF uses the signed-in user's bearer token for both `/users/me` and `/entities/company/items`. Create and update accept only a nonblank `name`. The server sets the small-text `owner` to the decimal profile ID on create and sends only `name` on update. It checks every list row and reads the record to check its ID and owner before returning, changing or deleting it. Mutations reuse the authentication CSRF checks. The browser's account header only detects stale tabs.

This owner convention still needs [two-account verification](company-verification.md). Anythink [record grants](https://docs.anythink.cloud/guides/authentication/groups-and-row-level-security) are separate from a text field. The BFF cannot prevent direct API writes or make its ownership check and the following mutation atomic. Provider enforcement is essential.

The BFF requests owner-filtered pages of 500, validates the project's `data` or [standard `items`](https://docs.anythink.cloud/reference/rest-api) envelope and returns only display fields. The browser searches the full directory and paginates ten rows at a time. This avoids assuming substring filter support but increases initial transfer for large directories. TanStack Query scopes data by account, discards inactive results and invalidates after writes. A 401 triggers the shared renewal flow and at most one retry.

## UI and forms

Tailwind v4 tokens in `src/app/globals.css` define the light palette, typography, and radii. The project owns the shadcn/ui component source, which allows local customization and requires reviewing upstream changes. Use Lucide for icons and React Hook Form with the Zod resolver for feature forms. Revalidate untrusted input on the server.
## Dashboard analytics

The overview reuses the account-scoped application and company queries used by the directories. Both BFF collections fetch every owner-checked page. Application and company mutations invalidate their respective query keys. A short 30-second stale window lets dashboard shortcuts and directory links reuse fresh data while account keys and the existing session-change cache clearing preserve isolation.

Date filters select records by application date using the local calendar day, inclusive of today. Undated applications count in all-time totals and status breakdowns, and are omitted from bounded ranges and activity. Follow-ups and company totals always span all dates. Interview and offer conversion are current-stage counts divided by all applications in the selected range. They describe a snapshot because the entity stores no status history. Known aliases are documented in the dashboard; every other status remains visible as a separate breakdown row and stays in the denominator.

Charts use accessible HTML bars with text labels and values, avoiding an additional chart dependency. The dashboard uses the existing application editor for quick-add links. The history of status changes and provider-backed row isolation remain outside this frontend's available evidence.
