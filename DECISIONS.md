# Where the Money Comes From — Decisions Log

Permanent record of choices that should survive session turnover.
If a decision is reversed, strike it through and add the replacement
below — don't delete.

---

## Format

Each entry:
- **Date** — when decided
- **Decision** — one sentence, imperative voice
- **Why** — the reasoning, including what was tried and rejected
- **Scope** — what this applies to (file, chunk, deliverable, or "global")
- **Do not** — explicit anti-instructions, if any

---

## Architecture & Pipeline

### 2026-05-26 — Use React + Vite + TypeScript + Observable Plot for the frontend
- **Why:** React handles chapter navigation and interactive state (channel selection, view toggles). Observable Plot produces clean SVG charts styleable to Lailara exactly — better output than Recharts/Nivo for analytical ranked/waterfall charts. Vite bundles JSON data at compile time for instant, offline-capable rendering. Consistent with Retailer Deduction Recovery project stack.
- **Scope:** Global — all frontend code in this project
- **Do not:** Do not introduce D3 directly, Recharts, Nivo, or a second chart library. Observable Plot covers all chart types needed. Do not use Scrollama or scroll-triggered reveals — chapter navigation is explicit user-controlled.

### 2026-05-26 — Bake all data into the build at compile time; no runtime data fetching
- **Why:** CFO must experience instantaneous load with no waiting. Piece must work offline after initial page load. Cinderhaven data is synthetic and static — it doesn't change between visits. Python pipeline runs once against Postgres, outputs JSON to `src/data/`, Vite bundles it as static imports. All charts render on first paint.
- **Scope:** Global — data pipeline and all chart data
- **Do not:** Do not add runtime fetch calls, API endpoints, or async data loading. Do not connect the frontend directly to Postgres. If data needs updating, re-run the Python pipeline and rebuild.

---

## Data & Schema

### 2026-05-26 — Cinderhaven data source is the SQLite file, not Postgres
- **Why:** The Cinderhaven Postgres platform is not directly accessible from this machine. The SQLite export at `../retailer-deduction-recovery/data/cinderhaven_deductions.db` is complete and reconciled — it's the correct source. Snapshot/fabricated JSON is not acceptable for a live CFO-facing piece.
- **Scope:** Python pipeline scripts (`scripts/01_extract_channel_data.py`, etc.). Any future data update must pull from the SQLite file or a fresh export.
- **Do not:** Fabricate or estimate channel P&L numbers. Do not query Postgres directly unless the connection string is verified and accessible. Do not ship placeholder data to the live site.

### ~~2026-05-26 — Individual units require case_pack_qty multiplication; never use raw order_lines.units_ordered as unit count~~
- ~~**Why:** `order_lines.units_ordered` is in **cases**, not individual units. `sku_costs.cogs_per_unit` is per individual unit. Mixing these produces wildly wrong margins. Correct formula: `individual_units = SUM(ol.units_ordered * pm.case_pack_qty)`, `cogs = SUM(ol.units_ordered * pm.case_pack_qty * sc.cogs_per_unit)`.~~
- ~~**Scope:** All pipeline scripts and any ad-hoc SQL against the Cinderhaven schema.~~
- ~~**Do not:** Do not use `units_ordered` as a unit count without multiplying by `case_pack_qty`. Do not use `shipments.units_shipped` as a substitute (also in cases).~~
- **Superseded 2026-06-13:** Platform dbt marts (`fct_retailer_orders`, `fct_distributor_orders`, `fct_dtc_orders`) now provide `total_units` which already represents individual units. The case_pack_qty multiplication is handled inside the mart models. This decision only applies when querying raw/staging tables directly. See replacement below.

### 2026-06-13 — Use `total_units` from platform marts for individual unit counts
- **Why:** The dbt mart layer (`fct_retailer_orders.total_units`, `fct_distributor_orders.total_units`, `fct_dtc_orders.total_units`) already performs the `units_ordered × case_pack_qty` multiplication. Querying `total_units` directly gives correct individual unit counts without a `dim_products` join. The old export query was joining on a nonexistent `product_id` FK and duplicating the case-pack math.
- **Scope:** `scripts/00_export_snapshot.py` and any future pipeline code querying the `public_marts` schema.
- **Do not:** Join `dim_products` for `case_pack_qty` when querying mart fact tables — the multiplication is already done. If querying `raw.*` or `staging.*` tables directly, the original rule still applies.

---

## Visualization

