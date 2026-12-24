# Where the Money Comes From — Handoff Log

Session-by-session state. Updated by /log mid-session and /wrap at
session end.

For durable choices, see DECISIONS.md.
For the current work arc, see PLAN.md.
For things that didn't work, see FAILURES.md.

---

## 2026-05-26 — Project initialized

**Started from:** New project setup.

**Did:** Created repo, set up CLAUDE.md/DECISIONS.md/HANDOFF.md/PLAN.md/
FAILURES.md, configured slash commands, ran 95% confidence prompt
in chat.

**State:** Foundation in place. PLAN.md arc defined. Ready to begin
work.

**Next:** Fill in CLAUDE.md bracketed sections, then define first arc in PLAN.md.

---

## 2026-05-26 13:41

**What changed:** Completed /clarify + /ce:brainstorm — requirements doc written, stack and architecture decided

**Why:** Needed to resolve open questions (format, interaction model, data pipeline, toolset) before any code is written. All decisions now documented.

**State:** Requirements doc at `docs/brainstorms/channel-profitability-requirements.md`. PLAN.md updated with full arc definition. No code yet — blank slate.

**Next:** Run `/ce:plan` to produce the implementation plan — Python pipeline queries, React component structure, Observable Plot chart specs, build/deploy setup.

---

## 2026-05-26 13:45

**Started from:** New project, workflow files only, no code, no decisions.

**Did:** Ran /clarify + /ce:brainstorm. Reframed from brief's scroll-story assumptions to methodology+challenge interactive piece. Decided stack (React+Vite+TS+Observable Plot), data architecture (Python→JSON baked into Vite build, offline-capable, instant), framing (no CTA, conversation starter), and confirmed Chapter 5 deferred to v2. Wrote full requirements doc.

**State:** No code. Requirements documented. Stack and architecture decided. PLAN.md arc defined. Ready to plan.

**Next:** Run `/ce:plan` working from `docs/brainstorms/channel-profitability-requirements.md`. Verify five open questions against Cinderhaven Postgres before pipeline build (especially: does `dim_channels` exist? Does deduction taxonomy cover slotting/MCB/swell/OTIF for Ch. 3 waterfalls?).

---

## 2026-05-26 ~17:00

**Started from:** U10 (polish/accessibility/deploy) was the last implementation unit. All 5 chapters existed with snapshot/placeholder data.

