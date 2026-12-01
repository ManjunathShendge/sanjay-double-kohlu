This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Ecommerce application structure

The project uses a feature-oriented Next.js App Router structure. Routes live in `src/app`, shared UI in `src/components`, ecommerce domains in `src/features`, and shared infrastructure in `src/lib`. See `docs/architecture.md` for the rules behind each folder.

```text
src/
├── app/
│   ├── (shop)/              # storefront: home, catalog, product, cart, checkout
│   ├── (auth)/              # login, register, password reset
│   ├── (account)/           # orders, addresses, profile, wishlist
│   ├── admin/               # admin dashboard
│   ├── studio/              # embedded Sanity Studio (CMS editor)
│   ├── api/
│   │   ├── webhooks/        # payment, shipping and Sanity publish callbacks
│   │   ├── health/          # liveness check
│   │   └── cron/            # scheduled job triggers
│   ├── error.tsx
│   ├── global-error.tsx
│   ├── not-found.tsx
│   ├── sitemap.ts
│   ├── robots.ts
│   └── layout.tsx
├── features/
│   ├── auth/
│   ├── users/               # profile, addresses, wishlist
│   ├── catalog/             # products, variants, collections, search (content from Sanity)
│   ├── content/             # blog, pages, FAQs, site settings (from Sanity)
│   ├── reviews/
│   ├── inventory/
│   ├── cart/
│   ├── checkout/
│   ├── orders/              # order lifecycle, returns, refunds, support requests
│   ├── payments/
│   ├── promotions/
│   ├── shipping/
│   ├── notifications/
│   └── reporting/           # analytics and reports
├── components/
│   ├── ui/
│   ├── layout/
│   ├── commerce/
│   └── feedback/
├── lib/
│   ├── api/
│   ├── auth/
│   ├── config/
│   ├── database/
│   ├── errors/
│   └── utils/
├── hooks/
├── providers/
├── store/
├── types/
├── sanity/                  # CMS: env, client, live updates, schema, generated types
├── instrumentation.ts       # server startup and error reporting
└── test/
    ├── unit/
    ├── integration/
    ├── fixtures/
    └── mocks/

db/
└── migrations/              # database migrations
e2e/
docs/
public/
└── assets/
    ├── images/
    └── icons/
```

Pages read data through feature queries, and forms call feature Server Actions. Route Handlers in `src/app/api` exist only for callers outside the app, such as payment webhooks. Business rules and database access live inside each feature, never in `src/lib`.

## Content management (Sanity)

Products, collections, blog posts, pages, FAQs and site settings are edited in Sanity Studio at `/studio`. Stock levels and orders are not stored in Sanity: they live in the app database and are matched to product variants by SKU.

Setup:

1. Create a project at sanity.io/manage, or run `npx sanity@latest init` and choose the existing config.
2. Copy `.env.example` to `.env.local` and fill in the `SANITY` values.
3. In sanity.io/manage, add `http://localhost:3000` and the production URL under API > CORS origins, with credentials allowed.
4. Add a webhook under API > Webhooks: URL `<site>/api/webhooks/sanity`, trigger on create, update and delete, HTTP method POST, and the secret from `SANITY_REVALIDATE_SECRET`.
5. After changing the schema or a query, run `npm run typegen` to regenerate `src/sanity/types.ts`.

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