### 2026-05-26 — Ch3 side-by-side comparison direction: retail → UNFI, distributor → Walmart
- **Why:** When a retail channel is selected the most instructive contrast is the best-structured distributor (UNFI — low deductions). When a distributor is selected, the contrast is the highest-deduction retailer (Walmart). This asymmetry maximises the visible gap and makes the structural difference legible.
- **Scope:** `Chapter3.tsx` `getComparisonChannel()` logic and waterfall headings
- **Do not:** Do not default to DTC as the universal comparison — DTC is too small a channel to be the reference point for all other channels.

---

## Output Formats

### 2026-05-26 — No CTA; this piece is a conversation starter, not a funnel
- **Why:** The piece is sent directly by Shawn to a specific prospect before or after a conversation. The CFO is already in a relationship context. A CTA adds friction and changes the tone from "here's something interesting" to "here's a sales page." The piece does the priming; the conversation closes the loop.
- **Scope:** Global — product framing and page design
- **Do not:** Do not add email gates, contact forms, download buttons, or "book a call" links. Do not design the ending as a conversion moment.

---

## Writing & Voice

### 2026-05-26 — Narrative follows data; brief framing is a starting point, not a constraint
- **Why:** Real Cinderhaven numbers showed distributors at 90.2% margin vs retail at 81.1%. The original brief's DTC-hero framing wasn't supported by the data. Rewriting to match produced a more honest and credible piece.
- **Scope:** All chapter prose, framing text, and callout copy
- **Do not:** Do not write or preserve prose that contradicts the actual data values. If data is refreshed (e.g., `units_sold` populated via live export), update prose to match.

### 2026-05-26 — Waterfall must include all cost components to match contribution_dollars
- **Why:** The Ch3 deduction waterfall's final "Contribution" step was missing promo_costs and overhead_cost, producing a number $17K–$84K higher than channels.json depending on the channel. A CFO comparing the waterfall to the summary charts would see different numbers and lose trust. Fix: `02_extract_deductions.py` now loads and applies both fields as explicit steps.
- **Scope:** `scripts/02_extract_deductions.py`, `src/data/deductions.json`, and any future pipeline that builds a waterfall.
- **Do not:** Do not stop the waterfall at COGS. Promo Costs and Dispute Overhead must appear as explicit steps so the final Contribution label matches `contribution_dollars` in channels.json for every channel.

---

## Deployment

### ~~2026-06-29 — Deploy locally via `npx wrangler pages deploy`; do not rely on GitHub Actions~~ (superseded 2026-12-16, see below)
- **Why:** GitHub Actions deploy has been broken since June 21 (expired `CLOUDFLARE_API_TOKEN` secret). Local wrangler uses browser OAuth which is always current. The deploy command is `npx vite build && npx wrangler pages deploy dist --project-name capital-lailarallc`. Site is on Cloudflare Pages, not Netlify.
- **Scope:** All deploys of this project until the GitHub secret is rotated.
- **Do not:** Do not attempt `netlify deploy` — the project moved to Cloudflare Pages. Do not assume pushing to main triggers a working deploy.

---

### 2026-12-05 — Contribution is definition R; labour stays an assumption
- **Decision (owner ruling):** Contribution = revenue − COGS − all deductions (before recoveries) − promo (`fct_promotions`) − DTC shipping, platform fees, refunds, chargebacks − dispute labour. Labour = chargebacks × 1.5 h × $35, shown as its own step with margin before and after. Both tools agree to the cent; the canon (49.01%) is unchanged and bridged in the method note.
- **Why:** The two tools subtracted different costs and gave different margins for the same channel. Recorded hours (12,095 h all channels, earlier pull; ~1.8 h per dispute, synthetic) were not adopted: they are on the data model 2.0 list and switching would move every figure a second time. The note says labour is likely understated.
- **Calls made by Claude, for review:** the all-channel recorded-hours figure comes from the earlier pull because the 2026-06-30 copy holds retailer hours only; fixed the Chapter 3 waterfall's alphabetical step order and the sr-only table that pushed the page to 1,870px (both on main before this work). The 2026-06-29 "do not rely on GitHub Actions" entry may be stale now that secrets are org-level; the 2026-12-05 deploy ran through Actions.
- **Do not:** Do not type a margin figure into page copy; read it from the generated JSON. Do not subtract net-of-recovery deductions without the owner's ruling.