**Did:** Completed U10 — sr-only DataTables on all chapters, `.sr-only` + `@media print` styles, SVG `<title>` injection on PlotChart, `netlify.toml`. Deployed to Netlify via anonymous deploy; user claimed site and renamed subdomain to `where-the-money-comes-from`. Fixed accidentally-staged `.claude/worktrees/` files. Queried real Cinderhaven database — discovered snapshot data is completely wrong (UNFI/KeHE are distributors not retailers, Whole Foods is a separate channel, Food Service doesn't exist, DTC has zero orders). Found and documented unit mismatch bug (cases vs individual units via `case_pack_qty`). User requested distributor hidden tax in Chapter 3.

**State:** Site live at https://capital.lailarallc.com with placeholder data. `channels.json` and `deductions.json` still have snapshot numbers. Python pipeline not yet updated to real DB. Chapter 3 waterfall excludes distributors.

**Next:** 
1. Update `scripts/01_extract_channel_data.py` to query `cinderhaven_deductions.db` with correct formula (`units_ordered × case_pack_qty` for individual units)
2. Regenerate `src/data/channels.json` with real 7-channel data
3. Update `src/data/deductions.json` — add UNFI/KeHE as `type: 'distributor'` with real deduction waterfall
4. Update `Ch3HiddenTax.tsx` — extend waterfall gate to include distributors (user request: "hidden tax for distribution as well")
5. Rebuild and redeploy to Netlify

---

## 2026-05-26 16:44

**What changed:** Rewrote all chapter narratives to match real Cinderhaven data; switched capital allocation story from DTC vs retail to distributor vs retailer

**Why:** Real data (distributors 90.2% margin, retailers 81.1%, DTC 82.6% tiny scale) tells a different story than the original brief. The DTC-hero framing is not supported by the numbers.

**State:** All 5 chapters updated. `scenarios.json` regenerated ($810K retail vs $902K distributor on $1M, $91K delta). Ch3 side-by-side now shows UNFI (vs retail) or Walmart (vs distributor). 61/61 tests passing, build clean, committed (731fcab).

**Next:** Deploy updated build to Netlify (`netlify deploy --prod --dir=dist` after `npm run build`).

---

## 2026-05-26 16:50

**Started from:** SQLite snapshot in place, real channel/deductions data regenerated. `scenarios.json` still had DTC-vs-retail story. Chapter narratives had not been updated.

**Did:** Regenerated `scenarios.json` (distributor $902K vs retailer $810K on $1M). Rewrote all 5 chapter narratives to match real data — distributors 90.2% margin vs retailers 81.1%. Ch3 side-by-side now shows UNFI (vs retail) or Walmart (vs distributor). Updated 4 test files; 61/61 passing, build clean.

**State:** All chapters tell the real story. Build clean. Netlify still has old build — not yet redeployed.

**Next:** `npm run build` then `netlify deploy --prod --dir=dist` to push updated narrative to live site. Optionally: run `python scripts/00_export_snapshot.py` (live flyctl mode) to populate `units_sold` and get real per-unit data into Ch2.

---

## 2026-05-26 17:06

**What changed:** Ran /ce:compound — documented the full project arc as an architecture-pattern knowledge doc in docs/solutions/

**Why:** Arc is complete and shipped; captured learnings while context is fresh so future builds benefit from the patterns.

**State:** Six learnings documented (SQLite snapshot + baked JSON pipeline, data-first narrative, CPG units mismatch, deduction waterfall, click-to-pin interaction, Observable Plot wrapper). CLAUDE.md updated to surface docs/solutions/ to future agents. All tests passing, live site up.

**Next:** Fresh session — arc is done. v2 options: subscription overlay (Ch5), PDF export, or units_sold real data via flyctl.

---

## 2026-05-26 17:15

**Started from:** Arc complete, live site up. Running /ce:compound to document the project arc.

**Did:** Full /ce:compound run — 3 parallel Phase 1 agents + session history synthesis across 3 prior sessions. Assembled 6-learning architecture-pattern doc. Phase 3 TS + simplicity reviewers applied 5 fixes (compile-error spec prop, JSON import cast, dataById guard, options.x ?? {}, Python row_factory). Added docs/solutions/ to CLAUDE.md for future discoverability.

**State:** Arc fully complete and documented. Live site up. docs/solutions/architecture-patterns/ created. All tests passing. Nothing broken.

**Next:** Start fresh session. Send live link to a real CFO/CEO for feedback, or choose v2 arc: (1) units_sold real data via flyctl, (2) subscription overlay Ch5, (3) PDF export.

---

## 2026-05-26 17:31

**Started from:** Arc 1 complete, live site up, first Sonnet session — ran /improve to audit compliance and data integrity.

**Did:** Full /improve pass — 8 findings fixed. Critical: Ch3 waterfall now includes Promo Costs + Dispute Overhead steps; Contribution matches channels.json for all 10 channels (national mass retailer was $84K off). Typography (Ch1 em dash), Ch3 footnote year FY2024→2026, Ch4 units labeled as model estimate, Ch2 color palette expanded to 8 HK stops, snapshot.db gitignored, README created, CLAUDE.md filled in.

**State:** 61/61 tests passing, tsc clean. Netlify not yet redeployed — live site still has old waterfall numbers.

**Next:** `npm run build && netlify deploy --prod --dir=dist` to push waterfall fix live. Then send https://capital.lailarallc.com to a real CFO/CEO for feedback.

---

## 2026-06-13

**Started from:** Phase 5 sweep deferred fix — export query referenced nonexistent mart columns and carried case-pack inflation bug.

**Did:** Fixed `00_export_snapshot.py`: `units_ordered` → `total_units`, removed `dim_products` FK join (no `product_id` in marts), `order_date` → `created_at` for DTC. Re-ran pipeline. channels.json now has real unit counts (were all null). scenarios.json capital allocation reversed: retail 50.8% margin > distributor 45.3%.

**State:** Pipeline output correct with current platform marts. Committed and pushed (32a4a09). Live site not redeployed — still shows old data.

**Next:** Redeploy to Netlify with corrected data (`npm run build && netlify deploy --prod --dir=dist`). Consider updating chapter narratives — capital allocation story reversed (retail now wins, was distributor). WTMCF Decision #4 (case_pack_qty multiplication) is superseded for mart queries since `total_units` already represents individual units.

---

## 2026-06-29 16:00

**Started from:** CC Fix Brief in progress — prose edits done across all chapters but 3 tests failing from stale expectations. Deploy pipeline untested.

**Did:** Fixed 3 test failures (Ch2 "dollar"→"unit", Ch5 "retail"→"distribution" x2). Committed prose rewrite + test fixes + netlify.toml deletion. Discovered GitHub Actions deploy broken (expired CF token since June 21). Deployed via local `npx wrangler pages deploy`. Fixed ScrollNav: `right: 20px` → `clamp()` anchored to content gutter. Verified at 1280/1600/1920px. Deployed again. All pushed.

**State:** Live site fully updated (retail-wins prose, correct numbers, nav inset). 49/49 tests, build clean. GitHub Actions deploy broken — using local wrangler deploys. All commits pushed.

**Next:** Rotate `CLOUDFLARE_API_TOKEN` in GitHub repo secrets to restore CI/CD, or continue local deploys. Project overdue for `/improve audit-only` (last audit: 2026-05-26).

---

## 2026-12-06 21:30

**Started from:** Contribution margins differed from the channel tool; owner ruled definition R with six conditions.

**Did:** Moved to definition R (73a7452: promo from fct_promotions, gross deductions, DTC costs, labour as its own assumption step, bridge to canon 49.01%). Owner's three fixes: method note adds recorded vs assumed dispute hours (12,095 vs 5,142) and the 2026-06-30 data-copy line (44f284d). Browser check at 1440/375 found and fixed: Ch3 waterfall sorted alphabetically (0a087c2, Plot ordinal domain), page 1,870px wide from table.sr-only and method table overflow on phone (9cd6878). Both pre-existed on live. DECISIONS ab08049. Merged on owner's "merge it"; deployed via GitHub Actions (works again). data/snapshot.db with DTC rows now in main checkout (gitignored); old copy in session scratchpad.

**State:** Both tools live on definition R; canon unchanged at 49.01%. CI green on both mains (capital ab08049, channel 705e87b). Worktrees and fix branches removed. Not verified: figures against the live DB (needs a password; owner accepted as unverified); refresh_data.fetch_r_inputs SQL never run against a real DB; -0.19 pt residual to canon not split; disputes_filed constants unsourced. Live sites checked by curl only, not visually.

**Next:** Owner edits three posts, the work page and the five "trade spend is not yet in the data" lines, then says "push". Tracked open items: split the -0.19 pt residual; source disputes_filed; run fetch_r_inputs against the DB when a credentialed session exists; capital Ch3 on phone - "$5.0M" axis label overlaps "Contribution Dollars ->" and waterfall labels are tiny (pre-existing).

---

## 2026-12-07 16:47 (wrap): Prompt B wording and display fixes

**Started from:** Prompt B, job 5: axis titles overlapped tick labels at 375px.

**Did:** PR #2 (`pb/narrow-375`). Margins widened for 13px text (all five chapter charts and the waterfall). Below 640px each chart keeps a 640px minimum and scrolls inside its box, so text renders at 12 to 13px (was 6.6px). Waterfall text is 12px at every width (owner ruling); the two waterfalls stack in one column (owner accepted); the waterfall redraws on resize via a debounced ResizeObserver, with a test.

**State:** PR #2 open, not merged; vitest 53 pass; CI client-mode, drift x2, golden pass. Two local pytest items need the gitignored `data/snapshot.db`.

**Next:** Owner reviews the stacked waterfalls at 1440 and merges PR #2. Remove worktree `where-the-money-comes-from-pb-375` after merge.

---

## 2026-12-16 — /improve batch pass (branch claude/improve-2026-12-16)

**Started from:** origin/main 357d1e8. Note: the 2026-12-07 entry says PR #2 was open; it merged (6ee495a, 2026-12-07). The shared checkout sits on main at 2095e28, 6 commits behind origin/main; left alone.

**Did:** Worktree `C:/Users/mssha/projects/published/where-the-money-comes-from-improve-2026-12-16`, branch `claude/improve-2026-12-16`, local commits only (not pushed, not merged). Snapshot pytest checks skip without the gitignored db; vitest guard for prose figures; eslint.config.js (lint was broken); CI tests.yml; CLAUDE.md stack facts; DECISIONS 2026-06-29 superseded. ce-code-review: 2 confirmed findings fixed (vacuous test removed; psycopg2-binary in CI).

**State:** vitest 61/61, tsc 0, eslint 0, vite build ok; pytest 40 passed 1 skipped (was 40 passed 1 failed 1 error); drift gate clean; client-mode 7/7; golden 4/4.

**Needs you:**
1. Chapter 4 labels average contribution per unit at each volume as "marginal", and the prose says "every additional unit earns a little less". True marginal break-even is about 3.0M units/yr, not the 5.3M shown (2026-09-23 audit). Recommend: relabel to "contribution per unit at volume" and keep 5.3M, or switch to true marginal and restate 3.0M. Unchanged until you rule.
2. deploy.yml deploys without running any tests. Recommend: add the tests.yml steps (or `needs:`) before the build.
3. CLAUDE.md "Work on main branch by default" conflicts with the global worktree rule (2026-11-11). Recommend: replace it with a pointer to the global rule.
4. client-mode.yml (engagement-template scaffold): error text says to set a repo-level secret with `--repo MsShawnP/<repo>` (contradicts org-level secrets); comment says v0.2.1, installs v0.2.2. Fix in engagement-template, then re-vendor.
5. `00_export_snapshot.py --seed` gives NULL units, so 03_extract_scenarios.py stops. Fixing needs unit counts from a credentialed live export.

**Next:** Review and merge `claude/improve-2026-12-16`; watch the first tests.yml run on the PR. Then rule on Needs you 1 and 2.
## 2026-12-17 19:11

**What changed:** `scripts/00_export_snapshot.py` now load secrets from this repo's gitignored `.env` (PR #10).

**Why:** Secrets come from the repo's own `.env`, never from Windows variables (global CLAUDE.md, 2026-12-17). CI and live apps keep their own secrets.

**State:** The cinderhaven-db superuser password was rotated today and this repo's `.env` holds the new one; one script was proven to connect from `.env` alone.

**Next:** Nothing open from this change.

---

## 2026-12-17 23:08

**What changed:** prod_guard re-vendored to the current fleet-ops master (sha256 d0e34af6431a), PR #12.

**Why:** The old copy misread some connection forms, so a target pointing at a production tunnel could pass.

**State:** The copy matches the master byte for byte; CI on main is green. No other file changed.

**Next:** Nothing open from this change.

---

## 2026-12-18 11:52

**What changed:** Chapter 4 relabelled from marginal to average contribution per unit; 5.3M units kept.

**Why:** The curve plots the average at each volume. Owner approved 2026-12-18 (NEEDS-YOU #129).

**State:** 61 front-end tests pass locally. No figure changed. Merge redeploys capital.lailarallc.com.

**Next:** Decide whether deploy.yml should wait for tests.yml.

---

## 2026-12-21 13:23

**What changed:** Build tools updated within their current major versions; read-only workflow tokens.

**Why:** OPEN-ITEMS #75: Dependabot and code-scan alerts.

**State:** npm audit finds 0. The new build matches the old one pixel for pixel at 1440 and 375. 61 tests pass. Nothing visitors see changed.

**Next:** Nothing open from this change.

---

## 2026-12-23 23:07

**What changed:** Voice v3 replaces the Economist style bullet.

**Why:** Shawn approved voice v3 on 2026-12-23; it replaces the Economist voice.

**State:** `CLAUDE.md` only; no code or figure changed.

**Next:** Nothing open from this change.

---
