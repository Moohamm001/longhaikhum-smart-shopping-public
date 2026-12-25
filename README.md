# ลองให้คุ้ม · LongHaiKhum Smart Shopping

A Thai-language, responsive shopping-planning assistant. It helps people choose essentials, budget before purchasing, track already-owned items, save interesting ideas, and manually record what they actually paid. It is a planning tool, **not a store, checkout, or automatic buying service**.

This is a **sanitized portfolio source snapshot**. It contains the application UI and planning logic, 13 illustrative item types and 14 wholly fictional offers, inline vector artwork, and synthetic tests. No production catalog, affiliate codes/links, real customer information, deployment identifiers, or private repositories/history are included. Demo outbound shop links are disabled. The live production app and its data are separate and are not changed by this project.

## Run locally

Requires Node.js 20+ and Python 3. No external npm dependencies.

```sh
npm run build
npm test
npm start
```

Open http://localhost:8080. View on desktop and mobile, or test keyboard navigation and reduced-motion settings.

## Functionality & architecture

- Accessible responsive HTML/CSS and browser-native ES modules: home/search, checklist, budget, saved items, simple guide pages.
- Search, aliases, combined category/priority/price filters, distinct-group recommendation ordering.
- Budget optimization prioritizes essentials; unknown and over-budget estimates remain unresolved instead of being treated as zero. Manual estimates are distinct from purchase records.
- Explicit purchase recording, correction, undo, and new rounds; no merchant API or checkout.
- Saved ideas do not affect the budget. Quick kits add only missing items, and links share a kit ID only.
- Local-only storage, optional device-only QA counters off by default; no analytics service or feedback backend included.

| File | Responsibility |
|---|---|
| `dist/index.html`, `styles.css`, `app.mjs` | Responsive views and interaction |
| `dist/planner.mjs` | Normalization, migration, purchasing and budget calculation |
| `dist/search.mjs` | Combined filtering and search |
| `dist/kits.mjs`, `share.mjs` | Quick kits and sharing |
| `dist/catalog-taxonomy.mjs`, `catalog-offers.mjs`, `data.mjs` | Fictional fixture and validation |
| `dist/config.mjs` | Demo mode |
| `dist/product-photos.mjs` | Optional fail-closed authorized-photo registry |
| `scripts/generate-guides.mjs` | Builds static guide pages |
| `test.mjs` | Synthetic behavioral and privacy regression tests |

## Self-hosting

Publish the `dist/` directory using any static HTTPS host after `npm run build`; there is no server-side database or secret in this snapshot. It is marked noindex by default. This is a demonstration rather than a turnkey production configuration.

To create your own merchant-enabled version, work in a **separate private deployment repository**, populate your own reviewed product catalog and kit mapping, replace disclosure/metadata for the deployment, and configure `demoMode=false` only after validating destination URLs and merchant disclosure. For approved photos, use a rights-verified registry and separate assets; no product images from third-party marketplaces are distributed here. Actual catalog data, tracking identifiers, production environment configuration and access tokens must stay out of the public source repository. Hosted browser clients necessarily expose any embedded configuration to their visitors; do not embed credentials, customer records or private balances. Backend credentials and sensitive catalog-management records belong server-side. Production analytics and feedback integrations are intentionally not part of this demo.

## Data and privacy

Only the plan for the current browser is stored via localStorage. Clearing site data deletes it. No login or transaction processing. The public sample catalog cannot be interpreted as verified pricing, availability or product recommendations.
