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

Access expires after `expires_in` seconds. With only a refresh token or a rejected access token, the dashboard withholds private content while a POST rotates the single-use token pair and verifies the new session. The refresh cookie lasts 30 days. Web Locks serialize session changes across supporting tabs. Logout attempts revocation and always clears both cookies locally. If revocation fails, the provider token may remain valid until expiry.

Login, logout and failed renewal clear TanStack Query and replace the document to discard router state. BroadcastChannel signals other tabs to clear and reload without transmitting credentials. Restoring a page from the browser's back-forward cache also triggers revalidation.

## UI and forms

Tailwind v4 tokens in `src/app/globals.css` define the light palette, typography, and radii. The project owns the shadcn/ui component source, which allows local customization and requires reviewing upstream changes. Use Lucide for icons and React Hook Form with the Zod resolver for feature forms. Revalidate untrusted input on the server.
