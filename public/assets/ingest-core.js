/* GHED ingest: turns the WHO GHED Excel export into the app's panel rows.
 * Mirrors scripts/build_data.py exactly (same groups, cleaning rules and output columns).
 * Runs in a Web Worker (admin page) and in Node (tests). Needs fflate (global `fflate`). */
(function (root) {
  'use strict';

  const GROUPS = {
    sadc: 'AGO BWA COM COD SWZ LSO MDG MWI MUS MOZ NAM SYC ZAF TZA ZMB ZWE'.split(' '),
    eac: 'BDI COD KEN RWA SOM SSD TZA UGA'.split(' '),
    eccas: 'AGO BDI CMR CAF TCD COG COD GNQ GAB RWA STP'.split(' '),
    fcs: 'COD ETH NGA SDN SSD CAF MLI NER TCD MOZ BFA SOM CMR BDI'.split(' ')
    // lic is derived: WHO AFRO region x World Bank low-income, as published in GHED
  };
  const FIRST_YEAR = 2010;
  // output column -> GHED column (Y = constant-price base year, detected from the headers)
  const FIELDS = {
    pop: 'pop', che_gdp: 'che_gdp', che_pc_const: 'che_usdY_pc', gghed_pc_const: 'gghed_usdY_pc',
    gghed_gge: 'gghed_gge', gghed_che: 'gghed_che', oops_che: 'oops_che', ext_che: 'ext_che',
    gdp_pc_const: 'gdp_usdY_pc', pvtd_che: 'pvtd_che'
  };
  const OUT_COLS = ['code', 'location', 'year', ...Object.keys(FIELDS), 'documented', 'sadc', 'eac', 'eccas', 'lic', 'fcs'];

  // ---------- XML helpers ----------
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  const unesc = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, e) =>
    e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e.toLowerCase()]);
  const colNum = (L) => { let n = 0; for (const ch of L) n = n * 26 + ch.charCodeAt(0) - 64; return n; };

  function sharedStrings(bytes) {
    if (!bytes) return [];
    const xml = new TextDecoder().decode(bytes), out = [];
    const si = /<si>([\s\S]*?)<\/si>/g, t = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g;
    let m;
    while ((m = si.exec(xml))) { let s = '', k; t.lastIndex = 0; while ((k = t.exec(m[1]))) s += k[1]; out.push(unesc(s)); }
    return out;
  }

  function sheetPaths(files) {
    const dec = new TextDecoder();
    const wb = dec.decode(files['xl/workbook.xml']), rels = dec.decode(files['xl/_rels/workbook.xml.rels']);
    const relMap = {};
    for (const m of rels.matchAll(/<Relationship\b([^>]*)\/?>/g)) {
      const id = /\bId="([^"]+)"/.exec(m[1]), tg = /\bTarget="([^"]+)"/.exec(m[1]);
      if (id && tg) relMap[id[1]] = tg[1].replace(/^\/?(xl\/)?/, 'xl/');
    }
    const out = {};
    for (const m of wb.matchAll(/<sheet\b([^>]*)\/?>/g)) {
      const name = /\bname="([^"]+)"/.exec(m[1]), rid = /\br:id="([^"]+)"/.exec(m[1]);
      if (name && rid) out[unesc(name[1])] = relMap[rid[1]];
    }
    return out;
  }

  /* Streams a worksheet's XML in chunks. Row 1 gives the headers; `want(header)` picks columns.
     Calls onRow(object) for every later row with only the wanted columns. */
  function scanSheet(bytes, sst, want, onRow, onProgress) {
    const dec = new TextDecoder();
    const cellRe = /<c r="([A-Z]+)(\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    const vRe = /<v>([\s\S]*?)<\/v>/, isRe = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g;
    let cols = null, carry = '', curRow = -1, cur = null;
    const value = (attrs, inner) => {
      if (inner == null) return null;
      const t = /\bt="([^"]+)"/.exec(attrs), type = t ? t[1] : 'n';
      if (type === 'inlineStr') { let s = '', k; isRe.lastIndex = 0; while ((k = isRe.exec(inner))) s += k[1]; return unesc(s); }
      const v = vRe.exec(inner); if (!v) return null;
      if (type === 's') return sst[+v[1]];
      if (type === 'str' || type === 'e') return unesc(v[1]);
      if (type === 'b') return v[1] === '1';
      return +v[1];
    };
    const flush = () => { if (cur && curRow > 1) onRow(cur); cur = null; };
    const header = {};
    const handle = (text) => {
      cellRe.lastIndex = 0; let m;
      while ((m = cellRe.exec(text))) {
        const r = +m[2];
        if (r !== curRow) { if (curRow === 1) { cols = {}; for (const [L, h] of Object.entries(header)) if (want(h)) cols[L] = h; } flush(); curRow = r; cur = r > 1 ? {} : null; }
        if (r === 1) { const v = value(m[3], m[4]); if (v != null) header[m[1]] = String(v).trim(); continue; }
        const name = cols && cols[m[1]]; if (!name) continue;
        cur[name] = value(m[3], m[4]);
      }
    };
    const CH = 4 << 20;
    for (let i = 0; i < bytes.length; i += CH) {
      carry += dec.decode(bytes.subarray(i, Math.min(i + CH, bytes.length)), { stream: i + CH < bytes.length });
      const cut = carry.lastIndexOf('</row>');
      if (cut >= 0) { handle(carry.slice(0, cut + 6)); carry = carry.slice(cut + 6); }
      if (onProgress) onProgress(Math.min(1, (i + CH) / bytes.length));
    }
    if (carry) handle(carry);
    if (curRow === 1 && !cols) { cols = {}; }
    flush();
    return header;
  }

  const num = (v) => v == null || v === '' || Number.isNaN(+v) ? null : +v;
  const round = (v, d) => v == null ? null : Math.round(v * 10 ** d) / 10 ** d;

  function parseDocumented(metaRows) {
    const out = new Map();
    for (const r of metaRows) {
      if (r['variable code'] !== 'hf' || typeof r['Data type'] !== 'string') continue;
      for (const part of r['Data type'].split(';')) {
        const m = /^\s*(\d{4})(?:\s*-\s*(\d{4}))?\s*:\s*(.+)$/.exec(part);
        if (!m) continue;
        const a = +m[1], b = +(m[2] || m[1]), doc = /^(Documented|Partially)/.test(m[3].trim()) ? 1 : 0;
        for (let y = a; y <= b; y++) out.set(r.code + '|' + y, doc);
      }
    }
    return out;
  }

  function blankFlatRuns(rows, col, minLen = 4) {
    const byCode = new Map();
    for (const r of rows) { if (!byCode.has(r.code)) byCode.set(r.code, []); byCode.get(r.code).push(r); }
    let blanked = 0;
    for (const list of byCode.values()) {
      list.sort((a, b) => a.year - b.year);
      let i = 0;
      while (i < list.length) {
        const v = list[i][col] == null ? null : round(list[i][col], 4);
        let j = i + 1;
        while (j < list.length && v != null && list[j][col] != null && round(list[j][col], 4) === v) j++;
        if (v != null && v !== 0 && j - i >= minLen) { for (let k = i; k < j; k++) list[k][col] = null; blanked += j - i; }
        i = j;
      }
    }
    return blanked;
  }

  /* Main entry: bytes of the .xlsx -> { rows, meta, log } */
  function ingestGHED(xlsxBytes, progress = () => {}) {
    const log = [];
    progress('Unzipping workbook', 0);
    const files = fflate.unzipSync(xlsxBytes, { filter: (f) => /^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/sheet\d+\.xml)$/.test(f.name) });
    if (!files['xl/workbook.xml']) throw new Error('This is not an Excel workbook (.xlsx).');
    const paths = sheetPaths(files);
    for (const s of ['Data', 'Metadata']) if (!paths[s] || !files[paths[s]]) throw new Error(`The workbook has no "${s}" sheet. Is it the full GHED export from apps.who.int/nha/database?`);
    progress('Reading text values', 0.05);
    const sst = sharedStrings(files['xl/sharedStrings.xml']);

    // Version sheet: release label and preliminary year
    let release = null, prelimYear = null;
    if (paths.Version && files[paths.Version]) {
      const texts = [];
      scanSheet(files[paths.Version], sst, () => true, (r) => texts.push(...Object.values(r)));
      const hdr = scanSheet(files[paths.Version], sst, () => false, () => {});
      const all = Object.values(hdr).concat(texts).join(' ');
      const m = /Last updated:\s*([^.]+?\d{4})/i.exec(all); if (m) release = m[1].trim();
      const p = /Data for (\d{4}) (?:are|is) preliminary/i.exec(all); if (p) prelimYear = +p[1];
    }

    // Data sheet: only the columns we need
    progress('Scanning the Data sheet', 0.1);
    let constYear = null;
    const dataRows = [];
    const hdr = scanSheet(files[paths.Data], sst, (h) => {
      const m = /^che_usd(\d{4})_pc$/.exec(h); if (m) constYear = +m[1];
      return ['location', 'code', 'region', 'income', 'year'].includes(h) || /^(pop|che_gdp|gghed_gge|gghed_che|oops_che|ext_che|pvtd_che|(che|gghed|gdp)_usd\d{4}_pc)$/.test(h);
    }, (r) => dataRows.push(r), (f) => progress('Scanning the Data sheet', 0.1 + 0.65 * f));
    if (!constYear) throw new Error('Could not find the constant-price columns (e.g. che_usd2023_pc) in the Data sheet.');
    const src = {}; for (const [k, v] of Object.entries(FIELDS)) src[k] = v.replace('Y', constYear);
    const headers = new Set(Object.values(hdr));
    const missing = ['code', 'location', 'region', 'income', 'year', ...Object.values(src)].filter((c) => !headers.has(c));
    if (missing.length) throw new Error('Missing columns in the Data sheet: ' + missing.join(', '));

    progress('Scanning the Metadata sheet', 0.78);
    const metaRows = [];
    scanSheet(files[paths.Metadata], sst, (h) => ['code', 'variable code', 'Data type'].includes(h), (r) => metaRows.push(r));
    const documented = parseDocumented(metaRows);

    progress('Cleaning and building the panel', 0.92);
    const rows = dataRows.filter((r) => r.code && r.year != null).map((r) => {
      const o = { code: String(r.code), location: String(r.location), region: r.region, income: r.income, year: +r.year };
      for (const [k, c] of Object.entries(src)) o[k] = num(r[c]);
      return o;
    });
    const maxYear = Math.max(...rows.map((r) => r.year));
    const lastYear = prelimYear ? Math.min(prelimYear - 1, maxYear) : maxYear;
    const blanked = blankFlatRuns(rows, 'gghed_gge');
    log.push(`Treated ${blanked} carried-forward values of the health share of government spending as missing.`);

    const lic = [...new Set(rows.filter((r) => r.region === 'AFR' && r.income === 'Low').map((r) => r.code))];
    const groups = Object.assign({}, GROUPS, { lic });
    const keep = new Set(Object.values(groups).flat());
    const out = rows.filter((r) => keep.has(r.code) && r.year >= FIRST_YEAR && r.year <= lastYear).map((r) => {
      const o = { code: r.code, location: r.location, year: r.year };
      for (const k of Object.keys(FIELDS)) o[k] = round(r[k], 3);
      if (o.ext_che == null) o.ext_che = 0;
      o.documented = documented.get(r.code + '|' + r.year) || 0;
      for (const [g, members] of Object.entries(groups)) o[g] = members.includes(r.code) ? 1 : 0;
      return o;
    }).sort((a, b) => a.code < b.code ? -1 : a.code > b.code ? 1 : a.year - b.year);

    progress('Done', 1);
    return {
      rows: out,
      meta: { release: release ? 'WHO GHED, ' + release : 'WHO GHED', constant_year: constYear, first_year: FIRST_YEAR, last_year: lastYear,
        preliminary_year: prelimYear, countries: new Set(out.map((r) => r.code)).size, row_count: out.length },
      log
    };
  }

  /* Panel CSV (as exported by the app or scripts/build_data.py) -> rows. Accepts old *_usdYYYY_pc names. */
  function ingestPanelCSV(text) {
    const lines = text.replace(/^﻿/, '').trim().split(/\r?\n/);
    const head = lines[0].split(',').map((h) => h.trim());
    let constYear = null;
    const rename = (h) => { const m = /^(che|gghed|gdp)_usd(\d{4})_pc$/.exec(h); if (m) { constYear = +m[2]; return m[1] + '_pc_const'; } return h; };
    const cols = head.map(rename);
    const missing = OUT_COLS.filter((c) => !cols.includes(c));
    if (missing.length) throw new Error('The CSV is missing columns: ' + missing.join(', '));
    const rows = lines.slice(1).filter(Boolean).map((line) => {
      const cells = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map((c) => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"'));
      const o = {}; cols.forEach((c, i) => { o[c] = cells[i]; });
      const r = { code: o.code, location: o.location, year: +o.year };
      for (const k of Object.keys(FIELDS)) r[k] = num(o[k]);
      for (const k of ['documented', 'sadc', 'eac', 'eccas', 'lic', 'fcs']) r[k] = +o[k] ? 1 : 0;
      return r;
    });
    const years = rows.map((r) => r.year);
    return { rows, meta: { release: 'Panel CSV upload', constant_year: constYear || 2023, first_year: Math.min(...years), last_year: Math.max(...years),
      preliminary_year: null, countries: new Set(rows.map((r) => r.code)).size, row_count: rows.length }, log: [] };
  }

  /* Checks a candidate panel; `current` is the published dataset's rows (or null). */
  function validate(rows, meta, current) {
    const checks = [];
    const add = (level, title, detail) => checks.push({ level, title, detail });
    const codes = new Set(rows.map((r) => r.code));
    const drc = rows.filter((r) => r.code === 'COD');
    if (!drc.length) add('fail', 'DRC is missing', 'The data has no rows for COD.');
    else add('pass', 'DRC present', `${drc.length} years (${Math.min(...drc.map((r) => r.year))}–${Math.max(...drc.map((r) => r.year))}).`);
    add(codes.size === 41 ? 'pass' : 'warn', 'Countries', `${codes.size} countries (41 expected).`);
    const yrs = [...new Set(rows.map((r) => r.year))].sort();
    const gaps = yrs.filter((y, i) => i && y - yrs[i - 1] !== 1);
    add(gaps.length ? 'warn' : 'pass', 'Years', `${yrs[0]}–${yrs[yrs.length - 1]}${gaps.length ? ', with gaps before ' + gaps.join(', ') : ', continuous'}.`);
    const bad = rows.filter((r) => r.gghed_che != null && r.pvtd_che != null && Math.abs(r.gghed_che + r.pvtd_che + r.ext_che - 100) > 1);
    add(bad.length ? 'warn' : 'pass', 'Financing shares add to 100%', bad.length ? `${bad.length} rows off by more than 1 point, e.g. ${bad.slice(0, 3).map((r) => r.code + ' ' + r.year).join(', ')}.` : 'Government + private + external = 100% in every row.');
    const neg = rows.filter((r) => ['che_pc_const', 'gghed_pc_const', 'che_gdp', 'pop'].some((k) => r[k] != null && r[k] < 0));
    add(neg.length ? 'fail' : 'pass', 'No negative values', neg.length ? `${neg.length} rows with negative spending or population.` : 'None found.');
    const pct = rows.filter((r) => ['gghed_che', 'oops_che', 'ext_che', 'pvtd_che', 'gghed_gge'].some((k) => r[k] != null && (r[k] < 0 || r[k] > 100)));
    add(pct.length ? 'warn' : 'pass', 'Shares within 0–100%', pct.length ? `${pct.length} rows out of range.` : 'All within range.');
    const missDRC = ['gghed_pc_const', 'che_pc_const', 'oops_che'].filter((k) => drc.some((r) => r[k] == null));
    add(missDRC.length ? 'warn' : 'pass', 'DRC headline indicators complete', missDRC.length ? 'Missing years in: ' + missDRC.join(', ') : 'No gaps.');
    const docShare = rows.filter((r) => r.documented).length / Math.max(1, rows.length);
    add('info', 'Documented data', `${Math.round(docShare * 100)}% of country-years are documented or partially documented in WHO's metadata.`);
    const head = (rs, last) => { const v = rs.filter((r) => r.code === 'COD' && r.year > last - 5 && r.year <= last).map((r) => r.gghed_pc_const).filter((x) => x != null).sort((a, b) => a - b);
      if (!v.length) return null; const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
    const newH = head(rows, meta.last_year);
    if (current && current.rows && current.rows.length) {
      const oldH = head(current.rows, current.meta.last_year);
      const ch = (oldH && newH) ? (newH / oldH - 1) * 100 : null;
      add(ch != null && Math.abs(ch) > 25 ? 'warn' : 'info', 'Headline vs the published data',
        `DRC government health spending per person, median of the last 5 years: ${oldH == null ? '—' : '$' + oldH.toFixed(1)} (published, ${current.meta.last_year}) → ${newH == null ? '—' : '$' + newH.toFixed(1)} (this file, ${meta.last_year})` +
        (current.meta.constant_year !== meta.constant_year ? `. Note: prices move from constant ${current.meta.constant_year} to ${meta.constant_year} US$, so the two are not directly comparable.` : (ch != null ? ` (${ch > 0 ? '+' : ''}${ch.toFixed(1)}%).` : '.')));
      const lost = [...new Set(current.rows.map((r) => r.code))].filter((c) => !codes.has(c));
      if (lost.length) add('warn', 'Countries dropped since the published version', lost.join(', '));
    }
    const status = checks.some((c) => c.level === 'fail') ? 'fail' : checks.some((c) => c.level === 'warn') ? 'warn' : 'pass';
    return { status, checks, headline_gghed_pc: newH == null ? null : Math.round(newH * 10) / 10 };
  }

  root.GHED = { ingestGHED, ingestPanelCSV, validate, OUT_COLS, GROUPS };
})(typeof self !== 'undefined' ? self : globalThis);

