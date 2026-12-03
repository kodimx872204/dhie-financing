# DRC Health Financing vs Peers

A standalone web app that benchmarks the Democratic Republic of the Congo's health financing against African peer groups, using the WHO Global Health Expenditure Database (GHED). Part of the DRC Health Intelligence Engine (DHIE).

The front end is a static site: plain HTML, CSS and JavaScript, with libraries bundled locally and no build step. Data comes from a **Supabase** database (Postgres), managed through an **admin page** where the team uploads, checks, previews, publishes and rolls back versions of the data. If the database can't be reached, the site falls back to the copy of the data shipped in `public/data/`.

## Methods and citation

Every source, cleaning rule and calculation is documented in the methods note: Mubay Pamimbo, A. (2026). *DHIE methods note: DRC health financing and outcomes benchmark* (v1). Zenodo. https://doi.org/10.5281/zenodo.24774410 ([![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.24774410.svg)](https://doi.org/10.5281/zenodo.24774410)). GitHub's "Cite this repository" button uses `CITATION.cff`.

## How the data flows

```
WHO GHED Excel ─► admin.html (processed in the browser, validated)
                       │  save as draft (editors and owners)
                       ▼
                 Supabase: datasets + panel_rows (versioned)
                       │  publish / restore (owners only)
                       ▼
                 index.html reads the published version
                 (falls back to public/data/ if the database is down)
```

## Admin page: `/admin.html`

- **Sign in** with an email link. No passwords.
- **Upload** the full GHED Excel export (or a panel CSV). The file is processed in your browser in a few seconds, using the same cleaning rules as `scripts/build_data.py`. Only the resulting table (~600 rows) goes to the database.
- **Validation report** before saving:
  - checks: DRC present, 41 countries, continuous years, financing shares add to 100%, no negative values, shares within range
  - a comparison of the headline figure with the published version
  - a file that fails a check cannot be saved.
- **Versions:** each upload is a draft. Team members can **preview** a draft on the real site (`/?preview=<id>`); the public can't see it.
- **Publish / Restore** (owners): switches the public site instantly. The previous version is archived and can be restored with one click.
- **Team** (owners): add or remove editors and owners by email.
- **Recent activity:** who uploaded, published, restored or changed the team, and when.

### Roles

| | Visitor | Editor | Owner |
|---|---|---|---|
| See the published data | ✓ | ✓ | ✓ |
| Upload drafts, preview drafts | | ✓ | ✓ |
| Delete own drafts | | ✓ | ✓ |
| Publish, restore, delete any version | | | ✓ |
| Manage the team | | | ✓ |

These rules are enforced **in the database** with row-level security and owner-only functions, not just by hiding buttons. See `supabase/migrations/`.

## Backend setup (already done for the production project)

1. Create a Supabase project. Apply the SQL files in `supabase/migrations/` in order (SQL editor, or `supabase db push`).
2. Put the project URL and publishable key in `public/assets/config.js`. The publishable key is meant to be public; security comes from row-level security.
3. In Supabase, go to **Authentication → URL Configuration**:
   - set **Site URL** to the site's address (e.g. `https://kodimx872204.github.io/dhie-financing/`)
   - add `https://kodimx872204.github.io/dhie-financing/admin.html` under **Redirect URLs**.
4. Add the first owner in the SQL editor: `insert into public.team_members (email, role) values ('you@example.org', 'owner');`
5. Optional, recommended for a team: set up custom SMTP (**Authentication → Emails**). Supabase's built-in email service sends only a few sign-in emails per hour.

If you change the Supabase project, also update the `connect-src` address in `netlify.toml`, `vercel.json` and `nginx.conf`.

## Features

- **Filters:** peer group (low-income Africa, EAC, SADC, ECCAS, fragile & conflict-affected), comparison country (any of 40), indicator (7), comparison window (4) and documented-years-only.
- **Shareable views:** every filter is stored in the URL (e.g. `?group=eac&country=KEN&ind=oops_che`). **Copy link** puts the current view on the clipboard.
- **Views:**
  - trend with peer interquartile bands
  - funding gap to the peer median
  - country ranking
  - spending vs income, with a fitted trend
  - who pays (financing mix)
  - seven-indicator scorecard
  - change since before COVID-19
