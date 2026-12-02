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
  const DEF = { group: 'lic', ind: 'gghed_pc_const', years: 'all', win: '2019-2023', country: '', preview: '' };
  const ALLOWED = {
    group: ['lic', 'eac', 'sadc', 'eccas', 'fcs'],
    ind: ['gghed_pc_const', 'che_pc_const', 'che_gdp', 'gghed_gge', 'gghed_che', 'oops_che', 'ext_che'],
    years: ['all', 'doc']
  };
  const LEGACY_IND = { gghed_usd2023_pc: 'gghed_pc_const', che_usd2023_pc: 'che_pc_const' }; // links made before v2
  const GROUPS = { lic: 'low-income Africa', eac: 'EAC', sadc: 'SADC', eccas: 'ECCAS', fcs: 'fragile and conflict-affected' };
  const IND = [
    { key: 'gghed_pc_const', label: 'Government health spending per person (constant US$)', usd: true, better: 'up' },
    { key: 'che_pc_const', label: 'Health spending per person (constant US$)', usd: true, better: 'up' },
    { key: 'che_gdp', label: 'Health spending, % of GDP', better: 'up' },
    { key: 'gghed_gge', label: 'Health share of government spending (%)', better: 'up' },
    { key: 'gghed_che', label: 'Government share of health spending (%)', better: 'up' },
    { key: 'oops_che', label: 'Out-of-pocket share of health spending (%)', better: 'down' },
    { key: 'ext_che', label: 'External share of health spending (%)', better: null }
  ];
  const KEYS = IND.map((i) => i.key);
  const HEADLINE = 'gghed_pc_const';
  const setConstLabels = () => { for (const i of IND) if (i.usd) i.label = i.label.replace(/\((constant|\d{4}) US\$\)/, `(${Y.constant} US$)`); };

  // ---------- Helpers ----------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const num = (v) => (v == null || v === '') ? null : +v;
  const r1 = (v) => v == null || Number.isNaN(v) ? null : Math.round(v * 10) / 10;
  const med = (rows, k) => { const v = rows.map((r) => num(r[k])).filter((x) => x != null); return v.length ? d3.median(v) : null; };
  const q = (v, p) => v.length ? r1(d3.quantile(v, p)) : null;
  const ind = (k) => IND.find((i) => i.key === k) || IND[0];
  const fmt = (k, v) => v == null ? '—' : (ind(k).usd ? '$' + d3.format(',.1f')(v) : d3.format('.1f')(v) + '%');
  const fmtd = (k, v) => v == null ? '—' : (ind(k).usd ? (v < 0 ? '−$' : '+$') + d3.format(',.1f')(Math.abs(v)) : (v < 0 ? '−' : '+') + d3.format('.1f')(Math.abs(v)) + ' pts');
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
        out.push({ year: y, drc: drc ? r1(val(drc)) : null, cmp: cmp ? r1(val(cmp)) : null, p25: q(v, 0.25), median: q(v, 0.5), p75: q(v, 0.75), n: v.length });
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
    const vals = data.flatMap((d) => [d.drc, d.p25, d.p75, d.cmp]).filter((v) => v != null);
    const y = d3.scaleLinear([0, (d3.max(vals) || 1) * 1.08], [0, 0]).nice();
    const tf = ind(key).usd ? (v) => '$' + d3.format(',')(v) : (v) => v + '%';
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
    svg.append('path').datum(data.filter((d) => d.p25 != null && d.n >= 2)).attr('fill', C.peer).attr('opacity', 0.18)
      .attr('d', d3.area().x((d) => x(d.year)).y0((d) => y(d.p25)).y1((d) => y(d.p75)));
    const line = (f) => d3.line().defined((d) => d[f] != null).x((d) => x(d.year)).y((d) => y(d[f]));
    svg.append('path').datum(data).attr('d', line('median')).attr('fill', 'none').attr('stroke', C.peer).attr('stroke-width', 2);
    if (cname) {
      svg.append('path').datum(data).attr('d', line('cmp')).attr('fill', 'none').attr('stroke', C.cmp).attr('stroke-width', 2).attr('stroke-dasharray', '5 3');
      svg.append('g').selectAll('circle').data(data.filter((d) => d.cmp != null)).join('circle').attr('cx', (d) => x(d.year)).attr('cy', (d) => y(d.cmp)).attr('r', 3).attr('fill', C.cmp);
    }
    svg.append('path').datum(data).attr('d', line('drc')).attr('fill', 'none').attr('stroke', C.drc).attr('stroke-width', 2.5);
    svg.append('g').selectAll('circle').data(data.filter((d) => d.median != null)).join('circle').attr('cx', (d) => x(d.year)).attr('cy', (d) => y(d.median)).attr('r', 3)
      .attr('fill', (d) => d.n < 5 ? C.bg : C.peer).attr('stroke', C.peer).attr('stroke-width', 1.5);
    svg.append('g').selectAll('circle').data(data.filter((d) => d.drc != null)).join('circle').attr('cx', (d) => x(d.year)).attr('cy', (d) => y(d.drc)).attr('r', 3.5).attr('fill', C.drc);
    const guide = svg.append('line').attr('y1', m.t).attr('y2', H - m.b).attr('stroke', C.axis).attr('stroke-dasharray', '2 3').attr('opacity', 0);
    svg.append('rect').attr('x', m.l).attr('y', m.t).attr('width', W - m.l - m.r).attr('height', H - m.t - m.b).attr('fill', 'transparent')
      .on('pointermove', (ev) => {
        const yr = Math.round(x.invert(d3.pointer(ev)[0])), d = data.find((r) => r.year === yr); if (!d) return;
        guide.attr('x1', x(yr)).attr('x2', x(yr)).attr('opacity', 1);
        const lines = [['DRC', fmt(key, d.drc)]];
        if (cname) lines.push([cname, fmt(key, d.cmp)]);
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

  // ---------- App ----------
  let PANEL = [], META = {}, RESULTS = {};
  const bind = (name, txt) => $$(`[data-bind="${name}"]`).forEach((el) => { el.textContent = txt; });
  const cname = () => { if (!state.country) return ''; const r = PANEL.find((x) => x.code === state.country); return r ? r.location : ''; };

  function compute() {
    const p = state;
    const income = calc.income(PANEL, p);
    RESULTS = { series: calc.series(PANEL, p), snapshot: calc.snapshot(PANEL, p), ranking: calc.ranking(PANEL, p),
      income, income_fit: calc.incomeFit(income, p), mix: calc.mix(PANEL, p), change: calc.change(PANEL, p) };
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
  }

  function syncControls() {
    for (const k of ['group', 'ind', 'years', 'win', 'country']) { const el = $('#f-' + k); if (el && document.activeElement !== el) el.value = state[k]; }
  }

  function update() { writeState(); compute(); syncControls(); renderText(); renderCharts(); }

  function bindControls() {
    for (const k of ['group', 'ind', 'years', 'win', 'country']) {
      $('#f-' + k).addEventListener('change', (e) => { state[k] = e.target.value; update(); });
    }
    $('#f-reset').addEventListener('click', () => { state = Object.assign({}, DEF, { preview: state.preview }); update(); });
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
    const rows = id === 'panel' ? PANEL : id === 'income' ? RESULTS.income : RESULTS[id];
    const data = id === 'income_fit' ? [RESULTS.income_fit] : rows;
    const name = id === 'panel' ? 'drc_peers_panel.csv'
      : ['drc', id, p.group, ['snapshot', 'change', 'mix'].includes(id) ? '' : p.ind, ['series', 'change'].includes(id) ? '' : p.win, p.country, p.years === 'doc' ? 'documented' : ''].filter(Boolean).join('_') + '.csv';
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
  window.DHIE = { calc, DEF, Y };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