/* WHO Global Health Observatory CSV exports -> outcome rows. Mirrors scripts/build_outcomes.py. */
(function (root) {
  'use strict';
  const GHO = {
    UHC_INDEX_REPORTED: 'uhc_sci', MDG_0000000026: 'mmr', MDG_0000000007: 'u5mr', CHILDMORT5TO14: 'mort5_14',
    WHOSIS_000004: 'adult_mort', FINPROTECTION_CATA_TOT_10_POP: 'cata10', FINPROTECTION_CATA_TOT_25_POP: 'cata25',
    CRUDE_DEATH_RATE_BOTH_SEXES_TOTAL: 'cdr'
  };
  const TOTALS = new Set(['Total', 'Both sexes', '_T', 'BTSX', 'SEX_BTSX', 'RESIDENCEAREATYPE_TOTL', 'TOTAL']);

  function parseCSV(text) {
    const rows = []; let row = [], cell = '', q = false;
    text = text.replace(/^﻿/, '');
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.length > 1 || r[0] !== '');
  }

  /* codes: Set of ISO3 codes to keep; lastYear: drop later years (projections). */
  function ingestGHO(text, codes, lastYear) {
    const all = parseCSV(text);
    if (all.length < 2) throw new Error('The file has no data rows (only a header). Download it again from the GHO.');
    const h = all[0].map((s) => s.trim()), ix = (n) => h.indexOf(n);
    const portal = ix('SpatialDimValueCode') >= 0;
    const col = portal ? { code: 'SpatialDimValueCode', year: 'Period', value: 'FactValueNumeric', low: 'FactValueNumericLow', high: 'FactValueNumericHigh' }
      : ix('SpatialDim') >= 0 ? { code: 'SpatialDim', year: 'TimeDim', value: 'NumericValue', low: 'Low', high: 'High' } : null;
    if (!col || ix('IndicatorCode') < 0) throw new Error('This is not a WHO GHO export (expected IndicatorCode, SpatialDimValueCode/SpatialDim and Period/TimeDim columns).');
    const dims = (portal ? ['Dim1', 'Dim2', 'Dim3'] : ['SexDim', 'AgeDim', 'Dim1', 'Dim2', 'Dim3']).map(ix).filter((i) => i >= 0);
    const C = Object.fromEntries(Object.entries(col).map(([k, n]) => [k, ix(n)]));
    const found = new Map(); let disagg = 0, other = 0, future = 0;
    // a dimension is a breakdown only if it varies within an indicator (a fixed "5-14 years" age group is not)
    const distinct = new Map();
    for (const r of all.slice(1)) for (const i of dims) { const k = r[ix('IndicatorCode')] + '|' + i; if (!distinct.has(k)) distinct.set(k, new Set()); distinct.get(k).add(r[i]); }
    for (const r of all.slice(1)) {
      const key = GHO[r[ix('IndicatorCode')]];
      if (!key) { other++; continue; }
      if (dims.some((i) => r[i] && !TOTALS.has(r[i]) && distinct.get(r[ix('IndicatorCode')] + '|' + i).size > 1)) { disagg++; continue; }
      const code = r[C.code], year = +r[C.year], value = r[C.value] === '' ? null : +r[C.value];
      if (!codes.has(code) || value == null || !Number.isFinite(value)) continue;
      if (year < 2000) continue;
      if (lastYear && year > lastYear) { future++; continue; }
      if (!found.has(key)) found.set(key, new Map());
      const num = (v) => v === '' || v == null || !Number.isFinite(+v) ? null : +v;
      found.get(key).set(code + '|' + year, { code, year, value, low: C.low >= 0 ? num(r[C.low]) : null, high: C.high >= 0 ? num(r[C.high]) : null });
    }
    const indicators = [...found].map(([key, m]) => {
      const rows = [...m.values()].sort((a, b) => a.code < b.code ? -1 : a.code > b.code ? 1 : a.year - b.year);
      const years = rows.map((r) => r.year), drc = rows.filter((r) => r.code === 'COD');
      return { key, rows, countries: new Set(rows.map((r) => r.code)).size, first: Math.min(...years), last: Math.max(...years),
        drc_latest: drc.length ? drc[drc.length - 1] : null, missing: [...codes].filter((c) => !rows.some((r) => r.code === c)) };
    });
    const notes = [];
    if (disagg) notes.push(`${disagg} rows broken down by sex, age, area or household type were skipped; only national totals are kept.`);
    if (future) notes.push(`${future} rows after ${lastYear} were skipped (projections).`);
    if (other) notes.push(`${other} rows of other indicators were ignored.`);
    if (!indicators.length) throw new Error(disagg ? 'The file only has breakdowns (e.g. by household type) and no national total. Download the national total from the GHO.'
      : 'None of the supported indicators was found for the dashboard countries. Supported: ' + Object.keys(GHO).join(', '));
    return { indicators, notes };
  }
  root.GHED.ingestGHO = ingestGHO;
  root.GHED.GHO = GHO;
})(typeof self !== 'undefined' ? self : globalThis);

