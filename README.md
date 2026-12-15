This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Mobile app (React Native + Expo)

The native application lives in [`apps/mobile`](apps/mobile/README.md), with
feature-based folders, Expo Router, Supabase native auth infrastructure and
published Sanity catalog reads. Start with `npm run mobile:install`, configure
`apps/mobile/.env.local` from its example, then run `npm run mobile -- --go`.
Use `npm run mobile:check` for type and lint checks. See
[`docs/mobile-architecture.md`](docs/mobile-architecture.md) for module boundaries
and the path to shared business logic. The web app continues to use the commands
below and its existing dependencies.

## Ecommerce application structure

The project uses a feature-oriented Next.js App Router structure. Routes live in `src/app`, shared UI in `src/components`, ecommerce domains in `src/features`, and shared infrastructure in `src/lib`. See `docs/architecture.md` for the rules behind each folder.

```text
src/
â”œâ”€â”€ app/
â”‚   â”œâ”€â”€ (shop)/              # storefront: home, catalog, product, cart, checkout
â”‚   â”œâ”€â”€ (auth)/              # login, register, password reset
â”‚   â”œâ”€â”€ (account)/           # orders, addresses, profile, wishlist
â”‚   â”œâ”€â”€ admin/               # admin dashboard
â”‚   â”œâ”€â”€ studio/              # embedded Sanity Studio (CMS editor)
â”‚   â”œâ”€â”€ api/
â”‚   â”‚   â”œâ”€â”€ webhooks/        # payment, shipping and Sanity publish callbacks
â”‚   â”‚   â”œâ”€â”€ health/          # liveness check
â”‚   â”‚   â””â”€â”€ cron/            # scheduled job triggers
â”‚   â”œâ”€â”€ error.tsx
â”‚   â”œâ”€â”€ global-error.tsx
â”‚   â”œâ”€â”€ not-found.tsx
â”‚   â”œâ”€â”€ sitemap.ts
â”‚   â”œâ”€â”€ robots.ts
â”‚   â””â”€â”€ layout.tsx
â”œâ”€â”€ features/
â”‚   â”œâ”€â”€ auth/
â”‚   â”œâ”€â”€ users/               # profile, addresses, wishlist
â”‚   â”œâ”€â”€ catalog/             # products, variants, collections, search (content from Sanity)
â”‚   â”œâ”€â”€ content/             # blog, pages, FAQs, site settings (from Sanity)
â”‚   â”œâ”€â”€ reviews/
â”‚   â”œâ”€â”€ inventory/
â”‚   â”œâ”€â”€ cart/
â”‚   â”œâ”€â”€ checkout/
â”‚   â”œâ”€â”€ orders/              # order lifecycle, returns, refunds, support requests
â”‚   â”œâ”€â”€ payments/
â”‚   â”œâ”€â”€ promotions/
â”‚   â”œâ”€â”€ shipping/
â”‚   â”œâ”€â”€ notifications/
â”‚   â””â”€â”€ reporting/           # analytics and reports
â”œâ”€â”€ components/
â”‚   â”œâ”€â”€ ui/
â”‚   â”œâ”€â”€ layout/
â”‚   â”œâ”€â”€ commerce/
â”‚   â””â”€â”€ feedback/
â”œâ”€â”€ lib/
â”‚   â”œâ”€â”€ api/
â”‚   â”œâ”€â”€ auth/
â”‚   â”œâ”€â”€ config/
â”‚   â”œâ”€â”€ database/
â”‚   â”œâ”€â”€ errors/
â”‚   â””â”€â”€ utils/
â”œâ”€â”€ hooks/
â”œâ”€â”€ providers/
â”œâ”€â”€ store/
â”œâ”€â”€ types/
â”œâ”€â”€ sanity/                  # CMS: env, client, live updates, schema, generated types
â”œâ”€â”€ instrumentation.ts       # server startup and error reporting
â””â”€â”€ test/
    â”œâ”€â”€ unit/
    â”œâ”€â”€ integration/
    â”œâ”€â”€ fixtures/
    â””â”€â”€ mocks/

db/
â””â”€â”€ migrations/              # database migrations
e2e/
docs/
public/
â””â”€â”€ assets/
    â”œâ”€â”€ images/
    â””â”€â”€ icons/
```