- **Policy findings:** 3–6 auto-generated findings, each with the evidence and a suggested action. They follow the selected peer group.
- **Distance to targets:**
  - DRC against the Abuja 15%, government health spending ≥ 5% of GDP and out-of-pocket ≤ 20% benchmarks, and against the peer median
  - the trend over the last 10 years, the year each benchmark is reached at that pace, and a status (met / on track for 2030 / off track / stalled / getting worse)
  - targets are set in `TARGETS` in `assets/app.js`.
- **Fiscal-space simulator:** sliders for GDP growth, government spending (% of GDP) and the health share of the budget, plus a target year and presets (Abuja 15%, a bigger budget, both). Shows government health spending per person, its share of GDP, extra money compared with the current trend, and the year the peer median is reached. Scenarios are saved in the link.
- **Coverage and outcomes** (WHO Global Health Observatory):
  - indicators: UHC service coverage index, maternal mortality, mortality aged 5–14, adult mortality, catastrophic spending, crude death rate
  - charts: each indicator against government health spending, with the cross-country trend and the "expected for DRC's spending" value, plus a trend against the peer range
  - an outcomes scorecard, with SDG targets in the targets table
  - updating: owners upload GHO CSV exports on the admin page, or rebuild the built-in copy with `scripts/build_outcomes.py`.
- **Data quality on the charts:** hollow points mark years WHO estimated rather than documented.
- **CSV downloads:** every table and chart, plus the full cleaned panel.
- **English and French:**
  - an EN | FR switch in the masthead; the choice is saved in the browser and in shared links (`?lang=fr`)
  - French number formats (4,4 $, 38,0 %), French country names, and all generated findings translated
  - strings live in `assets/i18n.js`, where every key has both languages (a test checks this)
- **Editorial design:** serif headlines with kickers, a "Data in focus" row of key figures, findings as article-style cards, and a dark footer. Fonts (Source Serif 4, Inter; SIL Open Font License) are bundled in `assets/fonts/`.
- **Display:** light and dark themes, responsive down to 360px, keyboard and screen-reader labels, and a print stylesheet.

## Policy dialogue, not public recommendations

The public page shows **evidence and a question** for each finding ("Questions for policy dialogue"), with a role statement: policy choices rest with the competent Congolese authorities. There is an About section, a "Request an analysis" link and a "Report an error" link (address set by `contactEmail` in `public/assets/config.js`; leave it empty to hide the links).

- **Options to discuss** (the former "suggested actions") are not in this repository. They live in the `public.briefing_text` table (`supabase/migrations/20261203000001_briefing.sql`), readable only by team members through row-level security, and editable by the owner. Signed-in team members see them under each question and can download a briefing note (an HTML page marked "not for publication"; print it to PDF from the browser).
- **National commitments** from the PSN-CSU 2021–2030 and PNDS-PS 2024–2033 head the targets table (`NATIONAL` in `app.js`), each with its own horizon (2030 or 2033). Halving targets are applied to the 2019 value of the series shown on the site; see the "National commitments" note on the page for the caveats.
- A data note explains the difference between the ~10% budget **allocation** reported in the PNDS and the ~4% **executed** share in WHO GHED (execution below 60%).

## Project layout

```
public/                 ← the website (deploy this folder)
  index.html            public dashboard
  admin.html            data admin (sign-in required)
  assets/app.js         dashboard logic: data loading, calculations, charts
  assets/admin.js       admin logic: auth, upload, versions, team
  assets/ingest-core.js GHED Excel → panel rows + validation (browser and Node)
  assets/ingest-worker.js  runs the ingest off the main thread
  assets/config.js      Supabase URL + publishable key
  assets/supabase.min.js, fflate.min.js  bundled libraries
  assets/styles.css
  assets/d3.min.js      d3 v7.9 (bundled, no CDN)
  data/drc_peers_panel.csv   41 countries × 2010–2023
  data/meta.json        release label, build date, source checksum
scripts/build_data.py   rebuilds data/ from a GHED Excel export
supabase/migrations/    database schema, security rules and functions
tests/                  unit tests: calculations and upload processing (node --test)
.github/workflows/deploy-pages.yml   test + deploy to GitHub Pages
netlify.toml, vercel.json            one-click static hosting configs
Dockerfile, nginx.conf               self-hosting (e.g. on a ministry server)
```

