# Application architecture

```text
Browser
  ├─ UI / navigation / filters (index.html, app.mjs, styles.css)
  ├─ validated synthetic catalog (data.mjs)
  ├─ search & kit modules
  ├─ planner / estimate / recorded-purchase rules
  │    └─ browser localStorage
  └─ device-only QA counters (optional; disabled initially)
   
Static HTTPS hosting -> dist/
Node build -> static guide pages
Node test -> synthetic regression cases
```

The UI never stores payment credentials or sends purchase instructions. Changing a planning selection updates normalized local state; real-world spending changes only when manually recorded as an explicit purchase. The demo data layer has fictitious IDs and a reserved invalid domain. It never links to a real product or merchant.

For deployment changes, use separate private infrastructure, apply a configuration review, run the build and tests, perform a fresh desktop/mobile smoke test and review outbound links. Do not merge sensitive data into the public repository even temporarily: commits and cached copies may remain accessible.
