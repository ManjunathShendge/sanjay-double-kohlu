# Mobile architecture

## Decision

Use a feature-oriented Expo application at `apps/mobile`. Keep the existing
Next.js storefront at the repository root. The two applications have separate
package manifests, lockfiles, TypeScript configs and lint configs. This is a
multi-app repository; it does not yet use npm workspaces. Avoid moving the web
app or changing its deployment paths as part of the mobile foundation.

This follows the feature-based architecture in the supplied reference. A shared
package layer can be introduced after identifying reusable, platform-neutral
business rules. Micro-frontends, Redux and a task orchestrator are unnecessary
for this milestone.

## Dependency direction

Routes compose screens exported by feature `index.ts` files. Features own their
API calls, hooks, screens and local state, and can consume other features only
through public exports. Shared components and infrastructure cannot import
features or routes. Infrastructure cannot import UI. ESLint enforces these
rules against resolved paths, including relative imports.

Native code cannot import Next.js, Server Actions, cookies, Postgres connections,
Sanity Studio or the root web `src`. Shared code extracted later must have no
React DOM, Next.js, native platform, secret or server-only dependencies.

## Data ownership

| Concern | Existing owner | Mobile integration |
| --- | --- | --- |
| Catalog, collections, editorial content | Sanity | Public published reads through `@sanity/client` |
| Identity and sessions | Supabase Auth | Publishable key; native session storage in SecureStore |
| Profile/address data | Existing application database | Only verified RLS-protected access or an authenticated API |
| Inventory, cart pricing, checkout, orders, payments | Existing server features | Authenticated HTTP endpoints that reuse server business logic |

The public Sanity client uses the CDN and a pinned API date. It cannot read
drafts. Discovery content can be briefly stale; the server must revalidate price
and stock at checkout. The sample query is a bounded preview and intentionally
does not claim to provide complete collection pagination.

Supabase service-role keys, Sanity tokens, database credentials, payment secrets
and web environment files never belong in Expo. `EXPO_PUBLIC_*` is shipped to
every user. Invalid/missing public configuration disables the corresponding
integration rather than breaking app startup.

The native Supabase client uses SecureStore instead of browser cookies. Session
refresh follows the foreground lifecycle. Do not put large profile documents
into auth metadata or session storage; verify session persistence on real target
devices. Server authorization remains authoritative. Auth callback routes and
Supabase redirect allowlists must be implemented with the auth feature; declaring
an Expo URL scheme alone does not implement sign-in or password recovery.

## State and testing

TanStack Query owns asynchronous remote data. Keep transient view state local.
Introduce a cart store only when cart behavior is implemented. Customer query
keys should include the user ID, and cached data is cleared at auth transitions.
Do not persist the remote query cache to disk by default.

Colocate meaningful unit tests with feature logic. Integration tests should
mock transport boundaries and exercise loading, failures and data validation.
Device tests belong in `apps/mobile/e2e`. CI runs lint, type checks and native JS
exports. Before release, add real device testing, crash reporting, signed builds,
environment-specific identifiers and the appropriate auth/API integration tests.

## Next milestones

1. Implement product/collection navigation and paginated catalog queries.
2. Add auth screens, session context, native callback handling and protected routes.
3. Expose authenticated commerce endpoints around existing server services.
4. Build cart, checkout, account and orders against those endpoints.
5. Configure client-owned EAS projects, real artwork, monitoring and release tests.
