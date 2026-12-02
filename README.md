# DRC Health Financing vs Peers

A standalone web app that benchmarks the Democratic Republic of the Congo's health financing against African peer groups, using the WHO Global Health Expenditure Database (GHED). Part of the DRC Health Intelligence Engine (DHIE).

It is a static site: plain HTML, CSS and JavaScript, with d3 bundled locally. It needs no server code, no database, no build step and no external network calls. Any static host can serve it.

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
- **CSV downloads:** every table and chart, plus the full cleaned panel.
- **Display:** light and dark themes, responsive down to 360px, keyboard and screen-reader labels, and a print stylesheet.

## Project layout

```
public/                 ← the website (deploy this folder)
  index.html
  assets/app.js         app logic: calculations + charts
  assets/styles.css
  assets/d3.min.js      d3 v7.9 (bundled, no CDN)
  data/drc_peers_panel.csv   41 countries × 2010–2023
  data/meta.json        release label, build date, source checksum
scripts/build_data.py   rebuilds data/ from a GHED Excel export
tests/calc.test.js      unit tests for the calculations (node --test)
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

When GHED adds a new final year, update `YEARS` in the script, the year range in `app.js`, and the window options in `index.html`.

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

The tests cover data integrity (the financing shares add to 100%) and the headline figures: DRC $3.7 vs a $8.8 median, rank 19 of 20.

## Data licence

The source data is from the WHO Global Health Expenditure Database. Cite WHO as the source when reusing the figures.
