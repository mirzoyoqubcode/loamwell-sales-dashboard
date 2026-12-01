# Loamwell Admin: sales dashboard demo

An admin and sales dashboard for **Loamwell**, a fictional online shop selling home and lifestyle goods
(stoneware, linen, lighting, decor and garden pieces).

> **Portfolio demo.** Loamwell is not a real business. Every order, customer and product is fake data,
> generated in the browser from a fixed seed. Demo project by Mirzoyoqub R.

There is no backend, no real sign-in and no external API call. The whole app is a static export that
runs from any static host.

## Screens

| Screen | What it shows |
| --- | --- |
| **Sign in** | Demo login with the email and password already filled in. "Enter demo" sets a flag in `localStorage` and opens the app. |
| **Overview** | Date range switch (7d, 30d, 90d, 12m) that updates everything below it. KPI cards for revenue, orders, average order value and refund rate, each with % change against the previous period and a sparkline. Revenue over time (current vs previous period), sales by channel, top countries, sales by category and top products. Every chart has a table view. |
| **Orders** | Search (order number, customer, email, product), status tabs with live counts, channel and date filters (presets or a custom range), sortable columns, pagination, status chips. Clicking a row opens a drawer with items, totals, customer and an order timeline. **Export CSV** downloads the current filtered and sorted view. |
| **Customers** | Lifetime value, order count, last order and segment tags (VIP, Returning, New), with search, segment and country filters and sortable columns. |
| **Products** | Grid or table view, stock meters with the reorder point marked, low and out of stock warnings, days of stock cover, category, stock level and sort filters. |
| **Settings** | Profile form with validation, and a light, dark or system theme choice that persists. Also a "reset demo" button. |

Layout: collapsible sidebar (remembered between visits), top bar with global search (press `/`) and a user
menu. Below 1024px the sidebar becomes a drawer; below 768px tables turn into cards. Works at 375px wide.

## Stack

- [Next.js 16](https://nextjs.org) App Router with `output: "export"` (static HTML in `out/`)
- React 19 and TypeScript (strict)
- Tailwind CSS 4, design tokens as CSS variables for light and dark themes
- [Recharts 3](https://recharts.org) for charts; the segmented bar, meters and sparkline styling follow one chart system
- [lucide-react](https://lucide.dev) icons, `clsx`
- Fonts bundled locally (Instrument Sans, Bricolage Grotesque from `@fontsource-variable`, loaded with `next/font/local`), so the site makes no requests to font CDNs

## Run it

Requires Node 20 or newer (built and tested with Node 24, npm 11).

```bash
npm install
npm run dev      # development server at http://localhost:3000
npm run lint     # ESLint (next/core-web-vitals + TypeScript rules)
npm run build    # static export into out/
npm start        # serves out/ at http://localhost:4173 (no extra packages)
```

`/` sends you to `/login` the first time. The demo credentials are prefilled, so just press **Enter demo**.

## Deploy

Upload the `out/` folder to any static host: Netlify, Vercel, Cloudflare Pages, GitHub Pages, S3 and so on.
Routes are exported as folders (`/orders/index.html`) because `trailingSlash` is on, so no rewrite rules are needed.

If the site lives in a sub-path (for example a GitHub Pages project site at `/dashboard/`), add
`basePath: "/dashboard"` to `next.config.ts` before building.

`npm run build` also runs `scripts/flatten-export-segments.mjs` (as `postbuild`). On Windows, Next.js 16.4
writes the router's prefetch files into nested folders instead of the flat file names the client requests,
which shows up as 404s in the console. The script moves them to the right names; on macOS and Linux it does nothing.

## The data

All data comes from `lib/data/generate.ts`, driven by a seeded PRNG (mulberry32), so every load shows the
same numbers.

- **24 months** of daily orders, Dec 1, 2024 to Nov 30, 2026: about **3,300 orders**, roughly **2,000 in the
  last 12 months**. The extra year exists so the 12 month view has a previous period to compare with.
- **420 customers** with a heavy-tailed loyalty curve (a few frequent buyers, many occasional ones),
  8 countries and example.com style email addresses.
- **40 products** in 5 categories with stock levels and reorder points; a few are deliberately low or out of stock.
- Order statuses (paid, shipped, delivered, refunded, cancelled) come from a simulated timeline per order,
  so the status, the timeline in the drawer and the dates always agree.
- Channels (web store, mobile app, marketplace), payment methods, discount codes, free shipping thresholds,
  weekly and seasonal patterns, Black Friday and Cyber Monday peaks, and category seasonality (outdoor sells in summer,
  lighting in winter).

### How the figures are calculated

- **Revenue**: order totals placed in the period, minus refunds issued in the period. Cancelled orders are left out.
- **Orders**: orders placed in the period, not counting cancelled ones.
- **Average order value**: order totals divided by orders.
- **Refund rate**: refunds issued in the period divided by orders placed in the period.
- **Segments**: VIP is the top 8% of customers by lifetime value; New is a first order in the last 90 days
  or only one order; everyone else is Returning.

## Project structure

```
app/
  layout.tsx            fonts, theme bootstrap script, metadata
  login/                demo sign-in
  (app)/                signed-in area: overview, orders, customers, products, settings
components/
  shell/                sidebar, top bar, global search, user menu, auth gate
  charts/               KPI tiles, revenue chart, category bars, channel split, country list
  views/                one client component per screen, plus the order drawer
  ui/                   buttons, segmented control, drawer (native <dialog>), badges, pagination, table helpers
lib/
  data/                 types, seeded PRNG, catalog, generator, indexed dataset with daily totals
  selectors/            overview, orders (filter, sort, CSV), customers, products, date ranges
  format.ts             number and date formatting (UTC, en-US)
  storage.ts, theme.ts  localStorage-backed state via useSyncExternalStore
scripts/                post-build export fix and a tiny static server
```

## Accessibility notes

- Keyboard: every control is reachable and has a visible focus ring; the date range and filter tabs are radio
  groups with arrow-key support; the order drawer and mobile menu use the native `<dialog>` element
  (focus trap, Escape to close, focus returns to the trigger); the user menu supports arrow keys.
- Charts have a table view, tooltips on hover and keyboard focus, and status and segment chips always pair
  an icon and a label with color.
- Chart colors come from a palette checked for color-vision deficiency in both themes; text meets WCAG AA contrast.
- `prefers-reduced-motion` turns transitions off.