## Run locally

```bash
python3 -m http.server 8080 --directory public
# then open http://localhost:8080
```

The page loads its data with `fetch`, so open it through a web server, not by double-clicking `index.html`.

## Deploy

### GitHub Pages (recommended, free)

1. Create a repository and push this folder to its `main` branch.
2. In the repository, go to **Settings → Pages → Source** and choose **GitHub Actions**.
3. Every push to `main` runs the tests and publishes `public/` to `https://<user>.github.io/<repo>/`.

### Netlify or Vercel

Import the repository. The included `netlify.toml` / `vercel.json` set `public/` as the site folder and add security headers. No build command is needed.

### Docker / own server

```bash
docker build -t dhie-financing .
docker run -d -p 8080:80 --name dhie-financing dhie-financing
```

nginx serves the site with gzip, caching and security headers. Put it behind your usual HTTPS reverse proxy.

## Update the data when WHO publishes a new GHED release

**Recommended:** sign in at `/admin.html`, upload the new Excel export, review the checks, preview, publish.

**Alternative (offline copy):** the static fallback in `public/data/` can also be rebuilt with Python:

1. Download the full GHED Excel export from https://apps.who.int/nha/database.
2. Rebuild the data and run the tests:
   ```bash
   pip install pandas openpyxl
   python3 scripts/build_data.py path/to/GHED_data.XLSX
   npm ci && npm test
   ```
3. Commit `public/data/`. The deployment updates automatically.

The script:
- keeps 2010–2023, since the latest year is preliminary;
- treats government health shares repeated exactly for 4 or more years as missing, because WHO carried them forward;
- fills missing external shares with 0;
- flags documented years from WHO's metadata.

Years, comparison windows and the constant-price base year (e.g. 2023 US$) are read from the data, so a release that adds a year or rebases prices needs no code change.

### Update coverage and outcome indicators

Download the indicator from the WHO Global Health Observatory as CSV (national totals for all countries). Then either:
- sign in at `/admin.html` and upload it under **Coverage and outcome indicators** (owners only), which replaces that indicator on the site immediately, or
- rebuild the built-in copy with `python3 scripts/build_outcomes.py file1.csv file2.csv ...`.

To support another GHO indicator, add its code to `INDICATORS` in the script, `GHO` in `assets/ingest-core.js` and `OUT` in `assets/app.js`.

## Methodology notes

- Peer statistics exclude DRC itself. Medians are used throughout.
- "Funding gap" = (peer median − DRC government health spending per person) × DRC 2023 population. It is illustrative, not a costed target.
- The income trend is a least-squares fit across all 41 countries: log–log for per-person indicators, and log GDP only for shares.
- Income groups are the World Bank 2021 classification, as published in GHED.
- The fragile and conflict-affected group is an analyst's selection, not an official list.

## Tests

```bash
npm ci
npm test
```

The tests cover:
- data integrity: the financing shares add to 100%
- the headline figures: DRC $3.7 vs a $8.8 median, rank 19 of 20
- the upload processor and its validation rules.

## Licences

- **Code:** MIT License (see `LICENSE`).
- **Data:** extracts of the WHO Global Health Expenditure Database, the WHO Global Health Observatory (downloaded 1 December 2026) and UN IGME 2025 estimates, used under those organisations' published data policies. Cite WHO and UN IGME as the sources when reusing the figures.
- **Fonts:** Source Serif 4 and Inter, SIL Open Font License (`public/assets/fonts/`).
