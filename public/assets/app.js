/* DRC health financing vs peers — standalone web app.
 * Data: data/drc_peers_panel.csv (built by scripts/build_data.py from WHO GHED).
 * State lives in the URL query string, so every view can be shared as a link. */
(function () {
  'use strict';

  // ---------- Configuration ----------
  const CFG = window.DHIE_CONFIG || {};
  // Years and price base come from the loaded dataset; these are only placeholders until it loads.
  const Y = { first: 2010, last: 2023, constant: 2023, prelim: null };
  const windows = () => [`${Y.last - 4}-${Y.last}`, `${Y.last - 8}-${Y.last - 4}`, `${Y.first}-${Y.first + 4}`, `${Y.first}-${Y.last}`];
  const DEF = { group: 'lic', ind: 'gghed_pc_const', years: 'all', win: '2019-2023', country: '', preview: '', oind: 'uhc_sci', sg: 1.3, sge: 17, shs: 4, sy: 2030 };
  const SIM_RANGE = { sg: [-3, 8], sge: [5, 40], shs: [1, 25], sy: [2026, 2040] };
  const ALLOWED = {
    group: ['lic', 'eac', 'sadc', 'eccas', 'fcs'],
    ind: ['gghed_pc_const', 'che_pc_const', 'che_gdp', 'gghed_gdp', 'gge_gdp', 'gghed_gge', 'gghed_che', 'oops_che', 'ext_che'],
    years: ['all', 'doc']
  };
  const LEGACY_IND = { gghed_usd2023_pc: 'gghed_pc_const', che_usd2023_pc: 'che_pc_const' }; // links made before v2
  const T = (k, v) => I18N.t(k, v);
  const GROUPS = {};
  for (const k of ['lic', 'eac', 'sadc', 'eccas', 'fcs']) Object.defineProperty(GROUPS, k, { get: () => T('grp.' + k), enumerable: true });
  const IND = [
    { key: 'gghed_pc_const', label: 'Government health spending per person (constant US$)', usd: true, better: 'up' },
    { key: 'che_pc_const', label: 'Health spending per person (constant US$)', usd: true, better: 'up' },
    { key: 'che_gdp', label: 'Health spending, % of GDP', better: 'up' },
    { key: 'gghed_gdp', label: 'Government health spending, % of GDP', better: 'up' },
    { key: 'gge_gdp', label: 'Government spending (all sectors), % of GDP', better: null },
    { key: 'gghed_gge', label: 'Health share of government spending (%)', better: 'up' },
    { key: 'gghed_che', label: 'Government share of health spending (%)', better: 'up' },
    { key: 'oops_che', label: 'Out-of-pocket share of health spending (%)', better: 'down' },
    { key: 'ext_che', label: 'External share of health spending (%)', better: null }
  ];
  const KEYS = IND.map((i) => i.key);
  // Coverage and outcome indicators (WHO GHO). plain = not a percentage; sparse = survey-based, few years.
  const OUT = [
    { key: 'uhc_sci', label: 'UHC service coverage index (0–100)', short: 'UHC index', plain: true, dp: 0, better: 'up' },
    { key: 'mmr', label: 'Maternal mortality (per 100,000 live births)', short: 'Maternal mortality', plain: true, dp: 0, better: 'down', logy: true },
    { key: 'u5mr', label: 'Under-5 mortality (per 1,000 live births)', short: 'Under-5 mortality', plain: true, dp: 0, better: 'down', logy: true },
    { key: 'mort5_14', label: 'Mortality aged 5–14 (per 1,000 children)', short: 'Mortality aged 5–14', plain: true, dp: 1, better: 'down', logy: true },
    { key: 'adult_mort', label: 'Adult mortality, ages 15–60 (per 1,000)', short: 'Adult mortality', plain: true, dp: 0, better: 'down', logy: true },
    { key: 'cata10', label: 'Catastrophic health spending, >10% of household budget (% of population)', short: 'Catastrophic >10%', better: 'down', sparse: true },
    { key: 'cata25', label: 'Catastrophic health spending, >25% of household budget (% of population)', short: 'Catastrophic >25%', better: 'down', sparse: true },
    { key: 'cdr', label: 'Crude death rate (per 1,000 population)', short: 'Crude death rate', plain: true, dp: 1, better: 'down', weak: true }
  ];
  const OUTKEYS = OUT.map((o) => o.key);
  for (const i of IND.concat(OUT)) {
    Object.defineProperty(i, 'label', { get: () => T('ind.' + i.key, { y: Y.constant }), configurable: true });
    if (OUT.includes(i)) Object.defineProperty(i, 'short', { get: () => T('short.' + i.key), configurable: true });
  }
  let OUTC = new Map(), OSRC = {}; // indicator -> code -> [{year, value, low, high}] (all years); sources
  const HEADLINE = 'gghed_pc_const';
  // Policy benchmarks drawn on charts and used for trajectories. Edit here to change them.
  const TARGETS = {
    gghed_gge: { value: 15, dir: 'up', short: 'Abuja 15%', name: 'Abuja Declaration (2001): 15% of government spending on health' },
    gghed_gdp: { value: 5, dir: 'up', short: '5% of GDP', name: 'Government health spending of at least 5% of GDP (Chatham House 2014; McIntyre et al. 2017)' },
    oops_che: { value: 20, dir: 'down', short: 'OOP ≤ 20%', name: 'Out-of-pocket below 15–20% of health spending (WHO World Health Report 2010)' },
    mmr: { value: 70, dir: 'down', short: 'SDG 3.1: < 70', name: 'SDG 3.1: global maternal mortality below 70 per 100,000 live births by 2030' },
    u5mr: { value: 25, dir: 'down', short: 'SDG 3.2: ≤ 25', name: 'SDG 3.2: under-5 mortality of 25 per 1,000 live births or lower by 2030' }
  };
  const HORIZON = 2030; // SDG horizon used for "on track"
  for (const k of Object.keys(TARGETS)) Object.defineProperty(TARGETS[k], 'short', { get: () => T('tgt.' + k), configurable: true });
  // National commitments: targets the DRC set itself (PSN-CSU 2021–2030, PNDS-PS 2024–2033).
  // `rel` = percentage change from the plan's base year, applied to the series shown on this site.
  // The PNDS also sets maternal mortality < 70 and under-5 mortality 25 by 2030, identical to the SDG rows.
  const NATIONAL = [
    { id: 'csu_uhc', key: 'uhc_sci', plan: 'csu', value: 60, dir: 'up', by: 2030 },
    { id: 'csu_mmr', key: 'mmr', plan: 'csu', rel: -50, base: 2019, dir: 'down', by: 2030 },
    { id: 'csu_u5mr', key: 'u5mr', plan: 'csu', rel: -50, base: 2019, dir: 'down', by: 2030 },
    { id: 'csu_che', key: 'che_pc_const', plan: 'csu', value: 64, dir: 'up', by: 2030 },
    { id: 'pnds_cdr', key: 'cdr', plan: 'pnds', value: 7, dir: 'down', by: 2033 }
  ];

  const setConstLabels = () => {}; // labels come from I18N with the base year

  // ---------- Helpers ----------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const num = (v) => (v == null || v === '') ? null : +v;
  const r1 = (v) => v == null || Number.isNaN(v) ? null : Math.round(v * 10) / 10;
  const med = (rows, k) => { const v = rows.map((r) => num(r[k])).filter((x) => x != null); return v.length ? d3.median(v) : null; };
  const q = (v, p) => v.length ? r1(d3.quantile(v, p)) : null;
  const ind = (k) => IND.find((i) => i.key === k) || OUT.find((i) => i.key === k) || IND[0];
  const fmtv = (v) => I18N.num(v, 1);
  const fmt = (k, v) => { if (v == null) return '—'; const d = ind(k); return d.usd ? I18N.money(v, 1) : d.plain ? I18N.num(v, d.dp ?? 1) : I18N.pct(v, d.sparse ? 2 : 1, d.sparse); };
  const tickf = (k) => ind(k).usd ? (v) => I18N.money(v, 0) : ind(k).plain ? (v) => I18N.num(v, 2, true) : (v) => I18N.pct(v, 2, true);
  const sign = (v) => v < 0 ? '−' : '+';
  const fmtd = (k, v) => { if (v == null) return '—'; const d = ind(k), a = Math.abs(v); return sign(v) + (d.usd ? I18N.money(a, 1) : d.plain ? I18N.num(a, d.dp ?? 1) : I18N.num(a, 1) + ' ' + T('unit.pts')); };
  const winL = () => state.win.replace('-', '–');
  const TPL = (name, key, vars) => $$(`[data-tpl="${name}"]`).forEach((el) => I18N.tpl(el, key || name, vars));
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  // ---------- State (URL) ----------
  function readState() {
    const u = new URLSearchParams(location.search), s = Object.assign({}, DEF);
    for (const k of Object.keys(DEF)) {
      let v = u.get(k);
      if (v == null) continue;
      if (k === 'ind' && LEGACY_IND[v]) v = LEGACY_IND[v];
      if (k === 'country') { if (/^[A-Z]{3}$/.test(v)) s.country = v; }
      else if (k === 'preview') { if (/^[0-9a-f-]{36}$/i.test(v)) s.preview = v; }
      else if (k === 'win') { if (windows().includes(v)) s.win = v; }
      else if (k === 'oind') { if (OUTKEYS.includes(v)) s.oind = v; }
      else if (k === 'sy') { if (['2028', '2030', '2035'].includes(v)) s.sy = +v; }
      else if (k in SIM_RANGE) { const n = +v; if (Number.isFinite(n) && n >= SIM_RANGE[k][0] && n <= SIM_RANGE[k][1]) s[k] = n; }
      else if (ALLOWED[k].includes(v)) s[k] = v;
    }
    return s;
  }
  let state = Object.assign({}, DEF);
  function writeState() {
    const u = new URLSearchParams();
    for (const k of Object.keys(DEF)) if (state[k] !== DEF[k]) u.set(k, state[k]);
    if (window.I18N && I18N.lang() === 'fr') u.set('lang', 'fr');
    const qs = u.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
  }

  // Derived indicators (exact identities from GHED fields):
  // govt health spending % GDP = health spending % GDP x govt share of health spending;
  // govt spending % GDP (all sectors) = govt health spending % GDP / health share of govt spending.
  function derive(rows) {
    for (const r of rows) {
      const cg = num(r.che_gdp), gc = num(r.gghed_che), hs = num(r.gghed_gge);
      r.gghed_gdp = cg != null && gc != null ? Math.round(cg * gc / 100 * 1000) / 1000 : null;
      r.gge_gdp = r.gghed_gdp != null && hs ? Math.round(r.gghed_gdp / hs * 100 * 100) / 100 : null;
    }
    return rows;
  }

  // ---------- Calculations (pure: panel + state -> rows) ----------
  const keep = (p) => (r) => p.years !== 'doc' || +r.documented === 1;
  const span = (p) => p.win.split('-').map(Number);
  const inWin = (p, a, b) => (r) => +r.year >= a && +r.year <= b && keep(p)(r);

  const calc = {
    series(panel, p) {
      const out = [], val = (r) => num(r[p.ind]);
      for (let y = Y.first; y <= Y.last; y++) {
        const yr = panel.filter((r) => +r.year === y && keep(p)(r));
        const drc = yr.find((r) => r.code === 'COD');
        const cmp = p.country ? yr.find((r) => r.code === p.country) : null;
        const v = yr.filter((r) => r.code !== 'COD' && +r[p.group] === 1).map(val).filter((x) => x != null).sort(d3.ascending);
        out.push({ year: y, drc: drc ? r1(val(drc)) : null, drc_documented: drc ? +drc.documented : null, cmp: cmp ? r1(val(cmp)) : null, cmp_documented: cmp ? +cmp.documented : null, p25: q(v, 0.25), median: q(v, 0.5), p75: q(v, 0.75), n: v.length });
      }
      return out;
    },
    snapshot(panel, p) {
      const [a, b] = span(p);
      const byC = d3.group(panel.filter(inWin(p, a, b)), (r) => r.code);
      const drcPop = panel.filter((r) => r.code === 'COD').sort((x, y) => y.year - x.year)[0];
      return KEYS.map((k) => {
        const drc = byC.has('COD') ? med(byC.get('COD'), k) : null;
        const cmp = p.country && byC.has(p.country) ? med(byC.get(p.country), k) : null;
        const peers = [...byC].filter(([c, rows]) => c !== 'COD' && +rows[0][p.group] === 1).map(([, rows]) => med(rows, k)).filter((x) => x != null).sort(d3.ascending);
        const m = peers.length ? d3.quantile(peers, 0.5) : null;
        const rank = drc == null ? null : 1 + peers.filter((x) => x > drc).length;
        const gap = (k.endsWith('_pc_const') && drc != null && m != null && drcPop) ? Math.round((m - drc) * (+drcPop.pop) / 1000) : null;
        return { indicator: k, drc: r1(drc), cmp: r1(cmp), median: r1(m), p25: q(peers, 0.25), p75: q(peers, 0.75),
          rank, of: peers.length + (drc == null ? 0 : 1), pct_of_median: (drc != null && m) ? Math.round(drc / m * 100) : null, gap_musd: gap };
      });
    },
    ranking(panel, p) {
      const [a, b] = span(p);
      const rows = panel.filter((r) => inWin(p, a, b)(r) && (r.code === 'COD' || r.code === p.country || +r[p.group] === 1));
      return [...d3.group(rows, (r) => r.code)].map(([code, rs]) => ({ code, location: rs[0].location,
        role: code === 'COD' ? 'drc' : (code === p.country ? 'cmp' : 'peer'), value: r1(med(rs, p.ind)) }))
        .filter((d) => d.value != null).sort((x, y) => y.value - x.value);
    },
    income(panel, p) {
      const [a, b] = span(p);
      return [...d3.group(panel.filter(inWin(p, a, b)), (r) => r.code)].map(([code, rs]) => ({ code, location: rs[0].location,
        role: code === 'COD' ? 'drc' : (code === p.country ? 'cmp' : (+rs[0][p.group] === 1 ? 'peer' : 'other')),
        gdp_pc: r1(med(rs, 'gdp_pc_const')), value: r1(med(rs, p.ind)) })).filter((d) => d.gdp_pc != null && d.value != null);
    },
    incomeFit(income, p) {
      const logy = p.ind.endsWith('_pc_const');
      const pts = income.filter((d) => d.gdp_pc > 0 && (!logy || d.value > 0)).map((d) => [Math.log(d.gdp_pc), logy ? Math.log(d.value) : d.value]);
      if (pts.length < 5) return null;
      const mx = d3.mean(pts, (d) => d[0]), my = d3.mean(pts, (d) => d[1]);
      const slope = d3.sum(pts, (d) => (d[0] - mx) * (d[1] - my)) / d3.sum(pts, (d) => (d[0] - mx) ** 2), intercept = my - slope * mx;
      const drc = income.find((d) => d.code === 'COD');
      const e = drc ? intercept + slope * Math.log(drc.gdp_pc) : null, expected = e == null ? null : (logy ? Math.exp(e) : e);
      return { indicator: p.ind, n: pts.length, slope, intercept, log_y: logy, expected: r1(expected), actual: drc ? drc.value : null,
        pct_of_expected: (drc && expected) ? Math.round(drc.value / expected * 100) : null };
    },
    mix(panel, p) {
      const [a, b] = span(p);
      const byC = d3.group(panel.filter(inWin(p, a, b)), (r) => r.code);
      const shares = (rows) => { const g = med(rows, 'gghed_che'), pv = med(rows, 'pvtd_che'), o = med(rows, 'oops_che'), e = med(rows, 'ext_che');
        return g == null || pv == null ? null : { government: g, oop: o, other_private: Math.max(0, pv - o), external: e }; };
      const norm = (s) => { const t = s.government + s.oop + s.other_private + s.external;
        return { government: r1(s.government / t * 100), oop: r1(s.oop / t * 100), other_private: r1(s.other_private / t * 100), external: r1(s.external / t * 100) }; };
      const out = [];
      if (byC.has('COD')) { const s = shares(byC.get('COD')); if (s) out.push(Object.assign({ entity: 'DRC', role: 'drc' }, norm(s))); }
      if (p.country && byC.has(p.country)) { const rs = byC.get(p.country), s = shares(rs); if (s) out.push(Object.assign({ entity: rs[0].location, role: 'cmp' }, norm(s))); }
      const peer = [...byC].filter(([c, rs]) => c !== 'COD' && +rs[0][p.group] === 1).map(([, rs]) => shares(rs)).filter(Boolean);
      if (peer.length) { const m = (k) => d3.median(peer, (s) => s[k]);
        out.push(Object.assign({ entity: T('peerMedian'), role: 'peer' }, norm({ government: m('government'), oop: m('oop'), other_private: m('other_private'), external: m('external') }))); }
      return out;
    },
    change(panel, p) {
      const pre = d3.group(panel.filter(inWin(p, 2017, 2019)), (r) => r.code);
      const post = d3.group(panel.filter(inWin(p, Y.last - 2, Y.last)), (r) => r.code);
      const chg = (c, k) => { if (!pre.has(c) || !post.has(c)) return null; const a = med(pre.get(c), k), b = med(post.get(c), k); return a == null || b == null ? null : b - a; };
      const codes = [...new Set(panel.filter((r) => r.code !== 'COD' && +r[p.group] === 1).map((r) => r.code))];
      return KEYS.map((k) => { const pc = codes.map((c) => chg(c, k)).filter((x) => x != null);
        return { indicator: k, drc_pre: pre.has('COD') ? r1(med(pre.get('COD'), k)) : null, drc_post: post.has('COD') ? r1(med(post.get('COD'), k)) : null,
          drc_chg: r1(chg('COD', k)), peer_chg: pc.length ? r1(d3.median(pc)) : null, cmp_chg: p.country ? r1(chg(p.country, k)) : null, peers_with_data: pc.length }; });
    },

    // Value of an outcome for one country over the window: median of the window years for annual series,
    // latest available survey up to the window end for sparse ones.
    outcomeValue(key, code, p) {
      const [a, b] = span(p), list = (OUTC.get(key) || new Map()).get(code) || [];
      if (ind(key).sparse) { const l = list.filter((d) => d.year <= b).pop(); return l ? { value: l.value, year: l.year } : null; }
      const v = list.filter((d) => d.year >= a && d.year <= b).map((d) => d.value);
      return v.length ? { value: d3.median(v), year: b } : null;
    },
    outcomeScatter(panel, p, key) {
      const [a, b] = span(p);
      const rows = [...d3.group(panel.filter(inWin(p, a, b)), (r) => r.code)].map(([code, rs]) => {
        const o = calc.outcomeValue(key, code, p), x = med(rs, 'gghed_pc_const');
        return o && x != null ? { code, location: rs[0].location, role: code === 'COD' ? 'drc' : (code === p.country ? 'cmp' : (+rs[0][p.group] === 1 ? 'peer' : 'other')),
          gghed_pc: r1(x), value: o.value, year: o.year } : null;
      }).filter(Boolean);
      const logy = !!ind(key).logy;
      const pts = rows.filter((d) => d.gghed_pc > 0 && (!logy || d.value > 0)).map((d) => [Math.log(d.gghed_pc), logy ? Math.log(d.value) : d.value]);
      let fit = null;
      if (pts.length >= 8) {
        const mx = d3.mean(pts, (d) => d[0]), my = d3.mean(pts, (d) => d[1]);
        const slope = d3.sum(pts, (d) => (d[0] - mx) * (d[1] - my)) / d3.sum(pts, (d) => (d[0] - mx) ** 2), intercept = my - slope * mx;
        const drc = rows.find((d) => d.code === 'COD');
        const e = drc ? intercept + slope * Math.log(drc.gghed_pc) : null;
        fit = { slope, intercept, logy, n: pts.length, expected: e == null ? null : (logy ? Math.exp(e) : e), actual: drc ? drc.value : null };
      }
      return { rows, fit };
    },
    outcomes(panel, p) {
      const codes = [...new Set(panel.map((r) => r.code))], out = [];
      for (const o of OUT) {
        if (!OUTC.has(o.key)) continue;
        const drc = calc.outcomeValue(o.key, 'COD', p);
        const peers = codes.filter((c) => c !== 'COD' && panel.some((r) => r.code === c && +r[p.group] === 1))
          .map((c) => calc.outcomeValue(o.key, c, p)).filter(Boolean).map((d) => d.value).sort(d3.ascending);
        const cmp = p.country ? calc.outcomeValue(o.key, p.country, p) : null;
        const better = (x) => o.better === 'up' ? x > drc.value : x < drc.value;
        const sc = calc.outcomeScatter(panel, p, o.key).fit, tg = TARGETS[o.key];
        out.push({ indicator: o.key, drc: drc ? drc.value : null, drc_year: drc ? drc.year : null, cmp: cmp ? cmp.value : null,
          median: peers.length ? d3.quantile(peers, 0.5) : null, p25: peers.length ? d3.quantile(peers, 0.25) : null, p75: peers.length ? d3.quantile(peers, 0.75) : null,
          rank_best: drc ? 1 + peers.filter(better).length : null, of: peers.length + (drc ? 1 : 0),
          expected_given_spending: sc && sc.expected != null ? sc.expected : null, target: tg ? tg.value : null });
      }
      return out;
    },
    // Latest DRC value, trend over the last 10 years and when the benchmark is reached at that pace.
    trajectory(panel, p, k, target, dir, by = HORIZON) {
      const pts = panel.filter((r) => r.code === 'COD' && keep(p)(r) && +r.year > Y.last - 10 && num(r[k]) != null).map((r) => [+r.year, num(r[k])]).sort((a, b) => a[0] - b[0]);
      if (pts.length < 3) return null;
      const [ly, lv] = pts[pts.length - 1], usd = ind(k).usd;
      const xs = pts.map((d) => d[0]), ys = pts.map((d) => usd ? Math.log(Math.max(d[1], 1e-6)) : d[1]);
      const mx = d3.mean(xs), my = d3.mean(ys);
      const slope = d3.sum(xs, (x, i) => (x - mx) * (ys[i] - my)) / d3.sum(xs, (x) => (x - mx) ** 2);
      const met = dir === 'up' ? lv >= target : lv <= target;
      const toward = dir === 'up' ? slope > 0 : slope < 0;
      let eta = null;
      if (!met && toward) eta = usd ? ly + Math.log(target / lv) / slope : ly + (target - lv) / slope;
      const flat = usd ? Math.abs(Math.exp(slope) - 1) < 0.005 : Math.abs(slope) < 0.05;
      const status = met ? 'met' : (toward && !flat ? (eta <= by ? 'on_track' : 'off_track') : (flat ? 'stalled' : 'worsening'));
      return { latest: r1(lv), latest_year: ly, trend: usd ? r1((Math.exp(slope) - 1) * 100) : Math.round(slope * 100) / 100,
        trend_unit: usd ? 'pctyr' : ind(k).plain ? 'yr' : 'ptsyr', eta: eta == null ? null : Math.ceil(eta), status, by };
    },
    targets(panel, p, snapshot) {
      const out = [];
      for (const n of NATIONAL) {
        let v = n.value, baseV = null;
        if (n.rel != null) {
          const r = panel.find((x) => x.code === 'COD' && +x.year === n.base && num(x[n.key]) != null);
          if (!r) continue;
          baseV = num(r[n.key]); v = baseV * (1 + n.rel / 100);
        }
        const t = calc.trajectory(panel, p, n.key, v, n.dir, n.by);
        if (t) out.push(Object.assign({ indicator: n.key, benchmark: T('nat.' + n.id, { b: baseV == null ? '' : fmt(n.key, baseV) }), benchmark_value: r1(v), kind: 'national', plan: n.plan, commitment: n.id, rel: n.rel != null }, t));
      }
      for (const [k, tg] of Object.entries(TARGETS)) {
        const t = calc.trajectory(panel, p, k, tg.value, tg.dir);
        if (t) out.push(Object.assign({ indicator: k, benchmark: tg.short, benchmark_value: tg.value, kind: 'target' }, t));
      }
      for (const k of ['gghed_pc_const', 'gghed_gge', 'gghed_che']) {
        const s = snapshot.find((r) => r.indicator === k); if (!s || s.median == null) continue;
        const t = calc.trajectory(panel, p, k, s.median, 'up');
        if (t) out.push(Object.assign({ indicator: k, benchmark: T('peerBench', { grp: GROUPS[p.group] }), benchmark_value: s.median, kind: 'peer' }, t));
      }
      return out;
    },
    simBase(panel) {
      const drc = panel.filter((r) => r.code === 'COD').sort((a, b) => b.year - a.year);
      const base = drc.find((r) => ['gdp_pc_const', 'gge_gdp', 'gghed_gge', 'gghed_pc_const', 'pop'].every((k) => num(r[k]) != null));
      if (!base) return null;
      const B = +base.year, old = drc.find((r) => +r.year === B - 10) || drc[drc.length - 1];
      const n = B - +old.year || 1;
      return { year: B, gdp_pc: num(base.gdp_pc_const), gge: num(base.gge_gdp), hs: num(base.gghed_gge), gghed_pc: num(base.gghed_pc_const), pop: num(base.pop),
        g_hist: r1(((num(base.gdp_pc_const) / num(old.gdp_pc_const)) ** (1 / n) - 1) * 100), pop_g: ((num(base.pop) / num(old.pop)) ** (1 / n) - 1) * 100 };
    },
    // Government health spending per person = GDP per person x government spending/GDP x health share.
    // Calibrated on DRC's actual value in the base year; policy shares move linearly to their target by the target year.
    simulate(panel, p, peerMedian) {
      const b = calc.simBase(panel); if (!b) return null;
      const gb = r1(b.gge), hb = r1(b.hs);
      const end = Math.max(p.sy, 2035), path = [];
      let reach = null, reachBase = null;
      for (let y = b.year; y <= end; y++) {
        const k = y - b.year, f = Math.min(1, k / Math.max(1, p.sy - b.year));
        const gdp = b.gdp_pc * (1 + p.sg / 100) ** k, gdpBase = b.gdp_pc * (1 + b.g_hist / 100) ** k;
        const gge = gb + (p.sge - gb) * f, hs = hb + (p.shs - hb) * f;
        const pc = b.gghed_pc * (gdp / b.gdp_pc) * (gge / gb) * (hs / hb), pcBase = b.gghed_pc * (gdpBase / b.gdp_pc);
        const pop = b.pop * (1 + b.pop_g / 100) ** k;
        if (reach == null && peerMedian != null && pc >= peerMedian) reach = y;
        if (reachBase == null && peerMedian != null && pcBase >= peerMedian) reachBase = y;
        path.push({ year: y, scenario_pc: r1(pc), baseline_pc: r1(pcBase), scenario_gdp_share: Math.round(gge * hs) / 100, baseline_gdp_share: Math.round(gb * hb) / 100,
          health_share: r1(hs), gov_spending_gdp: r1(gge), scenario_total_musd: Math.round(pc * pop / 1000), baseline_total_musd: Math.round(pcBase * pop / 1000) });
      }
      const atT = path.find((d) => d.year === p.sy);
      return { base: b, path, atT, reach, reachBase, peerMedian, extra_musd: atT.scenario_total_musd - atT.baseline_total_musd };
    },
    // Evidence plus questions for policy dialogue. Suggested actions are kept out of the public site:
    // each finding carries an action key and its values, and the text is loaded for signed-in team members only.
    findings(R, p, panel = []) {
      const S = (k) => R.snapshot.find((r) => r.indicator === k) || {};
      const T2 = (k, kind = 'target') => R.targets.find((r) => r.indicator === k && r.kind === kind);
      const b = R.sim && R.sim.base, grp = GROUPS[p.group], out = [], win = p.win.replace('-', '–');
      const pace = (t) => t.eta && t.eta <= 2033 ? T('fd.pace.y', { y: t.eta }) : T('fd.pace.late');
      const P = I18N.pct, N = I18N.num, M = I18N.money;
      const F = (id, level, vars, akey, avars) => out.push({ id, level, title: T(`fd.${id}.t`), evidence: T(`fd.${id}.e`, vars), question: T(`fd.${id}.q`, vars),
        action_key: `fd.${akey || id}.a`, action_vars: avars || vars });
      const drcSeries = (k) => ((OUTC.get(k) || new Map()).get('COD') || []);
      const at = (l, y) => (l.find((d) => d.year === y) || {}).value;
      const hs = T2('gghed_gge'), hsPeer = S('gghed_gge');
      if (hs && b) {
        const perPt = b.gdp_pc * b.gge / 100 * 0.01;
        F('priority', hs.status === 'met' ? 'ok' : 'high', { hs: P(hs.latest), y: hs.latest_year, grp, med: P(hsPeer.median), pace: pace(hs) },
          null, { pp: M(perPt, 2), tot: I18N.musd(Math.round(perPt * b.pop / 1000)), y: b.year });
      }
      const gge = S('gge_gdp');
      if (gge.drc != null && gge.median != null && gge.drc < gge.median) F('fiscal', 'high', { gge: P(gge.drc), win, grp, med: P(gge.median) });
      const gdp = T2('gghed_gdp');
      if (gdp && gdp.status !== 'met') F('gdp', 'medium', { v: P(gdp.latest), y: gdp.latest_year, pace: pace(gdp) });
      const oop = T2('oops_che'), oopPeer = S('oops_che');
      if (oop && oop.status !== 'met') F('oop', oop.latest > 35 && (oopPeer.median == null || oop.latest > oopPeer.median) ? 'high' : 'medium', { v: P(oop.latest), y: oop.latest_year, grp, med: P(oopPeer.median) });
      const ext = S('ext_che');
      if (ext.drc != null && ext.drc >= 30) F('donor', ext.median != null && ext.drc > ext.median ? 'high' : 'medium', { v: P(ext.drc), win, grp, med: P(ext.median) });
      if (R.income_fit_gghed && R.income_fit_gghed.pct_of_expected != null && R.income_fit_gghed.pct_of_expected < 90) {
        const f = R.income_fit_gghed;
        F('income', 'medium', { e: M(f.expected), a: M(f.actual), p: I18N.pct(f.pct_of_expected, 0) });
      }
      const O = (k) => (R.outcomes || []).find((r) => r.indicator === k);
      const uhc = O('uhc_sci');
      let uhcOk = false;
      if (uhc && uhc.drc != null) {
        const l = drcSeries('uhc_sci'), v15 = at(l, 2015), last = l[l.length - 1];
        const eff = uhc.expected_given_spending; uhcOk = eff != null && uhc.drc >= eff - 2;
        const since = v15 == null ? '' : last.value === v15 ? T('fd.uhc.same') : T(last.value > v15 ? 'fd.uhc.up' : 'fd.uhc.down', { d: N(Math.abs(last.value - v15), 0) });
        out.push({ id: 'uhc', level: uhc.median != null && uhc.drc < uhc.median ? 'high' : 'medium', title: T('fd.uhc.t'),
          evidence: T('fd.uhc.e', { v: N(last.value, 0), y: last.year, since, grp, med: N(uhc.median, 0), eff: eff != null ? T(uhcOk ? 'fd.uhc.effOk' : 'fd.uhc.effLow', { e: N(eff, 0) }) : '' }),
          question: T(uhcOk ? 'fd.uhc.qOk' : 'fd.uhc.qLow'), action_key: uhcOk ? 'fd.uhc.aOk' : 'fd.uhc.aLow', action_vars: {} });
      }
      const mmr = O('mmr');
      if (mmr && mmr.drc != null && mmr.drc > 70) {
        const l = drcSeries('mmr'), v15 = at(l, 2015);
        const mL = l[l.length - 1];
        F('mmr', mmr.median != null && mmr.drc > mmr.median ? 'high' : 'medium', { vl: N(mL.value, 0), y: mL.year, v: N(mmr.drc, 0), win, grp, med: N(mmr.median, 0), r: mmr.rank_best, n: mmr.of,
          since: v15 != null ? T('fd.mmr.since', { v: N(v15, 0) }) : '' });
      }
      const u5 = O('u5mr');
      if (u5 && u5.drc != null && u5.drc > 25) {
        const l = drcSeries('u5mr'), v15 = at(l, 2015), last = l[l.length - 1];
        F('u5', 'high', { v: N(last.value, 0), y: last.year, since: v15 != null ? T('fd.u5.since', { v: N(v15, 0) }) : '', k: Math.round(1000 / last.value), grp, med: N(u5.median, 0), r: u5.rank_best, n: u5.of });
        out[out.length - 1].id = 'u5mr';
      }
      const c25 = O('cata25');
      if (c25 && c25.drc_year && c25.drc_year < Y.last - 7) F('finprot', 'medium', { y: c25.drc_year, v: fmt('cata25', c25.drc) });
      // Progress worth recognising: what has improved since 2015.
      const gains = [];
      const gl = panel.filter((r) => r.code === 'COD' && num(r.gghed_pc_const) != null).sort((x, y) => x.year - y.year);
      const g15 = gl.find((r) => +r.year === 2015), gL = gl[gl.length - 1];
      if (g15 && gL && num(gL.gghed_pc_const) > num(g15.gghed_pc_const) * 1.05) gains.push(T('fd.progress.gov', { a: M(num(g15.gghed_pc_const), 2), b: M(num(gL.gghed_pc_const), 2), y: gL.year }));
      const ml = drcSeries('mmr'), m15 = at(ml, 2015), mL = ml[ml.length - 1];
      if (m15 && mL && mL.value < m15 * 0.95) gains.push(T('fd.progress.mmr', { a: N(m15, 0), b: N(mL.value, 0), y: mL.year, p: P((1 - mL.value / m15) * 100, 0) }));
      if (uhcOk) gains.push(T('fd.progress.uhc'));
      if (gains.length) out.push({ id: 'progress', level: 'ok', title: T('fd.progress.t'), evidence: gains.join(' ') + ' ' + T('fd.progress.free'), question: T('fd.progress.q'),
        action_key: 'fd.progress.a', action_vars: {} });
      const order = { high: 0, medium: 1, ok: 2 };
      return out.sort((a, b2) => order[a.level] - order[b2.level]);
    }
  };

  // ---------- Tooltip ----------
  const tip = $('#tip');
  function showTip(ev, head, lines) {
    tip.replaceChildren();
    const h = document.createElement('div'); h.className = 'h'; h.textContent = head; tip.appendChild(h);
    for (const [k, v] of lines) { const d = document.createElement('div'); const a = document.createElement('span'); a.className = 'k'; a.textContent = k + ' '; const b = document.createElement('span'); b.textContent = v; d.append(a, b); tip.appendChild(d); }
    tip.hidden = false;
    const w = tip.offsetWidth, hgt = tip.offsetHeight;
    let x = ev.clientX + 14, y = ev.clientY + 14;
    if (x + w > innerWidth - 8) x = ev.clientX - w - 14;
    if (y + hgt > innerHeight - 8) y = ev.clientY - hgt - 14;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  const hideTip = () => { tip.hidden = true; };

  // ---------- Chart utilities ----------
  function textWidth(svg, txt) { const n = svg.append('text').text(txt); const w = n.node().getComputedTextLength(); n.remove(); return w; }
  function spaced(svg, scale, ticks, label, gap = 10) {
    const kept = []; let last = -Infinity;
    for (const v of ticks) { const w = textWidth(svg, label(v)); if (scale(v) - w / 2 > last + gap) { kept.push(v); last = scale(v) + w / 2; } }
    return kept;
  }
  const logTicks = (s) => { let t = s.ticks(4).filter((v) => /^[13]/.test(String(v))); if (t.length < 2) t = s.ticks(3); return t; };

  // ---------- Renderers ----------
  function drawTrend(el, data, p, cname) {
    el.replaceChildren();
    const key = p.ind, W = el.clientWidth || 600, H = Math.max(240, Math.min(360, W * 0.46));
    const tg = TARGETS[key];
    const vals = data.flatMap((d) => [d.drc, d.p25, d.p75, d.cmp]).concat(tg ? [tg.value] : []).filter((v) => v != null);
    const y = d3.scaleLinear([0, (d3.max(vals) || 1) * 1.08], [0, 0]).nice();
    const tf = tickf(key);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
      .attr('aria-label', T('trend.aria', { ind: ind(key).label, a: Y.first, b: Y.last }));
    const ticks = y.ticks(5), ml = d3.max(ticks, (t) => textWidth(svg, tf(t))) || 0;
    const m = { t: 10, r: 18, b: 26, l: Math.ceil(ml) + 12 };
    y.range([H - m.b, m.t]);
    const x = d3.scaleLinear([Y.first, Y.last], [m.l, W - m.r]);
    const C = { drc: css('--c-drc'), peer: css('--c-peer'), cmp: css('--c-cmp'), grid: css('--grid'), bg: css('--panel'), axis: css('--axis') };
    svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y).attr('y2', y).attr('stroke', C.grid);
    svg.append('g').selectAll('text').data(ticks).join('text').attr('x', m.l - 8).attr('y', y).attr('dy', '0.32em').attr('text-anchor', 'end').text(tf);
    const xt = W < 480 ? [Y.first, Math.round((2 * Y.first + Y.last) / 3), Math.round((Y.first + 2 * Y.last) / 3), Y.last] : d3.range(Y.first, Y.last + 1, 2);
    svg.append('g').selectAll('text').data(xt).join('text').attr('x', x).attr('y', H - 6).attr('text-anchor', 'middle').text((d) => d);
    if (tg) {
      svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(tg.value)).attr('y2', y(tg.value)).attr('stroke', css('--fg')).attr('stroke-dasharray', '6 4').attr('opacity', 0.55);
      svg.append('text').attr('x', W - m.r).attr('y', y(tg.value) - 6).attr('text-anchor', 'end').text(T('target', { t: tg.short })).style('fill', css('--fg'));
    }
    svg.append('path').datum(data.filter((d) => d.p25 != null && d.n >= 2)).attr('fill', C.peer).attr('opacity', 0.18)
      .attr('d', d3.area().x((d) => x(d.year)).y0((d) => y(d.p25)).y1((d) => y(d.p75)));
    const line = (f) => d3.line().defined((d) => d[f] != null).x((d) => x(d.year)).y((d) => y(d[f]));
    svg.append('path').datum(data).attr('d', line('median')).attr('fill', 'none').attr('stroke', C.peer).attr('stroke-width', 2);
    if (cname) {
      svg.append('path').datum(data).attr('d', line('cmp')).attr('fill', 'none').attr('stroke', C.cmp).attr('stroke-width', 2).attr('stroke-dasharray', '5 3');
      svg.append('g').selectAll('circle').data(data.filter((d) => d.cmp != null)).join('circle').attr('cx', (d) => x(d.year)).attr('cy', (d) => y(d.cmp)).attr('r', 3)
        .attr('fill', (d) => d.cmp_documented ? C.cmp : C.bg).attr('stroke', C.cmp).attr('stroke-width', 1.5);
    }
    svg.append('path').datum(data).attr('d', line('drc')).attr('fill', 'none').attr('stroke', C.drc).attr('stroke-width', 2.5);
    svg.append('g').selectAll('circle').data(data.filter((d) => d.median != null)).join('circle').attr('cx', (d) => x(d.year)).attr('cy', (d) => y(d.median)).attr('r', 3)
      .attr('fill', (d) => d.n < 5 ? C.bg : C.peer).attr('stroke', C.peer).attr('stroke-width', 1.5);
    svg.append('g').selectAll('circle').data(data.filter((d) => d.drc != null)).join('circle').attr('cx', (d) => x(d.year)).attr('cy', (d) => y(d.drc)).attr('r', 3.5)
      .attr('fill', (d) => d.drc_documented ? C.drc : C.bg).attr('stroke', C.drc).attr('stroke-width', 1.5);
    const guide = svg.append('line').attr('y1', m.t).attr('y2', H - m.b).attr('stroke', C.axis).attr('stroke-dasharray', '2 3').attr('opacity', 0);
    svg.append('rect').attr('x', m.l).attr('y', m.t).attr('width', W - m.l - m.r).attr('height', H - m.t - m.b).attr('fill', 'transparent')
      .on('pointermove', (ev) => {
        const yr = Math.round(x.invert(d3.pointer(ev)[0])), d = data.find((r) => r.year === yr); if (!d) return;
        guide.attr('x1', x(yr)).attr('x2', x(yr)).attr('opacity', 1);
        const q = (v) => v == null ? '' : ` (${T(v ? 'documented' : 'estimate')})`;
        const lines = [[T('drc'), fmt(key, d.drc) + q(d.drc_documented)]];
        if (cname) lines.push([cname, fmt(key, d.cmp) + q(d.cmp_documented)]);
        lines.push([T('peerMedian'), fmt(key, d.median)], [T('middle50short'), d.p25 == null ? '—' : fmt(key, d.p25) + ' – ' + fmt(key, d.p75)], [T('peersWithData'), String(d.n)]);
        showTip(ev, String(yr), lines);
      })
      .on('pointerleave', () => { hideTip(); guide.attr('opacity', 0); });
  }

  function drawRanking(el, data, p) {
    el.replaceChildren();
    if (!data.length) { el.textContent = T('nodata'); return; }
    const key = p.ind, W = el.clientWidth || 400, rh = 22, H = data.length * rh + 6;
    const nm = (d) => d.code === 'COD' ? T('drc') : (d.location.length > 22 ? d.code : d.location);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', T('rankAria', { ind: ind(key).label }));
    const L = Math.ceil(d3.max(data, (d) => textWidth(svg, nm(d)))) + 10;
    const R = Math.ceil(textWidth(svg, fmt(key, d3.max(data, (d) => d.value)))) + 10;
    const x = d3.scaleLinear([0, d3.max(data, (d) => d.value) || 1], [L, Math.max(L + 40, W - R)]);
    const col = (d) => d.role === 'drc' ? css('--c-drc') : d.role === 'cmp' ? css('--c-cmp') : css('--c-muted');
    const g = svg.selectAll('g').data(data).join('g').attr('transform', (d, i) => `translate(0,${i * rh + 3})`);
    g.append('text').attr('x', L - 8).attr('y', rh / 2 - 2).attr('dy', '0.32em').attr('text-anchor', 'end').text(nm)
      .attr('font-weight', (d) => d.role !== 'peer' ? 600 : null).style('fill', (d) => d.role !== 'peer' ? css('--fg') : null);
    g.append('rect').attr('x', L).attr('y', 3).attr('height', rh - 10).attr('rx', 2).attr('width', (d) => Math.max(1, x(d.value) - L)).attr('fill', col);
    g.append('text').attr('x', (d) => x(d.value) + 6).attr('y', rh / 2 - 2).attr('dy', '0.32em').text((d) => fmt(key, d.value));
  }

  function drawIncome(el, rows, fit, p) {
    el.replaceChildren();
    const key = p.ind, logy = key.endsWith('_pc_const'), data = rows.filter((d) => d.gdp_pc > 0 && (!logy || d.value > 0));
    if (!data.length) { el.textContent = T('nodata'); return; }
    const W = el.clientWidth || 500, H = Math.max(240, Math.min(340, W * 0.62));
    const x = d3.scaleLog(d3.extent(data, (d) => d.gdp_pc), [0, 0]).nice();
    const y = logy ? d3.scaleLog(d3.extent(data, (d) => d.value), [0, 0]).nice() : d3.scaleLinear([0, d3.max(data, (d) => d.value) * 1.08], [0, 0]).nice();
    const tf = logy ? (v) => '$' + d3.format(',')(v) : (v) => v + '%', xf = (v) => '$' + d3.format(',')(v);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', T('inc.aria', { ind: ind(key).label }));
    const yt = logy ? logTicks(y) : y.ticks(5);
    const m = { t: 10, r: 16, b: 30, l: Math.ceil(d3.max(yt, (t) => textWidth(svg, tf(t))) || 0) + 12 };
    x.range([m.l, W - m.r]); y.range([H - m.b, m.t]);
    const xt = spaced(svg, x, logTicks(x), xf);
    svg.append('g').selectAll('line').data(yt).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y).attr('y2', y).attr('stroke', css('--grid'));
    svg.append('g').selectAll('text').data(yt).join('text').attr('x', m.l - 8).attr('y', y).attr('dy', '0.32em').attr('text-anchor', 'end').text(tf);
    svg.append('g').selectAll('text').data(xt).join('text').attr('x', x).attr('y', H - 10)
      .attr('text-anchor', (v) => x(v) < m.l + 24 ? 'start' : (x(v) > W - m.r - 24 ? 'end' : 'middle')).text(xf);
    if (fit) {
      const [x0, x1] = x.domain(), [y0, y1] = y.domain();
      const fy = (g) => { const v = fit.intercept + fit.slope * Math.log(g); return logy ? Math.exp(v) : v; };
      const pts = d3.range(0, 41).map((i) => Math.exp(Math.log(x0) + (Math.log(x1) - Math.log(x0)) * i / 40)).map((g) => [g, fy(g)]).filter(([, v]) => v >= y0 && v <= y1);
      svg.append('path').attr('d', d3.line().x((d) => x(d[0])).y((d) => y(d[1]))(pts)).attr('fill', 'none').attr('stroke', css('--c-peer')).attr('stroke-width', 1.5).attr('stroke-dasharray', '5 4');
    }
    const order = { other: 0, peer: 1, cmp: 2, drc: 3 };
    const fill = (d) => d.role === 'drc' ? css('--c-drc') : d.role === 'cmp' ? css('--c-cmp') : d.role === 'peer' ? css('--c-muted') : css('--c-faint');
    svg.append('g').selectAll('circle').data(data.slice().sort((a, b) => order[a.role] - order[b.role])).join('circle')
      .attr('cx', (d) => x(d.gdp_pc)).attr('cy', (d) => y(d.value)).attr('r', (d) => d.role === 'drc' || d.role === 'cmp' ? 6 : 4.5)
      .attr('fill', fill).attr('stroke', css('--panel')).attr('stroke-width', 1)
      .on('pointermove', (ev, d) => showTip(ev, d.location, [[T('gdppc'), I18N.money(d.gdp_pc, 0)], [T('value'), fmt(key, d.value)]]))
      .on('pointerleave', hideTip);
    svg.append('g').selectAll('text').data(data.filter((d) => d.role === 'drc' || d.role === 'cmp')).join('text')
      .attr('x', (d) => x(d.gdp_pc) + 9).attr('y', (d) => y(d.value)).attr('dy', '0.32em').text((d) => d.role === 'drc' ? T('drc') : d.location).style('fill', css('--fg'))
      .each(function (d) { if (x(d.gdp_pc) + 9 + this.getComputedTextLength() > W - 2) d3.select(this).attr('x', x(d.gdp_pc) - 9).attr('text-anchor', 'end'); });
  }

  function drawMix(el, data) {
    el.replaceChildren();
    if (!data.length) { el.textContent = T('nodata'); return; }
    const parts = [['government', T('mix.gov'), '--c-gov'], ['oop', T('mix.oop'), '--c-oop'], ['other_private', T('mix.opv'), '--c-opv'], ['external', T('mix.ext'), '--c-ext']];
    const W = el.clientWidth || 400, rh = 36, H = data.length * rh + 4;
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', T('mix.aria'));
    const ent = (d) => d.role === 'drc' ? T('drc') : d.role === 'peer' ? T('peerMedian') : d.entity;
    const L = Math.ceil(d3.max(data, (d) => textWidth(svg, ent(d)))) + 10, x = d3.scaleLinear([0, 100], [L, W - 4]);
    data.forEach((d, i) => {
      const g = svg.append('g').attr('transform', `translate(0,${i * rh + 2})`);
      g.append('text').attr('x', L - 8).attr('y', rh / 2 - 2).attr('dy', '0.32em').attr('text-anchor', 'end').text(ent(d)).style('fill', d.role === 'peer' ? null : css('--fg'));
      let acc = 0;
      for (const [k, lab, c] of parts) {
        const v = d[k] || 0, x0 = x(acc), w = x(acc + v) - x0; acc += v;
        g.append('rect').attr('x', x0).attr('y', 3).attr('width', Math.max(0, w - 1)).attr('height', rh - 10).attr('fill', css(c))
          .on('pointermove', (ev) => showTip(ev, ent(d), [[lab, I18N.pct(v, 1)]])).on('pointerleave', hideTip);
        if (w > 34) g.append('text').attr('x', x0 + w / 2).attr('y', rh / 2 - 2).attr('dy', '0.32em').attr('text-anchor', 'middle').text(I18N.pct(v, 0))
          .style('fill', '#fff').style('pointer-events', 'none');
      }
    });
  }

  function cell(tr, txt, cls) { const td = tr.insertCell(); td.textContent = txt; if (cls) td.className = cls; return td; }
  function drawScore(tb, rows) {
    tb.replaceChildren();
    for (const r of rows) {
      const meta = ind(r.indicator), tr = tb.insertRow();
      cell(tr, meta.label);
      let cls = '';
      if (meta.better && r.drc != null && r.median != null && r.drc !== r.median) cls = (meta.better === 'up' ? r.drc > r.median : r.drc < r.median) ? 'good' : 'bad';
      cell(tr, fmt(r.indicator, r.drc), cls);
      cell(tr, fmt(r.indicator, r.cmp)); cell(tr, fmt(r.indicator, r.median)); cell(tr, fmt(r.indicator, r.p25)); cell(tr, fmt(r.indicator, r.p75));
      cell(tr, r.rank == null ? '—' : String(r.rank)); cell(tr, String(r.of));
      const td = cell(tr, '', 'dots'), w = 150, h = 26;
      const x = d3.scaleLinear([0, Math.max(r.p75 ?? 0, r.drc ?? 0, r.cmp ?? 0) * 1.1 || 1], [6, w - 6]);
      const svg = d3.select(td).append('svg').attr('width', w).attr('height', h).attr('role', 'img')
        .attr('aria-label', T('scoreAria', { d: fmt(r.indicator, r.drc), a: fmt(r.indicator, r.p25), b: fmt(r.indicator, r.p75) }));
      svg.append('line').attr('x1', 6).attr('x2', w - 6).attr('y1', h / 2).attr('y2', h / 2).attr('stroke', css('--grid'));
      if (r.p25 != null) svg.append('rect').attr('x', x(r.p25)).attr('width', Math.max(2, x(r.p75) - x(r.p25))).attr('y', h / 2 - 5).attr('height', 10).attr('rx', 2).attr('fill', css('--c-peer')).attr('opacity', 0.25);
      if (r.median != null) svg.append('line').attr('x1', x(r.median)).attr('x2', x(r.median)).attr('y1', h / 2 - 7).attr('y2', h / 2 + 7).attr('stroke', css('--c-peer')).attr('stroke-width', 2);
      if (r.cmp != null) svg.append('circle').attr('cx', x(r.cmp)).attr('cy', h / 2).attr('r', 4).attr('fill', css('--c-cmp'));
      if (r.drc != null) svg.append('circle').attr('cx', x(r.drc)).attr('cy', h / 2).attr('r', 5).attr('fill', css('--c-drc'));
    }
  }
  function drawChange(tb, rows) {
    tb.replaceChildren();
    for (const r of rows) {
      const meta = ind(r.indicator), tr = tb.insertRow();
      cell(tr, meta.label); cell(tr, fmt(r.indicator, r.drc_pre)); cell(tr, fmt(r.indicator, r.drc_post));
      let cls = '';
      if (meta.better && r.drc_chg) cls = (meta.better === 'up' ? r.drc_chg > 0 : r.drc_chg < 0) ? 'good' : 'bad';
      cell(tr, fmtd(r.indicator, r.drc_chg), cls); cell(tr, fmtd(r.indicator, r.peer_chg)); cell(tr, fmtd(r.indicator, r.cmp_chg));
    }
  }



  function drawOutScatter(el, sc, key) {
    el.replaceChildren();
    const data = sc.rows.filter((d) => d.gghed_pc > 0 && (!ind(key).logy || d.value > 0));
    if (data.length < 3) { el.textContent = T('nodata'); return; }
    const W = el.clientWidth || 500, H = Math.max(240, Math.min(340, W * 0.62)), logy = !!ind(key).logy;
    const x = d3.scaleLog(d3.extent(data, (d) => d.gghed_pc), [0, 0]).nice();
    const y = logy ? d3.scaleLog(d3.extent(data, (d) => d.value), [0, 0]).nice() : d3.scaleLinear([0, d3.max(data, (d) => d.value) * 1.08], [0, 0]).nice();
    const tf = tickf(key), xf = (v) => '$' + d3.format(',')(v);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', T('out.aria', { o: ind(key).label }));
    const yt = logy ? logTicks(y) : y.ticks(5);
    const m = { t: 10, r: 16, b: 30, l: Math.ceil(d3.max(yt, (v) => textWidth(svg, tf(v))) || 0) + 12 };
    x.range([m.l, W - m.r]); y.range([H - m.b, m.t]);
    const xt = spaced(svg, x, logTicks(x), xf);
    svg.append('g').selectAll('line').data(yt).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y).attr('y2', y).attr('stroke', css('--grid'));
    svg.append('g').selectAll('text').data(yt).join('text').attr('x', m.l - 8).attr('y', y).attr('dy', '0.32em').attr('text-anchor', 'end').text(tf);
    svg.append('g').selectAll('text').data(xt).join('text').attr('x', x).attr('y', H - 10).attr('text-anchor', (v) => x(v) < m.l + 24 ? 'start' : (x(v) > W - m.r - 24 ? 'end' : 'middle')).text(xf);
    const tg = TARGETS[key];
    if (tg && tg.value >= y.domain()[0] && tg.value <= y.domain()[1]) {
      svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(tg.value)).attr('y2', y(tg.value)).attr('stroke', css('--fg')).attr('stroke-dasharray', '6 4').attr('opacity', 0.55);
      svg.append('text').attr('x', W - m.r).attr('y', y(tg.value) - 6).attr('text-anchor', 'end').text(T('target', { t: tg.short })).style('fill', css('--fg'));
    }
    if (sc.fit) {
      const [x0, x1] = x.domain(), [y0, y1] = y.domain(), f = sc.fit;
      const pts = d3.range(0, 41).map((i) => Math.exp(Math.log(x0) + (Math.log(x1) - Math.log(x0)) * i / 40))
        .map((g) => { const v = f.intercept + f.slope * Math.log(g); return [g, logy ? Math.exp(v) : v]; }).filter(([, v]) => v >= y0 && v <= y1);
      svg.append('path').attr('d', d3.line().x((d) => x(d[0])).y((d) => y(d[1]))(pts)).attr('fill', 'none').attr('stroke', css('--c-peer')).attr('stroke-width', 1.5).attr('stroke-dasharray', '5 4');
    }
    const order = { other: 0, peer: 1, cmp: 2, drc: 3 };
    const fill = (d) => d.role === 'drc' ? css('--c-drc') : d.role === 'cmp' ? css('--c-cmp') : d.role === 'peer' ? css('--c-muted') : css('--c-faint');
    svg.append('g').selectAll('circle').data(data.slice().sort((a, b) => order[a.role] - order[b.role])).join('circle')
      .attr('cx', (d) => x(d.gghed_pc)).attr('cy', (d) => y(d.value)).attr('r', (d) => d.role === 'drc' || d.role === 'cmp' ? 6 : 4.5)
      .attr('fill', fill).attr('stroke', css('--panel')).attr('stroke-width', 1)
      .on('pointermove', (ev, d) => showTip(ev, d.location, [[T('govHealthPc'), I18N.money(d.gghed_pc, 1) + ' ' + T('perPerson')], [ind(key).short, fmt(key, d.value) + (ind(key).sparse ? ` (${d.year})` : '')]]))
      .on('pointerleave', hideTip);
    svg.append('g').selectAll('text').data(data.filter((d) => d.role === 'drc' || d.role === 'cmp')).join('text')
      .attr('x', (d) => x(d.gghed_pc) + 9).attr('y', (d) => y(d.value)).attr('dy', '0.32em').text((d) => d.role === 'drc' ? T('drc') : d.location).style('fill', css('--fg'))
      .each(function (d) { if (x(d.gghed_pc) + 9 + this.getComputedTextLength() > W - 2) d3.select(this).attr('x', x(d.gghed_pc) - 9).attr('text-anchor', 'end'); });
  }

  function drawOutScore(tb, rows) {
    tb.replaceChildren();
    for (const r of rows) {
      const d = ind(r.indicator), tr = tb.insertRow();
      const name = cell(tr, d.label); if (d.weak) { name.append(' ⚠'); name.title = T('weakTitle'); }
      let cls = '';
      if (!d.sparse && r.drc != null && r.median != null && r.drc !== r.median) cls = (d.better === 'up' ? r.drc > r.median : r.drc < r.median) ? 'good' : 'bad';
      cell(tr, fmt(r.indicator, r.drc) + (d.sparse && r.drc_year ? ` (${r.drc_year})` : ''), cls);
      cell(tr, fmt(r.indicator, r.cmp)); cell(tr, fmt(r.indicator, r.median));
      cell(tr, r.p25 == null ? '—' : fmt(r.indicator, r.p25) + ' – ' + fmt(r.indicator, r.p75));
      cell(tr, r.rank_best == null ? '—' : T('of', { r: r.rank_best, n: r.of }));
      cell(tr, r.expected_given_spending == null ? '—' : fmt(r.indicator, r.expected_given_spending));
      cell(tr, r.target == null ? '—' : TARGETS[r.indicator].short);
    }
  }

  const STATUS = { met: 'good', on_track: 'good', off_track: 'warn', stalled: 'warn', worsening: 'bad' };
  function drawTargets(tb, rows) {
    tb.replaceChildren();
    let group = null;
    for (const r of rows) {
      if (r.kind !== group) {
        group = r.kind;
        const gr = tb.insertRow(); gr.className = 'grp';
        const th = document.createElement('th'); th.scope = 'rowgroup'; th.colSpan = 7; th.textContent = T('tgrp.' + r.kind); gr.appendChild(th);
      }
      const tr = tb.insertRow(), u = ind(r.indicator).usd;
      cell(tr, ind(r.indicator).label);
      cell(tr, r.kind === 'national' && !r.rel ? r.benchmark : r.benchmark + ' (' + fmt(r.indicator, r.benchmark_value) + ')');
      cell(tr, T('inYear', { v: fmt(r.indicator, r.latest), y: r.latest_year }));
      const gap = r.benchmark_value - r.latest;
      cell(tr, r.status === 'met' ? '—' : (u ? I18N.money(Math.abs(gap), 1) : ind(r.indicator).plain ? I18N.num(Math.abs(gap), 0) : I18N.num(Math.abs(gap), 1) + ' ' + T('unit.pts')));
      cell(tr, (r.trend > 0 ? '+' : r.trend < 0 ? '−' : '') + I18N.num(Math.abs(r.trend), 2, true) + ' ' + T('unit.' + r.trend_unit));
      cell(tr, r.status === 'met' ? T('alreadyMet') : r.eta ? (r.eta > 2100 ? T('after2100') : String(r.eta)) : T('notOnTrend'));
      const td = cell(tr, ''); const b = document.createElement('span'); b.className = 'pill ' + STATUS[r.status]; b.textContent = T('st.' + r.status, { h: r.by || HORIZON }); td.appendChild(b);
    }
  }

  // Team-only text (suggested actions), loaded from the database for signed-in team members.
  let TEAM = null, BRIEF = {};
  const actionText = (f) => {
    const s = BRIEF[f.action_key + '|' + I18N.lang()] ?? BRIEF[f.action_key + '|en'];
    return s == null ? null : s.replace(/\{(\w+)\}/g, (m, k) => (f.action_vars && f.action_vars[k] != null ? f.action_vars[k] : m));
  };
  function drawFindings(ol, items) {
    ol.replaceChildren();
    if (!items.length) { const li = document.createElement('li'); li.textContent = T('nofindings'); ol.appendChild(li); return; }
    for (const f of items) {
      const li = document.createElement('li'); li.className = 'finding ' + f.level;
      const k = document.createElement('p'); k.className = 'kicker'; k.textContent = T('lvl.' + f.level);
      const h = document.createElement('h3'); h.textContent = f.title;
      const e = document.createElement('p'); e.textContent = f.evidence;
      const q = document.createElement('p'); q.className = 'question'; const qb = document.createElement('b'); qb.textContent = T('question'); q.append(qb, f.question);
      li.append(k, h, e, q);
      const act = TEAM ? actionText(f) : null;
      if (act) { const a = document.createElement('p'); a.className = 'action'; const s = document.createElement('b'); s.textContent = T('suggested'); a.append(s, act); li.appendChild(a); }
      ol.appendChild(li);
    }
    $$('[data-team]').forEach((el) => { el.hidden = !TEAM; });
  }
  async function loadTeam() {
    const token = sessionToken(); if (!token || !CFG.supabaseUrl) return;
    try {
      const role = await rpc('my_role', {}, token); if (!role) return;
      BRIEF = (await rpc('get_briefing', {}, token)) || {}; TEAM = role;
      drawFindings($('#findings'), RESULTS.findings || []);
    } catch (e) { console.warn('Team view unavailable', e); }
  }

  // Briefing note for team members: a self-contained HTML page (print to PDF from the browser).
  function briefingNote() {
    const doc = document.implementation.createHTMLDocument(T('brief.title'));
    const H = (tag, text, parent = doc.body) => { const el = doc.createElement(tag); if (text != null) el.textContent = text; parent.appendChild(el); return el; };
    doc.documentElement.lang = I18N.lang();
    const st = doc.createElement('style');
    st.textContent = 'body{font:15px/1.55 Georgia,serif;max-width:760px;margin:40px auto;padding:0 20px;color:#1a1a1a}h1{font-size:26px;margin:0 0 4px}h2{font-size:19px;margin:28px 0 6px}.meta,.foot{color:#555;font-size:13px}.restricted{border:1px solid #b45309;color:#b45309;padding:6px 10px;font:600 12px/1.3 sans-serif;letter-spacing:.06em;text-transform:uppercase;display:inline-block}table{border-collapse:collapse;width:100%;font-size:13px}th,td{border-bottom:1px solid #ddd;padding:5px 6px;text-align:left}b{font-weight:600}';
    doc.head.appendChild(st);
    H('p', T('brief.restricted')).className = 'restricted';
    H('h1', T('brief.title'));
    H('p', T('brief.meta', { d: I18N.date(new Date().toISOString()), grp: GROUPS[state.group], win: winL(), release: releaseL() })).className = 'meta';
    H('p', T('role.text'));
    for (const f of RESULTS.findings || []) {
      H('h2', f.title);
      H('p', f.evidence);
      const q = H('p'); H('b', T('question'), q); q.append(f.question);
      const act = actionText(f); if (act) { const a = H('p'); H('b', T('suggested'), a); a.append(act); }
    }
    H('h2', T('sec.targets.t'));
    const tbl = H('table'), hr = tbl.insertRow();
    for (const k of ['th.indicator', 'th.benchmark', 'th.latest', 'th.status']) { const th = doc.createElement('th'); th.textContent = T(k); hr.appendChild(th); }
    for (const r of RESULTS.targets || []) {
      const tr = tbl.insertRow();
      for (const v of [ind(r.indicator).label, r.benchmark + ' (' + fmt(r.indicator, r.benchmark_value) + ')', T('inYear', { v: fmt(r.indicator, r.latest), y: r.latest_year }), T('st.' + r.status, { h: r.by || HORIZON })]) tr.insertCell().textContent = v;
    }
    H('p', T('note.15.h') + ' ' + T('note.15.t'));
    H('p', T('brief.foot', { url: location.origin + location.pathname })).className = 'foot';
    const blob = new Blob(['<!DOCTYPE html>\n' + doc.documentElement.outerHTML], { type: 'text/html;charset=utf-8' });
    save(blob, `drc_briefing_note_${I18N.lang()}_${new Date().toISOString().slice(0, 10)}.html`);
  }

  function drawSim(el, sim) {
    el.replaceChildren();
    if (!sim) { el.textContent = T('nodata'); return; }
    const data = sim.path, W = el.clientWidth || 600, H = Math.max(220, Math.min(320, W * 0.45));
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
      .attr('aria-label', T('sim.aria'));
    const top = d3.max(data, (d) => Math.max(d.scenario_pc, d.baseline_pc)), ymax = Math.max(top, sim.peerMedian || 0) * 1.1;
    const y = d3.scaleLinear([0, ymax], [H - 26, 10]).nice(), tf = (v) => I18N.money(v, 0), ticks = y.ticks(5);
    const ml = Math.ceil(d3.max(ticks, (v) => textWidth(svg, tf(v)))) + 12;
    const x = d3.scaleLinear(d3.extent(data, (d) => d.year), [ml, W - 16]);
    svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', ml).attr('x2', W - 16).attr('y1', y).attr('y2', y).attr('stroke', css('--grid'));
    svg.append('g').selectAll('text').data(ticks).join('text').attr('x', ml - 8).attr('y', y).attr('dy', '0.32em').attr('text-anchor', 'end').text(tf);
    const xt = spaced(svg, x, d3.range(data[0].year, data[data.length - 1].year + 1), String, 14);
    svg.append('g').selectAll('text').data(xt).join('text').attr('x', x).attr('y', H - 6).attr('text-anchor', 'middle').text(String);
    if (sim.peerMedian != null) {
      svg.append('line').attr('x1', ml).attr('x2', W - 16).attr('y1', y(sim.peerMedian)).attr('y2', y(sim.peerMedian)).attr('stroke', css('--c-peer')).attr('stroke-dasharray', '6 4');
      svg.append('text').attr('x', W - 16).attr('y', y(sim.peerMedian) - 6).attr('text-anchor', 'end').text(T('sim.peerToday', { v: I18N.money(sim.peerMedian, 1) })).style('fill', css('--c-peer'));
    }
    svg.append('line').attr('x1', x(state.sy)).attr('x2', x(state.sy)).attr('y1', 10).attr('y2', H - 26).attr('stroke', css('--axis')).attr('stroke-dasharray', '2 3');
    const ln = (f) => d3.line().x((d) => x(d.year)).y((d) => y(d[f]));
    svg.append('path').datum(data).attr('d', ln('baseline_pc')).attr('fill', 'none').attr('stroke', css('--c-muted')).attr('stroke-width', 2).attr('stroke-dasharray', '4 3');
    svg.append('path').datum(data).attr('d', ln('scenario_pc')).attr('fill', 'none').attr('stroke', css('--c-drc')).attr('stroke-width', 2.5);
    const guide = svg.append('line').attr('y1', 10).attr('y2', H - 26).attr('stroke', css('--axis')).attr('opacity', 0);
    svg.append('rect').attr('x', ml).attr('y', 10).attr('width', W - 16 - ml).attr('height', H - 36).attr('fill', 'transparent')
      .on('pointermove', (ev) => {
        const yr = Math.round(x.invert(d3.pointer(ev)[0])), d = data.find((r) => r.year === yr); if (!d) return;
        guide.attr('x1', x(yr)).attr('x2', x(yr)).attr('opacity', 1);
        showTip(ev, String(yr), [[T('sim.tip.scen'), I18N.money(d.scenario_pc, 1) + ' ' + T('perPerson')], [T('sim.tip.base'), I18N.money(d.baseline_pc, 1)],
          [T('sim.tip.gdp'), I18N.pct(d.scenario_gdp_share, 2)], [T('sim.tip.total'), I18N.musd(d.scenario_total_musd)]]);
      })
      .on('pointerleave', () => { hideTip(); guide.attr('opacity', 0); });
  }

  // ---------- App ----------
  let PANEL = [], META = {}, RESULTS = {};
  const bind = (name, txt) => $$(`[data-bind="${name}"]`).forEach((el) => { el.textContent = txt; });
  const cname = () => { if (!state.country) return ''; const r = PANEL.find((x) => x.code === state.country); return r ? r.location : ''; };

  function compute() {
    const p = state;
    const income = calc.income(PANEL, p);
    RESULTS = { series: calc.series(PANEL, p), snapshot: calc.snapshot(PANEL, p), ranking: calc.ranking(PANEL, p),
      income, income_fit: calc.incomeFit(income, p), mix: calc.mix(PANEL, p), change: calc.change(PANEL, p) };
    const pg = Object.assign({}, p, { ind: HEADLINE });
    RESULTS.income_fit_gghed = calc.incomeFit(calc.income(PANEL, pg), pg);
    RESULTS.targets = calc.targets(PANEL, p, RESULTS.snapshot);
    const peerMed = (RESULTS.snapshot.find((r) => r.indicator === HEADLINE) || {}).median;
    RESULTS.sim = calc.simulate(PANEL, p, peerMed);
    RESULTS.outcomes = calc.outcomes(PANEL, p);
    RESULTS.outcome_scatter = calc.outcomeScatter(PANEL, p, p.oind);
    RESULTS.outcome_series = calc.series(PANEL, Object.assign({}, p, { ind: p.oind }));
    RESULTS.findings = calc.findings(RESULTS, p, PANEL);
  }

  let DATA_SOURCE = 'static';
  function renderText() {
    const s = RESULTS.snapshot.find((r) => r.indicator === HEADLINE), f = RESULTS.income_fit, cn = cname();
    const B = (v) => ({ b: v }), grp = GROUPS[state.group], win = winL(), y = Y.constant;
    // hero, byline, footer
    TPL('hero', 'hero.lede', { win, drc: B(fmt(HEADLINE, s.drc)), y, pct: B(s.pct_of_median == null ? '—' : I18N.pct(s.pct_of_median, 0)), grp, med: B(fmt(HEADLINE, s.median)),
      rank: B(s.rank == null ? '—' : String(s.rank)), of: B(String(s.of)) });
    const when = META.published_at ? I18N.date(META.published_at) : (META.built ? I18N.date(META.built) : '—');
    const src = DATA_SOURCE === 'live' ? T('src.live', { d: when }) : DATA_SOURCE === 'preview' ? T('src.preview') : T('src.static', { d: when });
    TPL('byline', 'hero.byline', { release: releaseL(), source: src });
    // data in focus: DRC's latest observed values
    const latest = (k) => PANEL.filter((r) => r.code === 'COD' && num(r[k]) != null).sort((a, b) => b.year - a.year)[0];
    const lg = latest('gghed_pc_const'), ls = latest('gghed_gge'), lo = latest('oops_che');
    const u5l = ((OUTC.get('u5mr') || new Map()).get('COD') || []).slice(-1)[0];
    const stat = (k, v) => $$(`[data-stat="${k}"]`).forEach((e) => { e.textContent = v; });
    stat('gghed', lg ? I18N.money(num(lg.gghed_pc_const), 2) : '—'); TPL('focus.gghed', 'focus.gghed', { year: lg ? lg.year : '—', y });
    stat('share', ls ? I18N.pct(num(ls.gghed_gge), 1) : '—'); TPL('focus.share', 'focus.share', { year: ls ? ls.year : '—' });
    stat('u5mr', u5l ? I18N.num(u5l.value, 0) : '—'); TPL('focus.u5mr', 'focus.u5mr', { year: u5l ? u5l.year : '—' });
    $$('[data-stat="u5mr"]').forEach((e) => { e.parentElement.hidden = !u5l; });
    stat('oop', lo ? I18N.pct(num(lo.oops_che), 0) : '—'); TPL('focus.oop', 'focus.oop', { year: lo ? lo.year : '—' });
    // section text
    TPL('sec.targets.d', 'sec.targets.d', { h: HORIZON });
    TPL('sec.trend.t', 'sec.trend.t', { span: `${Y.first}–${Y.last}` });
    TPL('trend.title', 'trend.title', { ind: ind(state.ind).label, grp });
    TPL('gap.d', 'gap.d', { win });
    TPL('gap.short', 'gap.short', { grp, v: B(s.gap_musd == null ? '—' : I18N.musd(s.gap_musd)) });
    TPL('gap.none', 'gap.none', { grp });
    const none = s.gap_musd != null && s.gap_musd <= 0;
    $$('.gap-short').forEach((e) => { e.hidden = none; }); $$('.gap-none').forEach((e) => { e.hidden = !none; });
    TPL('cmp-name', 'x', {}); $$('[data-tpl="cmp-name"]').forEach((e) => { e.textContent = cn || '—'; }); $$('.lg-cmp').forEach((e) => { e.hidden = !cn; });
    TPL('rank.t', 'rank.t', { win });
    TPL('rank.d', 'rank.d', { ind: ind(state.ind).label, grp, plus: cn ? T('rank.plus', { c: cn }) : '' });
    TPL('inc.d', 'inc.d', { ind: ind(state.ind).label, y, win });
    TPL('inc.s', 'inc.s', { e: B(f ? fmt(f.indicator, f.expected) : '—'), a: B(f ? fmt(f.indicator, f.actual) : '—'), p: B(f && f.pct_of_expected != null ? I18N.pct(f.pct_of_expected, 0) : '—') });
    TPL('mix.t', 'mix.t', { win }); TPL('score.t', 'score.t', { win });
    TPL('chg.d', 'chg.d', { post: `${Y.last - 2}–${Y.last}`, y }); TPL('th.post', 'th.post', { p: `${Y.last - 2}–${String(Y.last).slice(2)}` });
    TPL('dl.panel', 'dl.panel', { span: `${Y.first}–${Y.last}` });
    TPL('sim.note', 'sim.note', { y });
    TPL('sec.out.d', 'sec.out.d', { win });
    // simulator
    const sim = RESULTS.sim;
    if (sim) {
      const a = sim.atT, b = sim.base, endY = sim.path[sim.path.length - 1].year;
      TPL('sim.base', 'sim.base', { y: b.year, gge: I18N.pct(b.gge), hs: I18N.pct(b.hs), pc: I18N.money(b.gghed_pc), g: I18N.pct(b.g_hist) });
      for (const k of ['sim.t.pc', 'sim.t.gdp', 'sim.t.extra']) TPL(k, k, { y: state.sy });
      TPL('sim.v.pc', 'x'); $$('[data-tpl="sim.v.pc"]').forEach((e) => { e.textContent = I18N.money(a.scenario_pc); });
      TPL('sim.t.pcs', 'sim.t.pcs', { v: I18N.money(a.baseline_pc) });
      $$('[data-tpl="sim.v.gdp"]').forEach((e) => { e.textContent = I18N.pct(a.scenario_gdp_share, 2); });
      $$('[data-tpl="sim.v.extra"]').forEach((e) => { e.textContent = sign(sim.extra_musd) + I18N.musd(Math.abs(sim.extra_musd)); });
      $$('[data-tpl="sim.v.reach"]').forEach((e) => { e.textContent = sim.reach ? String(sim.reach) : T('sim.notBy', { y: endY }); });
      TPL('sim.t.reachs', 'sim.t.reachs', { v: sim.reachBase ? String(sim.reachBase) : T('sim.notByLower', { y: endY }) });
      $$('[data-tpl="sim.g.v"]').forEach((e) => { e.textContent = I18N.pct(state.sg); });
      $$('[data-tpl="sim.ge.v"]').forEach((e) => { e.textContent = I18N.pct(state.sge); });
      $$('[data-tpl="sim.hs.v"]').forEach((e) => { e.textContent = I18N.pct(state.shs); });
    }
    // outcomes
    { const o = ind(state.oind), fo = RESULTS.outcome_scatter.fit;
      TPL('out.h.scatter', 'out.h.scatter', { o: o.short }); TPL('out.h.trend', 'out.h.trend', { o: o.short });
      $$('[data-tpl="out.fit"]').forEach((e) => { if (fo && fo.expected != null) I18N.tpl(e, 'out.fit', { e: B(fmt(state.oind, fo.expected)), a: B(fmt(state.oind, fo.actual)) }); else e.textContent = ''; });
      $$('[data-tpl="o-caveat"]').forEach((e) => { e.textContent = o.weak ? T('out.cav.weak') : o.sparse ? T('out.cav.sparse') : ''; });
      const os = OSRC[state.oind];
      $$('[data-tpl="o-source"]').forEach((e) => { e.textContent = os ? (os.db ? T('out.src.db', { d: I18N.date(os.updated_at), f: os.source_file }) : T('out.src.static')) : ''; });
      const avail = OUT.filter((x) => OUTC.has(x.key)).map((x) => x.key);
      const sel = $('#o-ind');
      if (!avail.includes(state.oind) && avail.length) state.oind = avail[0];
      sel.replaceChildren(...avail.map((k) => new Option(ind(k).label, k)));
      sel.value = state.oind;
    }
    const docN = PANEL.filter((r) => r.code === 'COD' && +r.documented === 1).length, allN = PANEL.filter((r) => r.code === 'COD').length;
    TPL('dq', 'trend.dq', { d: docN, n: allN });
    const thin = RESULTS.series.filter((d) => d.n < 5).map((d) => d.year);
    $$('[data-tpl="thin"]').forEach((e) => { e.textContent = thin.length ? T('trend.thin', { years: thin.join(', ') }) : T('trend.full'); });
  }

  // Static text that depends on the language only (labels, notes, option lists).
  // "WHO GHED, December 12th, 2025" -> "WHO GHED, 12 December 2025" / "GHED de l’OMS, 12 décembre 2025"
  function releaseL() {
    const r = META.release || 'WHO GHED';
    const m = r.match(/([A-Z][a-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/);
    const d = m ? new Date(`${m[1]} ${m[2]}, ${m[3]} 12:00`) : null;
    return d && !isNaN(d) ? T('release', { d: I18N.date(d) }) : r;
  }
  function renderLanguage() {
    I18N.apply();
    $$('[data-contact]').forEach((a) => {
      if (!CFG.contactEmail) { a.hidden = true; return; }
      a.href = `mailto:${CFG.contactEmail}?subject=${encodeURIComponent(T(a.dataset.contact === 'fix' ? 'contact.fixSubject' : 'contact.subject'))}`;
    });
    $$('#f-ind option').forEach((o) => { const i = IND.find((x) => x.key === o.value); if (i) o.textContent = i.label; });
    for (const r of PANEL) r.location = I18N.country(r.code, r.location_en);
    const sel = $('#f-country'), cur = state.country;
    sel.replaceChildren(new Option(T('f.none'), ''), ...[...new Map(PANEL.filter((r) => r.code !== 'COD').map((r) => [r.code, r.location]))]
      .sort((a, b) => a[1].localeCompare(b[1], I18N.lang())).map(([c, n]) => new Option(n, c)));
    sel.value = cur;
    const ul = $('#notes-list');
    if (ul) {
      ul.replaceChildren(...d3.range(I18N.noteCount).map((i) => {
        const li = document.createElement('li'), b = document.createElement('b');
        b.textContent = T(`note.${i}.h`) + ' ';
        li.append(b, T(`note.${i}.t`, { release: releaseL(), y: Y.constant, prelim: Y.prelim ? T('prelim', { y: Y.prelim }) : '' }));
        return li;
      }));
    }
    renderBanner();
  }
  let BANNER = null;
  function renderBanner() {
    const banner = $('#banner'); if (!BANNER) { banner.hidden = true; return; }
    banner.hidden = false; banner.replaceChildren();
    if (BANNER.kind === 'preview') {
      banner.className = 'banner preview';
      banner.append(T('banner.preview', { l: META.label, s: META.status }));
      const a = document.createElement('a'); a.href = location.pathname + (I18N.lang() === 'fr' ? '?lang=fr' : ''); a.textContent = T('banner.back'); banner.appendChild(a);
    } else { banner.className = 'banner warn'; banner.textContent = T('banner.fallback', { m: T(BANNER.msg) }); }
  }

  function renderCharts() {
    drawTrend($('#trend'), RESULTS.series, state, cname());
    drawRanking($('#ranking'), RESULTS.ranking, state);
    drawIncome($('#income'), RESULTS.income, RESULTS.income_fit, state);
    drawMix($('#mix'), RESULTS.mix);
    drawScore($('#score'), RESULTS.snapshot);
    drawChange($('#change'), RESULTS.change);
    drawTargets($('#targets'), RESULTS.targets);
    drawFindings($('#findings'), RESULTS.findings);
    drawSim($('#sim-chart'), RESULTS.sim);
    const hasOut = RESULTS.outcomes.length > 0;
    $('#outcomes-card').hidden = !hasOut;
    if (hasOut) {
      drawOutScatter($('#out-scatter'), RESULTS.outcome_scatter, state.oind);
      drawTrend($('#out-trend'), RESULTS.outcome_series, Object.assign({}, state, { ind: state.oind }), cname());
      drawOutScore($('#out-score'), RESULTS.outcomes);
    }
  }

  function syncControls() {
    for (const k of ['group', 'ind', 'years', 'win', 'country']) { const el = $('#f-' + k); if (el && document.activeElement !== el) el.value = state[k]; }
    for (const k of ['sg', 'sge', 'shs', 'sy']) { const el = $('#s-' + k); if (el && document.activeElement !== el) el.value = state[k]; }
  }

  function update() { writeState(); compute(); syncControls(); renderText(); renderCharts(); }

  function bindControls() {
    for (const k of ['group', 'ind', 'years', 'win', 'country']) {
      $('#f-' + k).addEventListener('change', (e) => { state[k] = e.target.value; update(); });
    }
    $('#f-reset').addEventListener('click', () => { state = Object.assign({}, DEF, { preview: state.preview }); update(); });
    for (const k of ['sg', 'sge', 'shs', 'sy']) $('#s-' + k).addEventListener('input', (e) => { state[k] = +e.target.value; update(); });
    $('#o-ind').addEventListener('change', (e) => { state.oind = e.target.value; update(); });
    $$('[data-preset]').forEach((b) => b.addEventListener('click', () => {
      const base = RESULTS.sim && RESULTS.sim.base; if (!base) return;
      const ps = { current: { sg: DEF.sg, sge: DEF.sge, shs: DEF.shs }, abuja: { sg: DEF.sg, sge: DEF.sge, shs: 15 },
        revenue: { sg: DEF.sg, sge: Math.min(40, r1(base.gge + 5)), shs: DEF.shs }, both: { sg: DEF.sg, sge: Math.min(40, r1(base.gge + 5)), shs: 15 } }[b.dataset.preset];
      Object.assign(state, ps); update();
    }));
    $('#f-share').addEventListener('click', async () => {
      const msg = $('#share-msg');
      try { await navigator.clipboard.writeText(location.href); msg.textContent = T('f.copied'); }
      catch { msg.textContent = T('f.copyfail', { url: location.href }); }
      setTimeout(() => { msg.textContent = ''; }, 5000);
    });
    $$('[data-dl]').forEach((b) => b.addEventListener('click', () => download(b.dataset.dl)));
    const bn = $('#brief-dl'); if (bn) bn.addEventListener('click', briefingNote);
    let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(renderCharts, 120); }).observe($('#content'));
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', renderCharts);
    new MutationObserver(renderCharts).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  // ---------- CSV download ----------
  function toCSV(rows) {
    if (!rows || !rows.length) return '';
    const cols = Object.keys(rows[0]);
    const esc = (v) => { if (v == null) return ''; const t = String(v); return /[",;\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
    return [cols.join(',')].concat(rows.map((r) => cols.map((c) => esc(r[c])).join(','))).join('\n');
  }
  function download(id) {
    const p = state;
    const rows = id === 'panel' ? PANEL : id === 'simulation' ? (RESULTS.sim ? RESULTS.sim.path : []) : id === 'outcome_scatter' ? RESULTS.outcome_scatter.rows : RESULTS[id];
    const data = id === 'income_fit' ? [RESULTS.income_fit] : id === 'findings' ? rows.map(({ id: k, level, title, evidence, question }) => ({ id: k, level, title, evidence, question })) : rows;
    const name = id === 'panel' ? 'drc_peers_panel.csv'
      : ['drc', id, p.group, ['snapshot', 'change', 'mix', 'targets', 'findings', 'simulation', 'outcomes'].includes(id) ? '' : id === 'outcome_scatter' ? p.oind : p.ind, ['series', 'change', 'targets', 'simulation'].includes(id) ? '' : p.win, id === 'simulation' ? `g${p.sg}_gov${p.sge}_health${p.shs}_${p.sy}` : '', p.country, p.years === 'doc' ? 'documented' : ''].filter(Boolean).join('_') + '.csv';
    save(new Blob(['﻿' + toCSV(data)], { type: 'text/csv;charset=utf-8' }), name);
  }
  function save(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- Data loading ----------
  // 1) the published dataset from Supabase, 2) a draft preview for signed-in team members,
  // 3) the static copy shipped with the site if the database cannot be reached.
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
  function sessionToken() {
    try {
      const ref = new URL(CFG.supabaseUrl).hostname.split('.')[0];
      const raw = localStorage.getItem(`sb-${ref}-auth-token`);
      const s = raw && JSON.parse(raw);
      return s && s.access_token && s.expires_at * 1000 > Date.now() ? s.access_token : null;
    } catch { return null; }
  }
  async function rpc(name, body, token) {
    const r = await withTimeout(fetch(`${CFG.supabaseUrl}/rest/v1/rpc/${name}`, {
      method: 'POST', cache: 'no-store',
      headers: Object.assign({ apikey: CFG.supabaseAnonKey, 'Content-Type': 'application/json' }, token ? { Authorization: `Bearer ${token}` } : {}),
      body: JSON.stringify(body || {})
    }), 10000);
    if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`);
    return r.json();
  }
  async function loadStatic() {
    const [csv, meta] = await Promise.all([
      fetch('data/drc_peers_panel.csv', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); }),
      fetch('data/meta.json', { cache: 'no-cache' }).then((r) => r.ok ? r.json() : {}).catch(() => ({}))
    ]);
    return { rows: d3.csvParse(csv), meta, source: 'static' };
  }
  async function loadData() {
    if (CFG.supabaseUrl && CFG.supabaseAnonKey) {
      if (state.preview) {
        const token = sessionToken();
        if (!token) return { error: 'banner.signin', fallback: true };
        try { const d = await rpc('get_dataset', { p_id: state.preview }, token); if (d && d.rows && d.rows.length) return Object.assign(d, { source: 'preview' }); }
        catch (e) { console.warn(e); }
        return { error: 'banner.nodraft', fallback: true };
      }
      try { const d = await rpc('get_published_dataset'); if (d && d.rows && d.rows.length) return Object.assign(d, { source: 'live' }); }
      catch (e) { console.warn('Database unavailable, using the static copy.', e); }
    }
    return loadStatic();
  }

  // Outcomes: database rows override the built-in copy indicator by indicator.
  async function loadOutcomes() {
    const merged = new Map(); OSRC = {};
    try {
      const csv = await fetch('data/outcomes.csv', { cache: 'no-cache' }).then((r) => r.ok ? r.text() : '');
      for (const r of csv ? d3.csvParse(csv) : []) {
        if (!merged.has(r.indicator)) { merged.set(r.indicator, []); OSRC[r.indicator] = { db: false }; }
        merged.get(r.indicator).push([r.indicator, r.code, +r.year, +r.value, num(r.low), num(r.high)]);
      }
    } catch (e) { console.warn('No built-in outcomes file', e); }
    if (CFG.supabaseUrl && CFG.supabaseAnonKey) {
      try {
        const d = await rpc('get_outcomes');
        const byInd = d3.group(d.rows || [], (r) => r[0]);
        for (const [k, rows] of byInd) { merged.set(k, rows); const s = (d.sources || []).find((x) => x.indicator === k); OSRC[k] = Object.assign({ db: true }, s || {}); }
      } catch (e) { console.warn('Outcomes not available from the database, using the built-in copy.', e); }
    }
    OUTC = new Map();
    for (const [k, rows] of merged) {
      if (!OUTKEYS.includes(k)) continue;
      const m = new Map();
      for (const [, code, year, value, low, high] of rows) { if (!m.has(code)) m.set(code, []); m.get(code).push({ year, value, low, high }); }
      for (const l of m.values()) l.sort((a, b) => a.year - b.year);
      OUTC.set(k, m);
    }
    // annual outcome values on the panel rows, so trends and medians work like the financing indicators
    for (const r of PANEL) for (const [k, m] of OUTC) { const l = m.get(r.code); const v = l && l.find((d) => d.year === +r.year); r[k] = v ? v.value : null; }
  }

  // ---------- Boot ----------
  function applyYears(meta) {
    Y.first = +meta.first_year || 2010; Y.last = +meta.last_year || 2023;
    Y.constant = +meta.constant_year || 2023; Y.prelim = meta.preliminary_year ? +meta.preliminary_year : null;
    DEF.win = windows()[0];
    const sel = $('#f-win'); sel.replaceChildren(...windows().map((w) => new Option(w.replace('-', '–'), w)));
  }

  async function boot() {
    I18N.apply();
    state = readState(); // before years are known: window is re-validated below
    let data;
    try { data = await loadData(); if (data.fallback) { const msg = data.error; data = await loadStatic(); data.notice = msg; } }
    catch (e) { $('#loading').hidden = true; $('#load-error').hidden = false; console.error(e); return; }
    PANEL = data.rows.map((r) => {
      // static CSVs from before v2 used *_usdYYYY_pc names
      for (const k of Object.keys(r)) { const m = /^(che|gghed|gdp)_usd\d{4}_pc$/.exec(k); if (m) { r[m[1] + '_pc_const'] = r[k]; delete r[k]; } }
      r.location_en = r.location;
      return r;
    });
    META = data.meta || {};
    DATA_SOURCE = data.source;
    applyYears(META);
    { // simulator defaults = DRC's latest values and its historical growth
      derive(PANEL);
      const b = calc.simBase(PANEL);
      if (b) { DEF.sg = b.g_hist; DEF.sge = r1(b.gge); DEF.shs = r1(b.hs); DEF.sy = b.year + 2 <= HORIZON ? HORIZON : 2035; }
    }
    await loadOutcomes();
    state = readState();
    if (data.source === 'preview') BANNER = { kind: 'preview' };
    else if (data.notice) { BANNER = { kind: 'warn', msg: data.notice }; state.preview = ''; }
    if (state.country && !PANEL.some((r) => r.code === state.country)) state.country = '';
    renderLanguage();
    $('#loading').hidden = true; $('#content').hidden = false;
    bindControls();
    $$('[data-lang]').forEach((b) => b.addEventListener('click', () => I18N.setLang(b.dataset.lang)));
    I18N.onChange(() => { renderLanguage(); update(); });
    update();
    loadTeam();
  }

  // Expose calculations for tests (no effect on the page).
  window.DHIE = { calc, DEF, Y, TARGETS, NATIONAL, derive, setOutcomes: (m) => { OUTC = m; }, OUT };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
