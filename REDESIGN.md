# Investor portal redesign

This is an incremental redesign of the existing Next.js App Router project.
The existing Supabase tables/views, credentials, investor-number/PIN lookup,
and production session flow are not migrated or changed. The new UI reads
the existing dashboard and transaction routes, with no data writes.

## Safe preview
Vercel non-production deployments and the redesign-v2 branch use synthetic
records only. For local review:
```sh
npm ci
SHANG_DEMO=1 npm run dev
```
Visit /dashboard and use the sample investor number and PIN shown on the
sign-in screen. Never enter a real PIN on a design preview.

## How the figures are displayed
The backend's current gold balance is the account figure. The USD estimate
uses the existing XAUT-derived 18K quote, not a guaranteed cash-out price.
Monthly profit credits come from dated ledger events. Historical gold
holdings are labeled as such only when the ledger reconciles to all the
current gold totals; if not, the chart shows recorded net movements.
Missing quotes/amounts are not zero. There is no historical USD series
without matching historical prices and account data.

The existing standalone manifest, branded icons, and Apple home-screen
integration are retained. The prior version has no offline service worker;
this branch does not cache private account data for offline viewing.

## Verification
```sh
npm run lint -- --quiet
node --test tests/portfolio.test.mjs
SHANG_DEMO=1 npm run build
SHANG_DEMO=1 npm run start -- --port 3100
```
With the server running, install Python Playwright and Chromium to run
`python tests/browser_smoke.py`. Use only a synthetic preview for this test.
It covers sign-in and rejection, all tabs, transaction filters and chart
controls, logout, manifest and responsive layout. A physical iPhone
installation and production investor data are outside this smoke test.