Pages read data through feature queries, and forms call feature Server Actions. Route Handlers in `src/app/api` exist only for callers outside the app, such as payment webhooks. Business rules and database access live inside each feature, never in `src/lib`.

## Content management (Sanity)

Products, collections, blog posts, pages, FAQs and site settings are edited in Sanity Studio at `/studio`. Stock levels and orders are not stored in Sanity: they live in the app database and are matched to product variants by SKU.

### Current project

- Project: **Sanjay Double Kohlu** (`ckdf2ujy`)
- Dataset: **production**, public for published catalog content
- Project settings: https://www.sanity.io/manage/project/ckdf2ujy
- Local editor: http://localhost:3000/studio (start with `npm run dev`)

The project is the workspace for this store, the dataset holds its content,
the schema defines its fields, and Studio is the editor. The Studio is already
embedded in this Next.js app; no separate Studio installation is needed.

Sign in at `/studio`, open **Products**, and select a product. Fill in product
photos, description, intended use, MRP, pack type, shipping weight, and legal
declarations. Review both the 1 L and 1 kg variants before enabling them for sale
and publishing. The eight products from the supplied sheet are prepared as
inactive drafts; `npm run catalog:preview` checks the import and
`npm run catalog:import` creates missing drafts. Both use the Sanity CLI login.

To add or update many products or collections at once, use **Studio → Import
sheet** with a CSV from Excel or Google Sheets. Blank cells never erase existing
values. Details shared by most products (manufacturer, consumer care, HSN, GST,
shelf life and so on) are set once in **Site settings → Product defaults** and
apply to every product that does not set its own value. The column headings and rules are in
[docs/catalog-sheet-import.md](docs/catalog-sheet-import.md), with blank
templates in [docs/sheet-templates/](docs/sheet-templates/). Run
`npm run catalog:sheet-import-test` to check the import rules.

The homepage product grid, collections, product routes, navigation, cart catalog
and sitemap now read published Sanity content. An empty dataset displays an empty
store; CMS failures never fall back to sample products. Cart and checkout mutations
fetch fresh published prices without the CDN or Next cache. Customer records,
orders and secrets must stay out of this public content dataset.

The local connection uses the project above. A public read check found no published
products or collections. Authenticated inspection confirmed eight existing product
drafts, all inactive and incomplete. Run `npm run catalog:inspect` for the field
readiness report. Do not publish incomplete imports.

Run `npm run catalog:integration-test` for adapter/cart safety checks. The current
collection UI filters a compact published snapshot locally, with a hard limit of
500 products and 200 collections. Exceeding that limit raises an explicit error;
server pagination is required before scaling beyond it.

Publish events invalidate cached content through Sanity Live and the configured
webhook. A 60-second revalidation interval is the fallback when events are missed;
this is not a promise of an exact 60-second propagation time. On 2026-12-03, a
temporary collection passed the real publish/update/unpublish lifecycle against
the local production server, including draft isolation, route availability and
sitemap refresh. Cleanup preserved all eight original product drafts. Hosted
webhook delivery and browser live-update events remain unverified. Draft previews,
visual editing and customer accounts are separate milestones.

To check the publishing lifecycle against a local production server:

1. Run `npm run build`, then `npm run start -- --port 3100`.
2. Sign in with `npm exec -- sanity login`.
3. Run `npm run catalog:verify-publishing -- --apply`.

The check creates a temporary collection, verifies draft isolation, publishing,
updates, unpublishing and sitemap refresh, then deletes only its own records.
It checks timed cache refresh against the real Sanity dataset; it does not verify
hosted webhook delivery or browser live-update events. Keep the process running
until cleanup completes. `VERIFY_STOREFRONT_URL` can select another localhost port.

After schema changes, run `npm run typegen` and
`npm exec -- sanity schema deploy --manifest-dir .next/sanity-schema`.

Setup:

