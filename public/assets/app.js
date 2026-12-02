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
  const GROUPS = { lic: 'low-income Africa', eac: 'EAC', sadc: 'SADC', eccas: 'ECCAS', fcs: 'fragile and conflict-affected' };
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

  const setConstLabels = () => { for (const i of IND) if (i.usd) i.label = i.label.replace(/\((constant|\d{4}) US\$\)/, `(${Y.constant} US$)`); };

  // ---------- Helpers ----------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const num = (v) => (v == null || v === '') ? null : +v;
  const r1 = (v) => v == null || Number.isNaN(v) ? null : Math.round(v * 10) / 10;
  const med = (rows, k) => { const v = rows.map((r) => num(r[k])).filter((x) => x != null); return v.length ? d3.median(v) : null; };
  const q = (v, p) => v.length ? r1(d3.quantile(v, p)) : null;
  const ind = (k) => IND.find((i) => i.key === k) || OUT.find((i) => i.key === k) || IND[0];
  const fmtv = (v) => v == null ? '—' : d3.format(',.1f')(v);
  const fmt = (k, v) => { if (v == null) return '—'; const d = ind(k); return d.usd ? '$' + d3.format(',.1f')(v) : d.plain ? d3.format(`,.${d.dp ?? 1}f`)(v) : d3.format(d.sparse ? '.2~f' : '.1f')(v) + '%'; };
  const tickf = (k) => ind(k).usd ? (v) => '$' + d3.format(',')(v) : ind(k).plain ? (v) => d3.format(',')(v) : (v) => v + '%';
  const fmtd = (k, v) => v == null ? '—' : (ind(k).usd ? (v < 0 ? '−$' : '+$') + d3.format(',.1f')(Math.abs(v)) : (v < 0 ? '−' : '+') + d3.format(`,.${ind(k).plain ? (ind(k).dp ?? 1) : 1}f`)(Math.abs(v)) + (ind(k).plain ? '' : ' pts'));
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
        out.push(Object.assign({ entity: 'Peer median', role: 'peer' }, norm({ government: m('government'), oop: m('oop'), other_private: m('other_private'), external: m('external') }))); }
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
    trajectory(panel, p, k, target, dir) {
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
      const status = met ? 'met' : (toward && !flat ? (eta <= HORIZON ? 'on_track' : 'off_track') : (flat ? 'stalled' : 'worsening'));
      return { latest: r1(lv), latest_year: ly, trend: usd ? r1((Math.exp(slope) - 1) * 100) : Math.round(slope * 100) / 100,
        trend_unit: usd ? '%/yr' : ind(k).plain ? '/yr' : 'pts/yr', eta: eta == null ? null : Math.ceil(eta), status };
    },
    targets(panel, p, snapshot) {
      const out = [];
      for (const [k, tg] of Object.entries(TARGETS)) {
        const t = calc.trajectory(panel, p, k, tg.value, tg.dir);
        if (t) out.push(Object.assign({ indicator: k, benchmark: tg.short, benchmark_value: tg.value, kind: 'target' }, t));
      }
      for (const k of ['gghed_pc_const', 'gghed_gge', 'gghed_che']) {
        const s = snapshot.find((r) => r.indicator === k); if (!s || s.median == null) continue;
        const t = calc.trajectory(panel, p, k, s.median, 'up');
        if (t) out.push(Object.assign({ indicator: k, benchmark: 'Peer median (' + GROUPS[p.group] + ')', benchmark_value: s.median, kind: 'peer' }, t));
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
    findings(R, p) {
      const S = (k) => R.snapshot.find((r) => r.indicator === k) || {};
      const T = (k, kind = 'target') => R.targets.find((r) => r.indicator === k && r.kind === kind);
      const b = R.sim && R.sim.base, grp = GROUPS[p.group], out = [];
      const pace = (t) => t.eta && t.eta <= 2100 ? `At the current pace it would be reached around ${t.eta}.` : 'At the current pace it would not be reached this century.';
      const hs = T('gghed_gge'), hsPeer = S('gghed_gge');
      if (hs && b) {
        const perPt = b.gdp_pc * b.gge / 100 * 0.01, perPtTot = perPt * b.pop / 1000;
        out.push({ id: 'priority', level: hs.status === 'met' ? 'ok' : 'high', title: 'Health gets a small share of the government budget',
          evidence: `${fmtv(hs.latest)}% of government spending went to health in ${hs.latest_year}, against the Abuja target of 15% and a ${grp} median of ${fmtv(hsPeer.median)}%. ${pace(hs)}`,
          action: `Raising the health share by 1 percentage point adds about $${perPt.toFixed(2)} per person, roughly US$${Math.round(perPtTot)}M a year at ${b.year} levels. Set a multi-year path for the health share in the budget framework.` });
      }
      const gge = S('gge_gdp');
      if (gge.drc != null && gge.median != null && gge.drc < gge.median) {
        out.push({ id: 'fiscal', level: 'high', title: 'The overall budget is small for the economy',
          evidence: `Government spends ${fmtv(gge.drc)}% of GDP across all sectors (median over ${p.win.replace('-', '–')}), against a ${grp} median of ${fmtv(gge.median)}%. A larger health share of a small budget still buys little.`,
          action: 'Pair health advocacy with revenue mobilisation (tax administration, earmarked excise taxes on tobacco and alcohol). Test the combined effect in the simulator below.' });
      }
      const gdp = T('gghed_gdp');
      if (gdp && gdp.status !== 'met') {
        out.push({ id: 'gdp', level: 'medium', title: 'Public health spending is far below 5% of GDP',
          evidence: `Government health spending was ${fmtv(gdp.latest)}% of GDP in ${gdp.latest_year}, against a 5% benchmark. ${pace(gdp)}`,
          action: 'Treat 5% of GDP as a long-term anchor; track annual progress towards it in the medium-term expenditure framework.' });
      }
      const oop = T('oops_che'), oopPeer = S('oops_che');
      if (oop && oop.status !== 'met') {
        out.push({ id: 'oop', level: oop.latest > 35 ? 'high' : 'medium', title: 'Households pay a large share at the point of care',
          evidence: `Out-of-pocket payments were ${fmtv(oop.latest)}% of health spending in ${oop.latest_year}, against a 20% benchmark and a ${grp} median of ${fmtv(oopPeer.median)}%.`,
          action: 'Prioritise pooled, prepaid funding (public budget, health insurance) and fee exemptions for priority services and poor households; monitor catastrophic spending through household surveys.' });
      }
      const ext = S('ext_che');
      if (ext.drc != null && ext.drc >= 30) {
        out.push({ id: 'donor', level: ext.median != null && ext.drc > ext.median ? 'high' : 'medium', title: 'Heavy reliance on donor funding',
          evidence: `External sources funded ${fmtv(ext.drc)}% of health spending (median over ${p.win.replace('-', '–')}), against a ${grp} median of ${fmtv(ext.median)}%.`,
          action: 'Map which programmes depend most on donors, agree transition and co-financing plans, and protect essential commodities (vaccines, HIV, TB and malaria) in the domestic budget.' });
      }
      if (R.income_fit_gghed && R.income_fit_gghed.pct_of_expected != null && R.income_fit_gghed.pct_of_expected < 90) {
        const f = R.income_fit_gghed;
        out.push({ id: 'income', level: 'medium', title: 'Underspends even for its income level',
          evidence: `Given its GDP per person, African countries in this data would typically show about $${fmtv(f.expected)} of government health spending per person; DRC shows $${fmtv(f.actual)} (${f.pct_of_expected}% of that).`,
          action: 'The gap is a matter of budget priority and fiscal capacity, not only of national income: both can be acted on.' });
      }
      const O = (k) => (R.outcomes || []).find((r) => r.indicator === k);
      const uhc = O('uhc_sci');
      if (uhc && uhc.drc != null) {
        const l = ((OUTC.get('uhc_sci') || new Map()).get('COD') || []), v15 = (l.find((d) => d.year === 2015) || {}).value, last = l[l.length - 1];
        const eff = uhc.expected_given_spending;
        out.push({ id: 'uhc', level: uhc.median != null && uhc.drc < uhc.median ? 'high' : 'medium', title: 'Service coverage is low and has stalled',
          evidence: `DRC’s UHC service coverage index is ${fmtv(last.value)} out of 100 (${last.year})${v15 != null ? (last.value === v15 ? ', unchanged since 2015' : `, ${last.value > v15 ? 'up' : 'down'} ${Math.abs(last.value - v15)} points since 2015`) : ''}; the ${grp} median is ${fmtv(uhc.median)}.` +
            (eff != null ? ` Given its government health spending, African countries in this data typically reach about ${fmtv(eff)}, so ${uhc.drc >= eff - 2 ? 'coverage is roughly what this level of spending buys: the spending level itself is the main constraint' : 'DRC gets less coverage than its spending would predict, which points to efficiency problems as well as underfunding'}.` : ''),
          action: uhc.drc >= (eff ?? 0) - 2 ? 'More public money is needed for coverage to rise; direct new funding to primary health care services that drive the coverage index (maternal and child health, infectious disease, NCD screening).'
            : 'Combine more funding with efficiency measures: review how primary care budgets reach facilities, staffing and drug supply.' });
      }
      const mmr = O('mmr');
      if (mmr && mmr.drc != null && mmr.drc > 70) {
        out.push({ id: 'mmr', level: mmr.median != null && mmr.drc > mmr.median ? 'high' : 'medium', title: 'Maternal deaths remain far above the SDG target',
          evidence: `Maternal mortality is about ${fmtv(mmr.drc)} per 100,000 live births (median over ${p.win.replace('-', '–')}), against the SDG 3.1 target of under 70 and a ${grp} median of ${fmtv(mmr.median)}. DRC ranks ${mmr.rank_best} of ${mmr.of} (1 = lowest mortality).`,
          action: 'Protect funding for skilled birth attendance, emergency obstetric care and family planning; these are among the most cost-effective uses of additional public health money.' });
      }
      const u5 = O('u5mr');
      if (u5 && u5.drc != null && u5.drc > 25) {
        const l = ((OUTC.get('u5mr') || new Map()).get('COD') || []), v15 = (l.find((d) => d.year === 2015) || {}).value, last = l[l.length - 1];
        out.push({ id: 'u5mr', level: 'high', title: 'Child deaths are high and no longer falling',
          evidence: `Under-5 mortality is about ${fmtv(last.value)} per 1,000 live births (${last.year})${v15 != null ? `, against ${fmtv(v15)} in 2015` : ''}: roughly one child in ${Math.round(1000 / last.value)} dies before age five. The SDG 3.2 target is 25 and the ${grp} median is ${fmtv(u5.median)}; DRC ranks ${u5.rank_best} of ${u5.of} (1 = lowest).`,
          action: 'Prioritise funding for the main killers of young children (malaria, pneumonia, diarrhoea, newborn conditions, malnutrition): community case management, immunisation, and care around birth.' });
      }
      const c25 = O('cata25');
      if (c25 && c25.drc_year && c25.drc_year < Y.last - 7) {
        out.push({ id: 'finprot', level: 'medium', title: 'Financial protection data are out of date',
          evidence: `The latest catastrophic health spending figure for DRC is from ${c25.drc_year} (${fmt('cata25', c25.drc)} of the population spending over 25% of their budget on health). Very low values in poor countries can reflect people going without care rather than good protection.`,
          action: 'Include a health spending module in the next national household survey, so SDG 3.8.2 can be monitored alongside the 38% out-of-pocket share.' });
      }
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
      .attr('aria-label', ind(key).label + `: DRC compared with the peer median and middle 50% of peers, ${Y.first} to ${Y.last}`);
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
      svg.append('text').attr('x', W - m.r).attr('y', y(tg.value) - 6).attr('text-anchor', 'end').text('Target: ' + tg.short).style('fill', css('--fg'));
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
        const q = (v) => v == null ? '' : v ? ' (documented)' : ' (WHO estimate)';
        const lines = [['DRC', fmt(key, d.drc) + q(d.drc_documented)]];
        if (cname) lines.push([cname, fmt(key, d.cmp) + q(d.cmp_documented)]);
        lines.push(['Peer median', fmt(key, d.median)], ['Middle 50%', d.p25 == null ? '—' : fmt(key, d.p25) + ' – ' + fmt(key, d.p75)], ['Peers with data', String(d.n)]);
        showTip(ev, String(yr), lines);
      })
      .on('pointerleave', () => { hideTip(); guide.attr('opacity', 0); });
  }

  function drawRanking(el, data, p) {
    el.replaceChildren();
    if (!data.length) { el.textContent = 'No data for this selection.'; return; }
    const key = p.ind, W = el.clientWidth || 400, rh = 22, H = data.length * rh + 6;
    const nm = (d) => d.location.length > 22 ? d.code : d.location;
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Ranking of DRC and peers by ' + ind(key).label);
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
    if (!data.length) { el.textContent = 'No data for this selection.'; return; }
    const W = el.clientWidth || 500, H = Math.max(240, Math.min(340, W * 0.62));
    const x = d3.scaleLog(d3.extent(data, (d) => d.gdp_pc), [0, 0]).nice();
    const y = logy ? d3.scaleLog(d3.extent(data, (d) => d.value), [0, 0]).nice() : d3.scaleLinear([0, d3.max(data, (d) => d.value) * 1.08], [0, 0]).nice();
    const tf = logy ? (v) => '$' + d3.format(',')(v) : (v) => v + '%', xf = (v) => '$' + d3.format(',')(v);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', ind(key).label + ' against GDP per person for African countries, with DRC highlighted');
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
      .on('pointermove', (ev, d) => showTip(ev, d.location, [['GDP per person', '$' + d3.format(',.0f')(d.gdp_pc)], ['Value', fmt(key, d.value)]]))
      .on('pointerleave', hideTip);
    svg.append('g').selectAll('text').data(data.filter((d) => d.role === 'drc' || d.role === 'cmp')).join('text')
      .attr('x', (d) => x(d.gdp_pc) + 9).attr('y', (d) => y(d.value)).attr('dy', '0.32em').text((d) => d.role === 'drc' ? 'DRC' : d.location).style('fill', css('--fg'))
      .each(function (d) { if (x(d.gdp_pc) + 9 + this.getComputedTextLength() > W - 2) d3.select(this).attr('x', x(d.gdp_pc) - 9).attr('text-anchor', 'end'); });
  }

  function drawMix(el, data) {
    el.replaceChildren();
    if (!data.length) { el.textContent = 'No data for this selection.'; return; }
    const parts = [['government', 'Government', '--c-gov'], ['oop', 'Out-of-pocket', '--c-oop'], ['other_private', 'Other private', '--c-opv'], ['external', 'External', '--c-ext']];
    const W = el.clientWidth || 400, rh = 36, H = data.length * rh + 4;
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Health spending by source for DRC and peers');
    const L = Math.ceil(d3.max(data, (d) => textWidth(svg, d.entity))) + 10, x = d3.scaleLinear([0, 100], [L, W - 4]);
    data.forEach((d, i) => {
      const g = svg.append('g').attr('transform', `translate(0,${i * rh + 2})`);
      g.append('text').attr('x', L - 8).attr('y', rh / 2 - 2).attr('dy', '0.32em').attr('text-anchor', 'end').text(d.entity).style('fill', d.role === 'peer' ? null : css('--fg'));
      let acc = 0;
      for (const [k, lab, c] of parts) {
        const v = d[k] || 0, x0 = x(acc), w = x(acc + v) - x0; acc += v;
        g.append('rect').attr('x', x0).attr('y', 3).attr('width', Math.max(0, w - 1)).attr('height', rh - 10).attr('fill', css(c))
          .on('pointermove', (ev) => showTip(ev, d.entity, [[lab, d3.format('.1f')(v) + '%']])).on('pointerleave', hideTip);
        if (w > 34) g.append('text').attr('x', x0 + w / 2).attr('y', rh / 2 - 2).attr('dy', '0.32em').attr('text-anchor', 'middle').text(Math.round(v) + '%')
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
        .attr('aria-label', `DRC ${fmt(r.indicator, r.drc)} against peer middle 50% ${fmt(r.indicator, r.p25)} to ${fmt(r.indicator, r.p75)}`);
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
    if (data.length < 3) { el.textContent = 'Not enough data for this indicator and period.'; return; }
    const W = el.clientWidth || 500, H = Math.max(240, Math.min(340, W * 0.62)), logy = !!ind(key).logy;
    const x = d3.scaleLog(d3.extent(data, (d) => d.gghed_pc), [0, 0]).nice();
    const y = logy ? d3.scaleLog(d3.extent(data, (d) => d.value), [0, 0]).nice() : d3.scaleLinear([0, d3.max(data, (d) => d.value) * 1.08], [0, 0]).nice();
    const tf = tickf(key), xf = (v) => '$' + d3.format(',')(v);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', ind(key).label + ' against government health spending per person, with DRC highlighted');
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
      svg.append('text').attr('x', W - m.r).attr('y', y(tg.value) - 6).attr('text-anchor', 'end').text('Target: ' + tg.short).style('fill', css('--fg'));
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
      .on('pointermove', (ev, d) => showTip(ev, d.location, [['Govt health spending', '$' + d3.format(',.1f')(d.gghed_pc) + ' per person'], [ind(key).short, fmt(key, d.value) + (ind(key).sparse ? ` (${d.year})` : '')]]))
      .on('pointerleave', hideTip);
    svg.append('g').selectAll('text').data(data.filter((d) => d.role === 'drc' || d.role === 'cmp')).join('text')
      .attr('x', (d) => x(d.gghed_pc) + 9).attr('y', (d) => y(d.value)).attr('dy', '0.32em').text((d) => d.role === 'drc' ? 'DRC' : d.location).style('fill', css('--fg'))
      .each(function (d) { if (x(d.gghed_pc) + 9 + this.getComputedTextLength() > W - 2) d3.select(this).attr('x', x(d.gghed_pc) - 9).attr('text-anchor', 'end'); });
  }

  function drawOutScore(tb, rows) {
    tb.replaceChildren();
    for (const r of rows) {
      const d = ind(r.indicator), tr = tb.insertRow();
      const name = cell(tr, d.label); if (d.weak) name.append(' ⚠'); if (d.weak) name.title = 'Weak indicator: mostly reflects age structure';
      let cls = '';
      if (!d.sparse && r.drc != null && r.median != null && r.drc !== r.median) cls = (d.better === 'up' ? r.drc > r.median : r.drc < r.median) ? 'good' : 'bad';
      cell(tr, fmt(r.indicator, r.drc) + (d.sparse && r.drc_year ? ` (${r.drc_year})` : ''), cls);
      cell(tr, fmt(r.indicator, r.cmp)); cell(tr, fmt(r.indicator, r.median));
      cell(tr, r.p25 == null ? '—' : fmt(r.indicator, r.p25) + ' – ' + fmt(r.indicator, r.p75));
      cell(tr, r.rank_best == null ? '—' : `${r.rank_best} of ${r.of}`);
      cell(tr, r.expected_given_spending == null ? '—' : fmt(r.indicator, r.expected_given_spending));
      cell(tr, r.target == null ? '—' : TARGETS[r.indicator].short);
    }
  }

  const STATUS = { met: ['Met', 'good'], on_track: ['On track for ' + HORIZON, 'good'], off_track: ['Off track', 'warn'], stalled: ['Stalled', 'warn'], worsening: ['Getting worse', 'bad'] };
  function drawTargets(tb, rows) {
    tb.replaceChildren();
    for (const r of rows) {
      const tr = tb.insertRow(), u = ind(r.indicator).usd;
      cell(tr, ind(r.indicator).label);
      cell(tr, r.benchmark + ' (' + fmt(r.indicator, r.benchmark_value) + ')');
      cell(tr, fmt(r.indicator, r.latest) + ' in ' + r.latest_year);
      const gap = r.benchmark_value - r.latest;
      cell(tr, r.status === 'met' ? '—' : (u ? '$' + d3.format(',.1f')(Math.abs(gap)) : ind(r.indicator).plain ? d3.format(',.0f')(Math.abs(gap)) : d3.format('.1f')(Math.abs(gap)) + ' pts'));
      cell(tr, (r.trend > 0 ? '+' : r.trend < 0 ? '−' : '') + d3.format('.2~f')(Math.abs(r.trend)) + ' ' + r.trend_unit);
      cell(tr, r.status === 'met' ? 'Already met' : r.eta ? (r.eta > 2100 ? 'After 2100' : String(r.eta)) : 'Not on current trend');
      const st = STATUS[r.status], td = cell(tr, ''); const b = document.createElement('span'); b.className = 'pill ' + st[1]; b.textContent = st[0]; td.appendChild(b);
    }
  }

  function drawFindings(ol, items) {
    ol.replaceChildren();
    if (!items.length) { const li = document.createElement('li'); li.textContent = 'No major gaps found for this peer group.'; ol.appendChild(li); return; }
    for (const f of items) {
      const li = document.createElement('li'); li.className = 'finding ' + f.level;
      const h = document.createElement('h3'); h.textContent = f.title;
      const e = document.createElement('p'); e.textContent = f.evidence;
      const a = document.createElement('p'); a.className = 'action'; const s = document.createElement('b'); s.textContent = 'Suggested action: '; a.append(s, f.action);
      li.append(h, e, a); ol.appendChild(li);
    }
  }

  function drawSim(el, sim) {
    el.replaceChildren();
    if (!sim) { el.textContent = 'Not enough DRC data to run the simulator.'; return; }
    const data = sim.path, W = el.clientWidth || 600, H = Math.max(220, Math.min(320, W * 0.45));
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
      .attr('aria-label', 'Projected government health spending per person: scenario compared with the current trend');
    const top = d3.max(data, (d) => Math.max(d.scenario_pc, d.baseline_pc)), ymax = Math.max(top, sim.peerMedian || 0) * 1.1;
    const y = d3.scaleLinear([0, ymax], [H - 26, 10]).nice(), tf = (v) => '$' + d3.format(',')(v), ticks = y.ticks(5);
    const ml = Math.ceil(d3.max(ticks, (v) => textWidth(svg, tf(v)))) + 12;
    const x = d3.scaleLinear(d3.extent(data, (d) => d.year), [ml, W - 16]);
    svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', ml).attr('x2', W - 16).attr('y1', y).attr('y2', y).attr('stroke', css('--grid'));
    svg.append('g').selectAll('text').data(ticks).join('text').attr('x', ml - 8).attr('y', y).attr('dy', '0.32em').attr('text-anchor', 'end').text(tf);
    const xt = spaced(svg, x, d3.range(data[0].year, data[data.length - 1].year + 1), String, 14);
    svg.append('g').selectAll('text').data(xt).join('text').attr('x', x).attr('y', H - 6).attr('text-anchor', 'middle').text(String);
    if (sim.peerMedian != null) {
      svg.append('line').attr('x1', ml).attr('x2', W - 16).attr('y1', y(sim.peerMedian)).attr('y2', y(sim.peerMedian)).attr('stroke', css('--c-peer')).attr('stroke-dasharray', '6 4');
      svg.append('text').attr('x', W - 16).attr('y', y(sim.peerMedian) - 6).attr('text-anchor', 'end').text('Peer median today ' + tf(sim.peerMedian)).style('fill', css('--c-peer'));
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
        showTip(ev, String(yr), [['Scenario', '$' + d3.format(',.1f')(d.scenario_pc) + ' per person'], ['Current trend', '$' + d3.format(',.1f')(d.baseline_pc)],
          ['Scenario, % of GDP', d3.format('.2f')(d.scenario_gdp_share) + '%'], ['Scenario total', 'US$' + d3.format(',')(d.scenario_total_musd) + 'M']]);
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
    RESULTS.findings = calc.findings(RESULTS, p);
  }

  function renderText() {
    const s = RESULTS.snapshot.find((r) => r.indicator === HEADLINE), f = RESULTS.income_fit, cn = cname();
    bind('win', state.win.replace('-', '–'));
    bind('grp', GROUPS[state.group]);
    bind('t-drc', fmt(HEADLINE, s.drc)); bind('t-med', fmt(HEADLINE, s.median));
    bind('t-pct', s.pct_of_median == null ? '—' : s.pct_of_median + '%');
    bind('t-rank', s.rank == null ? '—' : String(s.rank)); bind('t-of', String(s.of));
    bind('g-gap', s.gap_musd == null ? '—' : d3.format(',')(s.gap_musd));
    const none = s.gap_musd != null && s.gap_musd <= 0;
    $$('.gap-short').forEach((e) => { e.hidden = none; }); $$('.gap-none').forEach((e) => { e.hidden = !none; });
    bind('cmp-name', cn || '—'); $$('.lg-cmp').forEach((e) => { e.hidden = !cn; });
    bind('trend-title', ind(state.ind).label + ', DRC vs ' + GROUPS[state.group]);
    bind('rank-title', ind(state.ind).label + ', DRC and ' + GROUPS[state.group] + ' peers' + (cn ? ' (plus ' + cn + ')' : '') + ', highest first');
    bind('inc-title', ind(state.ind).label);
    bind('f-exp', f ? fmt(f.indicator, f.expected) : '—'); bind('f-act', f ? fmt(f.indicator, f.actual) : '—');
    bind('f-pct', f && f.pct_of_expected != null ? f.pct_of_expected + '%' : '—');
    const sim = RESULTS.sim;
    if (sim) {
      const a = sim.atT, b = sim.base;
      bind('sim-base', `${b.year}: government spending ${fmtv(b.gge)}% of GDP, of which ${fmtv(b.hs)}% on health = $${fmtv(b.gghed_pc)} per person. Real GDP per person grew ${fmtv(b.g_hist)}% a year over the previous decade.`);
      bind('sim-y', String(state.sy)); bind('sim-pc', '$' + fmtv(a.scenario_pc)); bind('sim-pc-base', '$' + fmtv(a.baseline_pc));
      bind('sim-gdp', d3.format('.2f')(a.scenario_gdp_share) + '%');
      bind('sim-extra', (sim.extra_musd >= 0 ? '+' : '−') + 'US$' + d3.format(',')(Math.abs(sim.extra_musd)) + 'M');
      bind('sim-reach', sim.reach ? String(sim.reach) : 'Not by ' + sim.path[sim.path.length - 1].year);
      bind('sim-reach-base', sim.reachBase ? String(sim.reachBase) : 'not by ' + sim.path[sim.path.length - 1].year);
      bind('sim-g', fmtv(state.sg) + '%'); bind('sim-ge', fmtv(state.sge) + '%'); bind('sim-hs', fmtv(state.shs) + '%');
    }
    { const o = ind(state.oind), f = RESULTS.outcome_scatter.fit;
      bind('o-label', o.label); bind('o-short', o.short);
      bind('o-fit', f && f.expected != null ? `At DRC’s level of government health spending, African countries in this data typically show ${fmt(state.oind, f.expected)}; DRC shows ${fmt(state.oind, f.actual)}.` : '');
      const cav = o.weak ? 'Weak indicator: the crude death rate mostly reflects a population’s age structure (young populations have low rates), so it says little about the health system.'
        : o.sparse ? 'Survey-based: each country has only a few years, so the latest survey up to the end of the window is used (year shown). Very low values in poor countries can mean people go without care rather than being protected.' : '';
      bind('o-caveat', cav);
      const src = OSRC[state.oind];
      bind('o-source', src ? (src.db ? `Source: WHO Global Health Observatory, updated ${new Date(src.updated_at).toLocaleDateString()} (${src.source_file}).` : 'Source: WHO Global Health Observatory (built-in copy).') : '');
      const avail = OUT.filter((x) => OUTC.has(x.key)).map((x) => x.key);
      const sel = $('#o-ind');
      if (sel.options.length !== avail.length) sel.replaceChildren(...avail.map((k) => new Option(ind(k).label, k)));
      if (!avail.includes(state.oind) && avail.length) state.oind = avail[0];
      if (document.activeElement !== sel) sel.value = state.oind;
    }
    const docN = PANEL.filter((r) => r.code === 'COD' && +r.documented === 1).length, allN = PANEL.filter((r) => r.code === 'COD').length;
    bind('dq', `DRC: ${docN} of ${allN} years documented in WHO's metadata (solid points); hollow points are WHO estimates.`);
    const thin = RESULTS.series.filter((d) => d.n < 5).map((d) => d.year);
    bind('thin', thin.length ? 'Fewer than 5 peers with data in ' + thin.join(', ') + ' (hollow points): read those years with caution.' : 'At least 5 peers with data in every year.');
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
      try { await navigator.clipboard.writeText(location.href); msg.textContent = 'Link to this view copied.'; }
      catch { msg.textContent = 'Copy this address to share the view: ' + location.href; }
      setTimeout(() => { msg.textContent = ''; }, 5000);
    });
    $$('[data-dl]').forEach((b) => b.addEventListener('click', () => download(b.dataset.dl)));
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
    const data = id === 'income_fit' ? [RESULTS.income_fit] : rows;
    const name = id === 'panel' ? 'drc_peers_panel.csv'
      : ['drc', id, p.group, ['snapshot', 'change', 'mix', 'targets', 'findings', 'simulation', 'outcomes'].includes(id) ? '' : id === 'outcome_scatter' ? p.oind : p.ind, ['series', 'change', 'targets', 'simulation'].includes(id) ? '' : p.win, id === 'simulation' ? `g${p.sg}_gov${p.sge}_health${p.shs}_${p.sy}` : '', p.country, p.years === 'doc' ? 'documented' : ''].filter(Boolean).join('_') + '.csv';
    const blob = new Blob(['﻿' + toCSV(data)], { type: 'text/csv;charset=utf-8' });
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
        if (!token) return { error: 'Sign in on the admin page to preview a draft.', fallback: true };
        try { const d = await rpc('get_dataset', { p_id: state.preview }, token); if (d && d.rows && d.rows.length) return Object.assign(d, { source: 'preview' }); }
        catch (e) { console.warn(e); }
        return { error: 'This draft could not be opened. It may have been deleted, or your account is not on the team.', fallback: true };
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
    setConstLabels();
    const sel = $('#f-win'); sel.replaceChildren(...windows().map((w) => new Option(w.replace('-', '–'), w)));
    $$('#f-ind option').forEach((o) => { const i = IND.find((x) => x.key === o.value); if (i) o.textContent = i.label; });
    const yy = (y) => String(y).slice(2);
    bind('span-all', `${Y.first}–${Y.last}`);
    bind('const-year', String(Y.constant));
    bind('post-span', `${Y.last - 2}–${Y.last}`); bind('post-short', `${Y.last - 2}–${yy(Y.last)}`);
    bind('horizon', String(HORIZON));
    bind('prelim-note', Y.prelim ? `${Y.prelim} is preliminary and left out.` : '');
  }

  async function boot() {
    state = readState(); // before years are known: window is re-validated below
    let data;
    try { data = await loadData(); if (data.fallback) { const msg = data.error; data = await loadStatic(); data.notice = msg; } }
    catch (e) { $('#loading').hidden = true; $('#load-error').hidden = false; console.error(e); return; }
    PANEL = data.rows.map((r) => {
      // static CSVs from before v2 used *_usdYYYY_pc names
      for (const k of Object.keys(r)) { const m = /^(che|gghed|gdp)_usd\d{4}_pc$/.exec(k); if (m) { r[m[1] + '_pc_const'] = r[k]; delete r[k]; } }
      return r;
    });
    META = data.meta || {};
    applyYears(META);
    { // simulator defaults = DRC's latest values and its historical growth
      derive(PANEL);
      const b = calc.simBase(PANEL);
      if (b) { DEF.sg = b.g_hist; DEF.sge = r1(b.gge); DEF.shs = r1(b.hs); DEF.sy = b.year + 2 <= HORIZON ? HORIZON : 2035; }
    }
    await loadOutcomes();
    state = readState();
    const banner = $('#banner');
    if (data.source === 'preview') {
      banner.hidden = false; banner.className = 'banner preview';
      banner.textContent = `Preview of “${META.label}” (${META.status}). Only team members can see this. `;
      const a = document.createElement('a'); a.href = location.pathname; a.textContent = 'Back to the published version'; banner.appendChild(a);
    } else if (data.notice) { banner.hidden = false; banner.className = 'banner warn'; banner.textContent = data.notice + ' Showing the published version instead.'; state.preview = ''; }
    const sel = $('#f-country');
    [...new Map(PANEL.filter((r) => r.code !== 'COD').map((r) => [r.code, r.location]))].sort((a, b) => a[1].localeCompare(b[1]))
      .forEach(([c, n]) => sel.appendChild(new Option(n, c)));
    if (state.country && !PANEL.some((r) => r.code === state.country)) state.country = '';
    const when = META.published_at ? new Date(META.published_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : (META.built || '—');
    bind('release', META.release || 'WHO GHED');
    bind('built', when);
    bind('source', data.source === 'live' ? 'database, published' : data.source === 'preview' ? 'database, draft preview' : 'static copy, updated');
    $('#loading').hidden = true; $('#content').hidden = false;
    bindControls();
    update();
  }

  // Expose calculations for tests (no effect on the page).
  window.DHIE = { calc, DEF, Y, TARGETS, derive, setOutcomes: (m) => { OUTC = m; }, OUT };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