/* UN IGME estimates workbook (.xlsx) -> under-5 mortality rows. Mirrors read_igme() in scripts/build_outcomes.py. */
(function (root) {
  'use strict';
  const SRB = 1.03; // boys per girl at birth; 1.03 vs 1.05 changes the derived rate by under 0.2%
  const colNum = (L) => { let n = 0; for (const ch of L) n = n * 26 + ch.charCodeAt(0) - 64; return n; };
  function readRows(bytes, sst) {
    const xml = new TextDecoder().decode(bytes), rows = new Map();
    const cellRe = /<c r="([A-Z]+)(\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, vRe = /<v>([\s\S]*?)<\/v>/, tRe = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g;
    let m;
    while ((m = cellRe.exec(xml))) {
      if (m[4] == null) continue;
      const type = (/\bt="([^"]+)"/.exec(m[3]) || [])[1] || 'n';
      let v = null;
      if (type === 'inlineStr') { let s = '', k; tRe.lastIndex = 0; while ((k = tRe.exec(m[4]))) s += k[1]; v = s; }
      else { const x = vRe.exec(m[4]); if (!x) continue; v = type === 's' ? sst[+x[1]] : (type === 'str' ? x[1] : +x[1]); }
      const r = +m[2]; if (!rows.has(r)) rows.set(r, new Map()); rows.get(r).set(colNum(m[1]), v);
    }
    return rows;
  }
  function ingestIGME(xlsxBytes, codes, lastYear) {
    const files = fflate.unzipSync(xlsxBytes, { filter: (f) => /^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/sheet\d+\.xml)$/.test(f.name) });
    if (!files['xl/workbook.xml']) throw new Error('This is not an Excel workbook (.xlsx).');
    const dec = new TextDecoder(), wb = dec.decode(files['xl/workbook.xml']), rels = dec.decode(files['xl/_rels/workbook.xml.rels']);
    const relMap = {}; for (const x of rels.matchAll(/<Relationship\b[^>]*\bId="([^"]+)"[^>]*\bTarget="([^"]+)"/g)) relMap[x[1]] = x[2].replace(/^\/?(xl\/)?/, 'xl/');
    for (const x of rels.matchAll(/<Relationship\b[^>]*\bTarget="([^"]+)"[^>]*\bId="([^"]+)"/g)) relMap[x[2]] = x[1].replace(/^\/?(xl\/)?/, 'xl/');
    const sheets = [...wb.matchAll(/<sheet\b[^>]*\bname="([^"]+)"[^>]*\br:id="([^"]+)"/g)].map((x) => [x[1], relMap[x[2]]]);
    const hit = sheets.find(([n]) => /u5mr/i.test(n) && /estimate/i.test(n));
    if (!hit) throw new Error('No “U5MR estimates” sheet found. Use the UN IGME estimates file from childmortality.org, not the input database.');
    const sstXml = files['xl/sharedStrings.xml'] ? dec.decode(files['xl/sharedStrings.xml']) : '';
    const sst = [...sstXml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((x) => [...x[1].matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((y) => y[1]).join('').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>'));
    const rows = readRows(files[hit[1]], sst);
    const hr = [...rows.keys()].sort((a, b) => a - b).find((r) => String(rows.get(r).get(1) || '').trim() === 'ISO.Code');
    if (!hr) throw new Error('Could not find the ISO.Code header row in the U5MR sheet.');
    const head = rows.get(hr), yrs = rows.get(hr + 1) || new Map();
    const boundCol = [...head].find(([, v]) => /Uncertainty/.test(String(v)))[0];
    const cols = new Map(); let lab = null;
    const maxCol = Math.max(...[...head.keys(), ...yrs.keys()]);
    for (let j = boundCol + 1; j <= maxCol; j++) { if (head.has(j)) lab = String(head.get(j)).trim(); if (yrs.has(j)) cols.set(+yrs.get(j) + '|' + lab, j); }
    const labels = new Set([...cols.keys()].map((k) => k.split('|')[1]));
    const total = ['Total', 'Both sexes', 'Both Sexes'].find((l) => labels.has(l));
    const acc = new Map();
    for (const [r, row] of rows) {
      if (r <= hr + 1) continue;
      const code = row.get(1), bound = String(row.get(boundCol) || '').trim();
      if (!codes.has(code) || !['Median', 'Lower', 'Upper'].includes(bound)) continue;
      for (const [k, j] of cols) {
        const [y, l] = k.split('|'), year = +y;
        if (year < 2000 || (lastYear && year > lastYear)) continue;
        let v = null;
        if (total) { if (l !== total) continue; v = row.get(j); }
        else { if (l !== 'Male') continue; const mm = row.get(j), ff = row.get(cols.get(y + '|Female')); if (typeof mm === 'number' && typeof ff === 'number') v = (SRB * mm + ff) / (SRB + 1); }
        if (typeof v !== 'number') continue;
        const id = code + '|' + year; if (!acc.has(id)) acc.set(id, { code, year, value: null, low: null, high: null });
        acc.get(id)[{ Median: 'value', Lower: 'low', Upper: 'high' }[bound]] = Math.round(v * 1000) / 1000;
      }
    }
    const out = [...acc.values()].filter((d) => d.value != null).sort((a, b) => a.code < b.code ? -1 : a.code > b.code ? 1 : a.year - b.year);
    if (!out.length) throw new Error('No under-5 mortality values found for the dashboard countries.');
    const years = out.map((d) => d.year), drc = out.filter((d) => d.code === 'COD');
    return { indicators: [{ key: 'u5mr', rows: out, countries: new Set(out.map((d) => d.code)).size, first: Math.min(...years), last: Math.max(...years),
      drc_latest: drc.length ? drc[drc.length - 1] : null, missing: [...codes].filter((c) => !out.some((d) => d.code === c)) }],
      notes: [total ? `Used the “${total}” estimates.` : `Both-sexes rate derived from male and female estimates, weighted by births (${SRB} boys per girl).`] };
  }
  root.GHED.ingestIGME = ingestIGME;
})(typeof self !== 'undefined' ? self : globalThis);