1. Create a project at sanity.io/manage, or run `npx sanity@latest init` and choose the existing config.
2. Copy `.env.example` to `.env.local` and fill in the `SANITY` values.
3. In sanity.io/manage, add `http://localhost:3000` and the production URL under API > CORS origins, with credentials allowed.
4. Add a webhook under API > Webhooks: URL `<site>/api/webhooks/sanity`, trigger on create, update and delete, HTTP method POST, and the secret from `SANITY_REVALIDATE_SECRET`.
5. After changing the schema or a query, run `npm run typegen` to regenerate `src/sanity/types.ts`.

## Customer accounts: email and password (Supabase)

/login has two tabs, Sign in and Create account (/login?mode=signup opens the second). Customers can also reset a forgotten password. Google sign-in appears as an extra option only while Google is switched on in Supabase.

1. In Supabase Authentication > URL Configuration, allow `http://localhost:3000/auth/callback**` and the same for the live domain (for example `https://<store-domain>/auth/callback**`). Confirmation and reset emails link there.
2. New accounts must confirm their email before signing in (Authentication > Sign In / Providers > Email > "Confirm email").
3. **Before launch, set up custom SMTP** in Authentication > Emails > SMTP Settings, using a service such as Resend, Brevo or Amazon SES. Supabase's built-in sender only delivers to the project team's own addresses, and only a few emails per hour, so customers would not receive confirmation or reset emails without it.
4. Optionally, edit the "Confirm signup" and "Reset password" email templates in the same section to match the brand.

Run `npm run auth:test` to check the password rules and sign-up validation.

## Google sign-in (Firebase window, Supabase account)

Firebase shows Google's sign-in window. The Google ID token it returns is checked by Supabase, which creates or signs in the same customer account used for email sign-in, so orders stay linked to it.

1. **Firebase:**
   - Create a project.
   - Under Authentication → Sign-in method, enable **Google**.
   - Under Authentication → Settings → Authorized domains, add the store's domain. `localhost` is already listed.
2. **Firebase web app:** add one under Project settings → Your apps. Copy its `apiKey`, `authDomain`, `projectId` and `appId` into `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID` and `NEXT_PUBLIC_FIREBASE_APP_ID`.
3. **Firebase's Google client ID:** in the Firebase Google provider settings, open "Web SDK configuration" and copy the **Web client ID**. It ends in `.apps.googleusercontent.com`.
4. **Supabase:**
   - In Authentication → Sign In / Providers → Google, turn Google **on**.
   - Paste that Web client ID into **Client IDs**.
   - Turn on **Skip nonce checks**. Firebase's window does not use a nonce.
5. Reload /login. The "Continue with Google" button appears as soon as Google is on in Supabase (within the hour, because the check is cached).

If the Firebase settings are empty, the button falls back to Supabase's own Google redirect. That redirect needs a Google client secret in Supabase.

## Customer Google sign-in (Supabase redirect, fallback)

Customer authentication now uses Supabase Auth with cookie-based SSR, PKCE,
and Proxy token refresh. The server verifies the user before rendering the
account profile. Supabase issues access JWTs and refresh tokens; logout clears
this browser's session. Already-issued access tokens can remain valid until expiry.
The old Better Auth endpoints and authentication table migration are removed.

1. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in
   .env.local using the Supabase project's Connect panel. Never use a secret or
   service-role key in a public variable.
2. In Supabase Authentication > Sign In / Providers > Google, enable Google and
   enter your Google OAuth web client ID and secret. Copy the callback URL shown
   there into Google's authorized redirect URIs (https://<project>.supabase.co/auth/v1/callback).
   Add http://localhost:3000 as an authorized JavaScript origin in Google.
3. In Supabase Authentication > URL Configuration, set the local Site URL to
   http://localhost:3000 and allow http://localhost:3000/auth/callback and
   http://localhost:3000/auth/callback?returnTo=* as redirect URLs. For production
   use the exact HTTPS store origin instead. Add test users in Google if needed.
4. Restart the app and visit /login. Verify first sign-in, /account, logout, and
   repeat sign-in. Google credentials belong in the Supabase dashboard now;
   The old AUTH_SECRET, AUTH_URL, GOOGLE_CLIENT_* and MYSQL_* settings are gone.

