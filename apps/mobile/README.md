# Mobile app

React Native + Expo SDK 58 + TypeScript + Expo Router. This is the mobile
foundation for Sanjay Kohlu Wale India Private Limited, alongside the existing Next.js storefront.

## Run

Use Node.js 22 LTS (22.13 or newer). From the repository root:

```sh
npm run mobile:install
```

Copy `apps/mobile/.env.example` to `apps/mobile/.env.local`. The Sanity defaults
point to the existing public catalog. Copy the web app's
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` into the
corresponding `EXPO_PUBLIC_` fields. Never copy the full web `.env` file.

```sh
npm run mobile
npm run mobile:android
npm run mobile:check
```

Expo starts in development-client mode because `expo-dev-client` is installed.
For a quick start without a development build, use
`npm run mobile -- --go` and a compatible Expo Go app. Android can use a device
or an emulator. An iOS simulator requires macOS; a physical iPhone can use Expo
Go or an EAS development build from Windows. These packages target SDK 58, so
the Expo Go app must support that SDK.

## Layout

```text
apps/mobile/
  assets/               # App icons and native static assets (starter artwork)
  src/
    app/                # Expo Router routes; (tabs) holds Home, Shop, Cart, Account
    features/
      catalog/          # Home, shop search/filters, product details
      auth/             # Sign in, register, password reset, OAuth callback
      account/          # Profile, addresses, wishlist, settings, deletion
      customer/         # Profile query hooks shared by features
      cart/             # Cart, quantities and offer codes
      checkout/         # Server-authorized checkout and Razorpay hand-off
      orders/           # Order history, details and notifications
      content/          # Help, contact, policies, journal, pages, reviews
    components/ui/      # Reusable native UI without feature dependencies
    config/             # Explicit public environment configuration
    lib/
      api/              # Authenticated client for the web app's /api/mobile
      supabase/         # Native auth client and SecureStore session storage
      query/            # TanStack Query cache defaults
    providers/          # App lifecycle, connectivity and cache composition
    theme/              # Shared semantic colors, spacing and radii
  e2e/                  # Device smoke-test guidance
  app.json              # Expo config, scheme and native plugins
  eas.json              # Development, preview and production profiles
  eslint.config.cjs     # Native lint rules and feature import boundaries
  package-lock.json     # Independent, reproducible mobile dependency graph
```

Add `components/`, `types/`, `state/` and colocated `*.test.ts(x)` files inside
a feature when needed. Do not create unused global stores or empty layers.
Routes import a feature's `index.ts`; feature internals stay private. ESLint
checks both relative imports and aliases. New feature folders automatically
receive the same boundary rules.

The apps intentionally have separate npm installations, not npm workspaces.
Existing web commands and its lockfile are preserved. When there is actual
shared client-safe logic, extract it into versioned packages and adopt
workspaces together; never import `../../src` from the mobile app. See
[the architecture guide](../../docs/mobile-architecture.md).

## What works now

Every screen is routed: native tab bar (Home, Shop, Cart, Account) plus stack
routes for products, checkout, auth, orders, account, support and content.
All commerce data goes through the web app's `/api/mobile` endpoints, which
reuse the existing server cart, checkout, order and content logic. Guest and
signed-in access rules for those endpoints were verified against a local server.

Before the app works end to end:

- Point `www.sanjaykohluwale.com` at the Next.js deployment. The app already uses
  it (`.env.local` and every `eas.json` build profile); to test against a local
  server, temporarily set `EXPO_PUBLIC_API_URL` to your computer's LAN address.
- Apply `db/migrations/008-customer-app.sql` (`npm run db:migrate` at the root)
  for profiles, addresses, wishlist and reviews.
- Add `sanjaykohlu://auth/callback` to the Supabase redirect allowlist.

## Builds

Run `npm run export` from this directory to validate Android and iOS JavaScript
bundles. This is not a signed native build or a device test.

Before EAS builds, link the client-owned Expo project with `npx eas-cli@latest init`, set
confirmed `ios.bundleIdentifier` and `android.package` in `app.json`, replace
starter icons, and configure the public environment values in EAS. Then use
`npx eas-cli@latest build --profile development --platform android` from this directory.
No Expo account, application identifiers, signing credentials or store listing
have been created automatically.

Verification on 2026-12-05: mobile and web type/lint checks passed, import-boundary
probes passed, the public Sanity query returned four collections, Android/iOS
Hermes exports completed, and Expo Doctor passed all 20 checks. Real device
behavior and signed builds have not been tested. `npm audit` reports three
moderate affected packages in Expo's fingerprint/minimatch dependency chain;
its suggested automatic fix downgrades Expo to SDK 52. Track an upstream fix
before release rather than applying that incompatible downgrade.

SDK versions were selected from the official Expo template and its bundled
native module map. References: [Expo setup](https://docs.expo.dev/get-started/create-a-project/),
[Expo repository guidance](https://docs.expo.dev/guides/monorepos/),
[Supabase native auth](https://supabase.com/docs/guides/auth/quickstarts/react-native).
