# ApplyTrack architecture

## Application boundaries

Next.js App Router pages and layouts default to Server Components. The root layout mounts a small client provider for TanStack Query and a Sonner toaster. Each mounted provider owns its query cache, so server renders never share a global cache. Query defaults apply until a feature needs a different freshness policy.

Keep routing and composition in `src/app`, reusable primitives in `src/components/ui`, and server integrations in `src/lib/server`. As features arrive, colocate their forms, schemas, queries, and domain logic under `src/features/<feature>`. Create a feature directory with its first implementation.

## Anythink boundary

Next.js will act as the Backend for Frontend. Browser code will call same-origin handlers. Server Components can call server integrations directly. Keep credentials and upstream tokens on the server and return only the data a view needs.

Copy `.env.example` to `.env.local` for development. Set both variables in the deployment environment. The `server-only` guard blocks client imports. Zod validates configuration on use, so unrelated pages can build without backend access.

`anythinkFetch` accepts root-relative paths and returns the native Fetch Response. Callers must check `response.ok` and validate payloads against documented contracts. Disabling caching and redirects avoids sharing private responses or forwarding credentials to another origin, at the cost of extra requests. Organization ID placement and authentication remain open until the API contract is confirmed.

## UI and forms

Tailwind v4 tokens in `src/app/globals.css` define the light palette, typography, and radii. The project owns the shadcn/ui component source, which allows local customization and requires reviewing upstream changes. Use Lucide for icons and React Hook Form with the Zod resolver for feature forms. Revalidate untrusted input on the server.