Run npm run auth:test and npm run auth:session-test for local config, redirect,
PKCE, and invalid-session checks. These do not replace a real Google login test.

## Database and payments (Supabase Postgres + Razorpay)

Carts, stock, orders and payments are stored in the Supabase Postgres database.
Checkout takes payment through Razorpay (UPI, cards, net banking, wallets).
See `docs/architecture.md` for the full order and payment flow.

1. In Supabase, open **Connect**, copy the **Transaction pooler** connection
   string (port 6543), replace `[YOUR-PASSWORD]` with the database password, and
   set it as `DATABASE_URL` in `.env.local`. This is server-only; never add a
   `NEXT_PUBLIC_` prefix.
2. Run `npm run db:migrate` to create the tables. It is safe to re-run.
3. In the Razorpay Dashboard (test mode first), generate API keys under
   **Account & Settings > API Keys** and set `RAZORPAY_KEY_ID` and
   `RAZORPAY_KEY_SECRET`.
4. Under **Webhooks**, add `<site>/api/webhooks/razorpay` with the events
   `payment.captured`, `order.paid` and `payment.failed`, choose a secret, and set
   it as `RAZORPAY_WEBHOOK_SECRET`. Webhooks need a public URL, so test them on a
   deployed preview or through a tunnel.
5. Keep automatic capture on (Account & Settings > Payment capture). Checkout
   also captures authorised payments itself as a fallback.
6. Restart the app, add a product to the cart and pay with a Razorpay test card
   or test UPI ID.

Stock is tracked only for SKUs that have a row in `commerce_inventory`; other
SKUs are limited only by Sanity's active flag. Orders with `needs_review = true`
(late, duplicate or short-stock payments) must be checked by staff in the
Supabase table editor until an admin screen exists. Delivery is free until a
charge is set in `SHIPPING_FLAT_MINOR` (`src/features/orders/model.ts`).

Run `npm run orders:test` for signature, validation and order-number checks.

## Sample catalog (remove before launch)

`npm run catalog:seed-samples -- --apply` publishes 20 invented demo products
and 7 collections to the configured dataset, with images from `public/images`
(licensed, see `CREDITS.md`). They use `sample-` document IDs and `DEMO-` SKUs,
and their legal fields say "SAMPLE DATA". Re-running updates them in place.

**Before launch, run `npm run catalog:remove-samples -- --apply`.** It deletes
every sample product and collection, published or draft, and their unused images.
Without `--apply` both commands only report what they would do.

## Store details, policies and contact messages

- **Site settings** in Studio hold the support email, phone numbers, WhatsApp,
  address, social links and the announcement bar. The footer and contact page
  show each detail only once it is filled in and published; nothing is shown
  as a placeholder.
- **Policy pages** are Studio pages with *Page type: Policy* (for example
  Shipping, Refund & Cancellation, Privacy, Terms). Each published policy is
  served at `/policies/<slug>`, listed in the footer and added to the sitemap.
  Razorpay requires these pages, plus Contact, before it activates live payments.
- **Contact form** messages are saved to the `contact_enquiries` table in
  Supabase (Table editor). Each sender is limited to 5 messages an hour.
  Run `npm run content:test` for the form validation checks.
- The homepage newsletter sign-up is hidden until an email provider is connected.
- `npm run content:seed-pages -- --apply` created starter Shipping, Refund &
  Cancellation, Privacy and Terms pages plus Site settings. They only create
  missing documents and never overwrite edits. **Before launch, replace the
  placeholder email (`support@example.com`), phone (`+91 00000 00000`), address
  and social links in Site settings and in the Privacy Policy, and have the
  client review all policy wording.**
Sanity continues to manage public catalog content.

## Delivery areas (serviceable pincodes)

Two places in Studio decide where orders can be delivered:

