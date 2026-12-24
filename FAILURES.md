# Where the Money Comes From — Failure Log

What was attempted that didn't work, why it didn't work, and what was
tried next.

Lower bar than DECISIONS.md — capture failures even when they didn't
produce a durable rule. The whole point: future-you (or future-Claude)
shouldn't re-attempt dead ends because the lesson got lost.

---

## Format

### YYYY-MM-DD — [One-line failure description]

**Attempted:** [What was tried]

**Why it didn't work:** [Concrete reason, not "it broke." If the
failure mode was technical, name the specific issue. If the failure
mode was scope or approach, name that.]

**What we tried instead:** [The next attempt, which may also have
failed and may have its own entry below]

**Status:** Resolved / open / abandoned

**Tags:** [keywords for future text-search — e.g., "rendering, pandoc,
quarto" or "scope, scrollytelling, decoration"]

---

## Entries

### 2026-05-26 — Brief's prescriptive tool/format assumptions anchored the design conversation

**Attempted:** Starting /clarify and /ce:brainstorm with the original project brief's specifics in context (scroll story, D3, Scrollama, Excel model as standalone deliverable, Jupyter notebook).

**Why it didn't work:** The brief was thorough and detailed, which caused its tool and format choices to be treated as given rather than as open questions. Several exchanges were spent confirming the user wasn't married to those choices before the real framing questions (delivery mechanism, interaction model, offline requirement) could be asked directly.

**What we tried instead:** Explicitly asked the user to confirm the toolset was open ("not married to those choices") early in /clarify, which unblocked the actual design conversation. Going forward: when a detailed brief exists, open /clarify by flagging its assumptions explicitly rather than working around them.

**Status:** Resolved

**Tags:** brief, anchoring, clarify, scope, toolset, workflow

### 2026-05-26 — Netlify CLI login inaccessible from Claude's PowerShell process

**Attempted:** Running `netlify login` in a background PowerShell process to authenticate the CLI, then using `netlify deploy` with the token.

**Why it didn't work:** Two compounding problems: (1) `netlify login` opens a browser OAuth flow with a 2-minute timeout — Claude's background process timed out before the user could complete it. (2) Even when the user ran `netlify login` in their own terminal, the auth token lives in Windows Credential Manager and is process-scoped — Claude's separate PowerShell process couldn't read it.

**What we tried instead:** `netlify deploy --allow-anonymous` — creates a claimable draft URL without any auth token. User claims the site via the Netlify dashboard within the 24h claim window. Worked cleanly.

**Status:** Resolved

**Tags:** netlify, deployment, windows, credential-manager, auth, powershell, cli

### 2026-05-26 — Snapshot channel data was structurally wrong

**Attempted:** Using `src/data/channels.json` snapshot data (fabricated placeholder values) as the data source for the live site.

**Why it didn't work:** The snapshot had invented channel groupings ("UNFI / Whole Foods" as one merged retailer, "Food Service" as a channel) and fabricated numbers that bore no relationship to the real Cinderhaven database. UNFI and KeHE are distributors in the real DB, not retailers. Whole Foods is a separate direct retailer. Food Service doesn't exist. DTC has zero order history.

**What we tried instead:** Queried the real Cinderhaven SQLite DB at `retailer-deduction-recovery/data/cinderhaven_deductions.db`. Found correct channel structure and computed real P&L using `units_ordered × case_pack_qty` for individual units and `cogs_per_unit` per individual unit. Pipeline update and JSON regeneration is next session's first task.

**Status:** Open — pipeline not yet updated, site still serving placeholder data

**Tags:** data, snapshot, pipeline, channels, units, cogs, math, accuracy

### 2026-05-26 — Unit mismatch in P&L computation (cases vs individual units)

**Attempted:** Computing contribution per unit using `SUM(units_ordered)` directly from `order_lines` as the unit count.

**Why it didn't work:** `order_lines.units_ordered` is in **cases**, not individual units. `sku_costs.cogs_per_unit` is per individual unit. Dividing revenue by case count and multiplying COGS by case count produced absurd margins (78% for Walmart). The correct formula requires joining `product_master` to get `case_pack_qty` and computing `SUM(units_ordered × case_pack_qty)` for individual units.

**What we tried instead:** Corrected the formula: `individual_units = SUM(ol.units_ordered * pm.case_pack_qty)`, `cogs = SUM(ol.units_ordered * pm.case_pack_qty * sc.cogs_per_unit)`. Produces realistic margins (31–43% by channel).

**Status:** Resolved in queries; pipeline script not yet updated to reflect this

**Tags:** math, units, cases, case-pack, cogs, pipeline, sql, channels

### 2026-05-26 — PowerShell here-string breaks git commit messages containing apostrophes

**Attempted:** `git commit -m @'...'@` with a multi-line message body that contained apostrophes (e.g., "doesn't", "it's").

**Why it didn't work:** PowerShell 5.1 single-quoted here-strings terminate at the first bare `'` inside the body when passed to a native executable. Git receives a truncated message and treats the remainder as file path arguments, producing `pathspec did not match` errors.

**What we tried instead:** Used the `Bash` tool for all git commits with multi-line or apostrophe-containing messages. Works cleanly every time.

**Status:** Resolved — use Bash for git commits going forward.

**Tags:** git, powershell, commit, here-string, bash, workflow

### 2026-05-26 — Python encoding failure on Windows when extracting session JSONL files

**Attempted:** Running `ce-sessions` extraction scripts (`extract-skeleton.py`, `extract-metadata.py`) via the Git Bash `python3` command.

**Why it didn't work:** Two compounding issues: (1) `python3` is not on the PATH in the Git Bash environment on this Windows machine — the executable is at `C:/Users/mssha/AppData/Local/Microsoft/WindowsApps/python`. (2) Even with the correct path, the Windows default locale is cp1252, which can't encode certain Unicode characters in session JSONL files — fails with `UnicodeEncodeError: 'charmap' codec can't encode character`.

**What we tried instead:** Used full path `/c/Users/mssha/AppData/Local/Microsoft/WindowsApps/python` and prepended `PYTHONUTF8=1` to force UTF-8 output encoding. Both fixes are required together.

**Status:** Resolved — always use `PYTHONUTF8=1 /c/Users/.../python` for ce-sessions scripts on this machine.

**Tags:** python, windows, encoding, unicode, cp1252, ce-sessions, bash, path

### 2026-06-29 — GitHub Actions deploy broken by expired Cloudflare API token

**Attempted:** Pushing to main to trigger the GitHub Actions `Deploy to Cloudflare Pages` workflow (uses `npx wrangler pages deploy` with `CLOUDFLARE_API_TOKEN` from repo secrets).

**Why it didn't work:** The `CLOUDFLARE_API_TOKEN` stored in GitHub Secrets expired or was revoked sometime after June 20. Wrangler returns `Authentication error [code: 10000]` and `Invalid access token [code: 9109]`. Three consecutive deploys (June 21 x2, June 29) all failed identically. The last successful Actions deploy was June 20 (commit c3af1b8).

**What we tried instead:** Ran `npx wrangler login` locally (browser OAuth), then `npx wrangler pages deploy dist --project-name capital-lailarallc`. Deployed successfully. Adopting local deploys until the GitHub secret is rotated.

**Status:** Resolved 2026-12-06 — org-level CLOUDFLARE_API_TOKEN; the Actions deploy of ab08049 succeeded.

**Tags:** cloudflare, deploy, github-actions, api-token, wrangler, ci-cd

### 2026-12-06 - Observable Plot sorted the Chapter 3 waterfall alphabetically

**Attempted:** Rendering the Ch3 contribution waterfall with an ordinal x scale built from step labels.

**Why it didn't work:** Plot sorts an ordinal domain alphabetically unless `domain` is given, so the steps rendered out of waterfall order. It was live this way before this session.

**What we tried instead:** Set `x.domain: barData.map(d => d.label)` (0a087c2).

**Status:** Resolved

**Tags:** observable-plot, ordinal, domain, waterfall, chart-order

### 2026-12-06 - Screen-reader table made the page 1,870px wide

**Attempted:** Hiding the chart data tables with the `.sr-only` pattern (width: 1px; overflow: hidden).

**Why it didn't work:** A `<table>` ignores `width: 1px`; it sizes to content. The page was 1,870px wide on desktop and zoomed out on phones, live before this session.

**What we tried instead:** Added `table.sr-only { display: block; }` (9cd6878). Check `document.documentElement.scrollWidth` against the viewport at 1440 and 375.

**Status:** Resolved

**Tags:** css, sr-only, table, overflow, responsive, accessibility

### 2026-12-06 - Unformatted JSX template left doubled braces and missing spaces

**Attempted:** Inserting the method-note sentences into MethodNote.tsx from a string template.

**Why it didn't work:** Template braces came through as `{{...}}` (Vite 500), and line-wrapped JSX dropped spaces ("12,095hours").

**What we tried instead:** Stripped the extra braces; reflowed with explicit `{' '}`. Render in a browser after any JSX copy edit; tests did not catch either.

**Status:** Resolved

**Tags:** jsx, react, template, whitespace, vite

### 2026-12-07 — Waterfall at 12px: side by side overlapped, matchMedia broke vitest

**Attempted:** Raise waterfall text to 12px with the two waterfalls side by side, using window.matchMedia to pick the narrow mode.

**Why it didn't work:** At about 534px each, 12px value labels across 16 steps overlapped (14 pairs). jsdom has no matchMedia, so 5 vitest tests failed.

**What we tried instead:** Stacked the waterfalls in one column, drew at container width, used window.innerWidth <= 640 and a guarded ResizeObserver.

**Status:** Resolved

**Tags:** observable plot, waterfall, font size, jsdom, matchMedia, resize

### 2026-12-16 — ESLint 9 found no config; npm run lint was broken

**Attempted:** `npm run lint` (`eslint .`) in a fresh worktree.

**Why it didn't work:** ESLint 9 needs a flat `eslint.config.js`; the repo had the dev dependencies but no config file, so lint exited 2. Nothing ran lint, so nobody saw it.

**What we tried instead:** Added the Vite React-TS flat config (f370342) and a CI lint step.

**Status:** Resolved

**Tags:** eslint, flat-config, lint, ci

### 2026-12-16 — Fresh clone failed pytest on the gitignored snapshot.db

**Attempted:** `python -m pytest tests -q` in a fresh worktree.

**Why it didn't work:** test_canonical_regression asserted data/snapshot.db exists; the file is gitignored, so 1 failed and 1 errored.

**What we tried instead:** Fixture skips with the rebuild command (8e1a80f); vacuous existence test removed after code review.

**Status:** Resolved

**Tags:** pytest, snapshot, gitignore, fresh-clone

### 2026-12-16 — Shared checkout had an empty node_modules

**Attempted:** Junction the worktree's node_modules to the shared checkout's to avoid reinstalling.

**Why it didn't work:** The shared checkout's node_modules directory was empty.

**What we tried instead:** `npm ci --ignore-scripts` in the worktree from the existing lockfile (no new dependencies).

**Status:** Resolved

**Tags:** npm, node_modules, worktree

### 2026-12-24 — A test run opened an administrator connection to production

**Attempted:** Claude proved PR 21's new tests by running them against the old `scripts/00_export_snapshot.py`, to show they fail there.

**What ran:** `flyctl postgres connect -a cinderhaven-db`, a real one, started at 18:32:40 from `test_without_a_url_it_stops_before_touching_the_snapshot`. With no user named, it signs in as `postgres`. It got the script's first query on its input, the revenue-by-channel SELECT. It hung and was stopped by hand within the script's 180-second limit. Whether the SELECT ran is not known. The script holds 8 queries, all SELECT; only the first could have been sent. Its output file was a temporary one.

**Why it didn't work:** The test faked `psycopg2.connect` and the prod guard's port lookup. The old script used neither: it started `flyctl` through `subprocess.run`, which the test left real. The prod guard was never in that path. The new script stops before that point, so the same test was safe on the new code and unsafe on the old.

**What we tried instead:** An automatic fixture in `tests/test_prod_guard_wiring.py` makes `subprocess.run` and `subprocess.Popen` fail the test. channel-profitability-analysis `tests/test_refresh_login.py` has the same block in the fixture all its tests use. The old-code run was repeated with that block and with `flyctl` off PATH: 2 tests failed as they should, and nothing was started.

**What the guard does not cover:** only those two files have it. Of the other tests here, `test_canonical_regression.py` and `test_promo_inside_trade.py` mention the export script and neither runs it. In channel-profitability-analysis, `test_refresh_writes_r.py` and `test_promo_inside_trade.py` load `refresh_data.py` with no block; that script now starts only Python, never `flyctl`.

**Next time:** before running a test against older code, take `flyctl` off PATH for that run. The test's fakes are written for the new code, so they cannot be trusted to hold the old one.

**Status:** Resolved

**Tags:** pytest, flyctl, production, administrator, subprocess, prod-guard, old-code