### 2026-12-16 — Deploys run through GitHub Actions (supersedes 2026-06-29)
- **Decision (Claude, for review):** `.github/workflows/deploy.yml` on push to main is the deploy path. Local `wrangler pages deploy` stays a fallback only.
- **Why:** The 2026-06-29 rule existed because the repo-level CLOUDFLARE_API_TOKEN expired. Secrets are now org-level; the Actions deploy of ab08049 succeeded on 2026-12-06 (FAILURES 2026-06-29 marked resolved).
- **Scope:** Deploys of this repo.
- **Do not:** Do not create a repo-level Cloudflare secret to fix a failing deploy; the secret lives at the org.

### 2026-12-16 — Calls made in the /improve pass (Claude, for review)
- **Snapshot checks skip, not fail, without data/snapshot.db.** The file is gitignored, so a fresh clone or CI failed 2 items. The fixture now skips with the rebuild command; the vacuous `test_snapshot_db_exists` was removed (its skip made it unable to fail).
- **Prose figures are guarded by a source-text test.** `src/chapters/proseFigures.test.ts` imports each chapter with `?raw` and checks the typed figures against the JSON. Chosen over rewriting the copy to render from JSON (alternative), which would change visitor-facing text and needs the owner's eye. Cost: a copy edit that rewords a guarded phrase fails the test; update the test phrase with the copy.
- **ESLint flat config follows the Vite React-TS template**, with `argsIgnorePattern: '^_'` to match tsc's noUnusedParameters (the five PlotChart render callbacks take `_container`).
- **New tests.yml does not gate the deploy.** deploy.yml still builds without tests; gating it touches the production deploy path and is the owner's call (HANDOFF Needs you). tests.yml installs psycopg2-binary so test_prod_guard_wiring.py runs instead of import-skipping; it opens no database.
- **Safe defaults taken for owner items:** Chapter 4 "marginal" label and 5.3M threshold unchanged; CLAUDE.md "work on main" rule unchanged; client-mode.yml (vendored scaffold) unchanged.

### 2026-12-24 — Trade is never counted twice (Claude, for owner review)

**Decision:** The live export leaves out billbacks the platform marks as inside the trade allowance.

**Why:** In the rebuilt world a promo billback is one part of its payment's trade allowance (platform U11, ruling 20261223-2316), so adding the two counts trade twice. Today's production still has billbacks on top of the allowance, so today's figures must not move. The code reads the platform's own flag, `int_all_deductions.inside_trade_allowance`, through `to_jsonb`: missing or false, every row counts as before; true, the row is left out. No switch to remember on go-live day.

**Scope:** Deductions by type and by quarter in `scripts/00_export_snapshot.py`. The seeded constants are today's data and do not change.

---

### 2027-01-02 — Chargeback dollars are their own line (owner)
What retailers and distributors charge back comes off as a line named "Chargebacks", after deductions and fines, so the margin bridge to the platform has no chargeback step. It is there only when the data has it: the published data and its figures do not change. The method note names it, and says that neither company margin is one of Cinderhaven's published reference figures.

**Scope:** `scripts/channel_economics.py` (the same file in both margin tools) and what reads it.
**Do not:** fold chargebacks into deductions or fines, or show a $0 line when the data has none.

**In the Walmart volume curve** chargebacks rise with volume, as deductions do: the data does not say how they would scale (Claude, for owner review).

---

### 2027-01-02 — The page works its findings out from the data (owner asked for the rewrite)
Sentences that name a best or worst channel, a gap or a ranking are built from the data the page loads, in `src/utils/findings.ts`. The published data and the rebuilt data rank channels differently, so a typed sentence would be wrong on one of them.
**Do not:** type a figure or a ranking into the page's sentences. The unit test reads for them.

---

## Reversed / Superseded

When a decision is overturned:
1. Strike through the original entry above (don't delete)
2. Add a new entry below with the replacement decision
3. Note the link in both directions

This preserves the history of why something is the way it is.

## 2027-01-02 — The labour line says it counts chargebacks (owner asked; the reviewer ruled)
The assumed labour is charged on every chargeback, disputed or not (owner ruling 2026-12-05). It does not count disputes of deductions, which are a different and smaller number in the rebuilt data. So the page calls it labour on chargebacks, not dispute labour. What it counts, its rate and every figure are unchanged.
The data's step labels keep their names, which tests and code look up; the chart shows the new words.
**Do not:** call it dispute labour on the page, or change what it counts without the owner.