- **Studio → Delivery zones:** each zone is a list of pincodes, separated by commas, spaces or new lines. Use a dash for a range, such as `110001-110099`. Set **Delivered within (days)** to give every order an expected delivery date, and optionally the wording customers see, such as "Same day". Add more pincodes or zones at any time.
- **Studio → Delivery areas:** choose whether you deliver only to the pincodes in your zones, or everywhere in India. Pincodes listed under **Blocked pincodes** are never delivered to, even inside a zone.
- **Per product:** a product's **Deliver only to these zones** field (under *Sizes & prices*) limits that product to some zones, for example heavy tins to nearby areas. Leave it empty to deliver the product wherever the store delivers.

Shoppers check their pincode on every product page, for that product. If it cannot be delivered there, they see a **Contact us on WhatsApp** button (the number comes from Studio → Site settings → WhatsApp number). Checkout checks every item again on the server and refuses payment for pincodes outside the delivery areas. With no zones and no settings published, every valid Indian pincode is accepted.

The Delhi NCR pincodes the store supplied (236 unique pincodes) are imported with `npm run content:seed-delivery-zones -- --apply`, which never overwrites existing documents. Run `npm run shipping:test` to check the rules.

## Owner admin: orders and stock (/admin)

Staff manage orders and stock at **/admin**. Products, prices and pages stay in Studio (/studio).

1. Put staff email addresses in `ADMIN_EMAILS` (comma separated). Each person signs in at /login with that email (it must be confirmed). Anyone else who opens /admin gets a "not found" page.
2. **Orders:** the store delivers with its own staff. Each paid order moves New (ordered) → Packing → Packed → Out for delivery → Delivered:
   - **Print the slip** from the order page, or print every order in a queue at once. The slip has the customer, phone, address, items to tick off, the deliver-by date and a handover box. Every order is prepaid, and the slip says not to collect money.
   - **Out for delivery** needs the delivery person's name (the mobile number is optional and is shown to the customer while the parcel is out).
   - **Delivered** can only be marked from "Out for delivery", after the delivery person confirms the handover. Staff can note who received it.
   - **Delivery dates:** each order gets an expected date from its zone's delivery days. Staff can set it by hand, and **Mark delayed** with a revised date (optionally emailing the customer). Customers then see "Delivery delayed" with the new date. The **Delayed** queue lists delayed orders and any order past its expected date.
   - Any step can be undone one step at a time, and every change is logged with who made it. Needs review (payment problems) and Awaiting payment have their own queues.
3. **Stock:** packs are not tracked by default and sell without a limit. Enter a count to start tracking. A tracked pack shows "Sold out" on the product page at 0, and stock is held for 30 minutes while a customer pays.

## Order emails (Resend)

When a payment is confirmed, the customer gets an order confirmation (with the expected delivery date) and the owner gets a "new order" alert. The customer is also emailed when the order first goes out for delivery, when it is delivered, and when staff mark it delayed with "Email the customer" ticked.

1. In Resend, add and verify the store's domain (it gives you DNS records to add), then create an API key.
2. Set `RESEND_API_KEY`, `EMAIL_FROM` (for example `Sanjay Kohlu Wale India Private Limited <orders@your-domain.in>`) and, optionally, `ORDER_ALERT_EMAILS` (defaults to `ADMIN_EMAILS`).
3. Replies go to the support email set in Studio → Site settings.
4. The same Resend account can send sign-up and password-reset emails: in Supabase → Authentication → Emails → SMTP, use host `smtp.resend.com`, port `465`, username `resend` and the API key as the password.

Each email is sent once, even though both checkout and the Razorpay webhook confirm payments. If Resend refuses a send (for example an unverified domain), the error is reported and the email is retried on the next payment confirmation. Without `RESEND_API_KEY`, no emails are sent and orders still work. Run `npm run notifications:test` to check the email content.

## Error alerts (Sentry)

Server errors, browser crashes, failed payment starts, failed Razorpay webhooks and failed order emails are reported to Sentry. Reports are tagged by area (`payments`, `checkout`, `email`), so you can set alerts for the ones that matter most.

1. Create a free Sentry project (platform: Next.js) and copy its DSN.
2. Set `SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_DSN` to that DSN. Leave them empty to turn reporting off.
3. In Sentry → Alerts, create a rule such as "a new issue is created, or `area` is `payments`" and send it to your email.

Reports leave out customer details: no cookies, request bodies, query strings or user information are sent.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
