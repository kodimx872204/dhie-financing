// Unit tests for the app's calculations: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as d3 from 'd3';

const root = new URL('../public/', import.meta.url);
const panel = d3.csvParse(fs.readFileSync(new URL('data/drc_peers_panel.csv', root), 'utf8'));

// Load app.js with a minimal browser stub; it exposes window.DHIE.calc
const stubDoc = { documentElement: {}, readyState: 'loading', addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; } };
const ctx = { d3, navigator: { language: 'en' }, document: stubDoc, localStorage: { getItem() { return null; } }, fetch: undefined, location: { search: '', pathname: '/', hash: '' }, history: { replaceState() {} }, console, URLSearchParams, Math, Number, String, Object, Array, Map, Set };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('assets/i18n.js', root), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(new URL('assets/app.js', root), 'utf8'), ctx);
const { calc, DEF } = ctx.DHIE;
const P = (o = {}) => Object.assign({}, DEF, o);

test('panel has 41 countries, 2010-2023', () => {
  assert.equal(new Set(panel.map((r) => r.code)).size, 41);
  const years = panel.map((r) => +r.year);
  assert.equal(Math.min(...years), 2010);
  assert.equal(Math.max(...years), 2023);
});

test('financing shares add to 100 (GGHE-D + PVT-D + EXT)', () => {
  for (const r of panel) {
    const s = +r.gghed_che + +r.pvtd_che + +r.ext_che;
    assert.ok(Math.abs(s - 100) < 0.05, `${r.code} ${r.year}: ${s}`);
  }
});

test('default headline: DRC vs low-income Africa, 2019-2023', () => {
  const s = calc.snapshot(panel, P()).find((r) => r.indicator === 'gghed_pc_const');
  assert.equal(s.drc, 3.7);
  assert.equal(s.median, 8.8);
  assert.equal(s.rank, 19);
  assert.equal(s.of, 20);
  assert.ok(s.gap_musd > 400 && s.gap_musd < 700);
});

test('series covers 14 years and excludes DRC from peers', () => {
  const s = calc.series(panel, P());
  assert.equal(s.length, 14);
  const lic = new Set(panel.filter((r) => +r.lic === 1 && r.code !== 'COD').map((r) => r.code));
  assert.ok(s.every((d) => d.n <= lic.size));
});

test('comparison country appears in ranking with role cmp', () => {
  const r = calc.ranking(panel, P({ country: 'KEN' }));
  assert.equal(r.find((d) => d.code === 'KEN').role, 'cmp');
  assert.equal(r.find((d) => d.code === 'COD').role, 'drc');
});

test('financing mix rows add to ~100%', () => {
  for (const row of calc.mix(panel, P({ country: 'RWA', group: 'eac' }))) {
    const t = row.government + row.oop + row.other_private + row.external;
    assert.ok(Math.abs(t - 100) < 0.5, `${row.entity}: ${t}`);
  }
});

test('income fit returns an expected value for DRC', () => {
  const inc = calc.income(panel, P());
  const f = calc.incomeFit(inc, P());
  assert.ok(f && f.expected > 0 && f.slope > 0);
});

test('documented-only filter never adds rows', () => {
  const all = calc.series(panel, P()), doc = calc.series(panel, P({ years: 'doc' }));
  all.forEach((d, i) => assert.ok(doc[i].n <= d.n));
});

// ---------- Phase 2: targets, trajectories, simulator, findings ----------
const { derive, TARGETS } = ctx.DHIE;
derive(panel);
const snap = () => calc.snapshot(panel, P());

test('derived indicators reproduce the GHED identity', () => {
  const r = panel.find((x) => x.code === 'COD' && +x.year === 2023);
  assert.ok(Math.abs(r.gghed_gdp - 0.69) < 0.01, String(r.gghed_gdp));
  // GDP pc x govt spending share x health share = govt health spending per person
  const implied = +r.gdp_pc_const * r.gge_gdp / 100 * +r.gghed_gge / 100;
  assert.ok(Math.abs(implied / +r.gghed_pc_const - 1) < 0.01);
});

test('targets: Abuja 15% is off track for DRC, with a trajectory', () => {
  const rows = calc.targets(panel, P(), snap());
  const abuja = rows.find((r) => r.indicator === 'gghed_gge' && r.kind === 'target');
  assert.equal(abuja.benchmark_value, TARGETS.gghed_gge.value);
  assert.equal(abuja.latest_year, 2023);
  assert.ok(['off_track', 'stalled', 'worsening'].includes(abuja.status));
  assert.ok(rows.some((r) => r.kind === 'peer'));
});

test('simulator: current policy follows the baseline; Abuja scales spending by 15/current share', () => {
  const b = calc.simBase(panel);
  const base = calc.simulate(panel, P({ sg: b.g_hist, sge: b.gge, shs: b.hs, sy: 2030 }), 8.8);
  assert.ok(Math.abs(base.atT.scenario_pc - base.atT.baseline_pc) < 0.11);
  const ab = calc.simulate(panel, P({ sg: b.g_hist, sge: b.gge, shs: 15, sy: 2030 }), 8.8);
  assert.ok(Math.abs(ab.atT.scenario_pc / ab.atT.baseline_pc - 15 / b.hs) < 0.02);
  assert.ok(ab.extra_musd > 0 && ab.reach != null && ab.reach <= 2030);
});

test('findings are generated with evidence and a question; actions stay out of the public text', () => {
  const R = { snapshot: snap() };
  R.targets = calc.targets(panel, P(), R.snapshot);
  R.sim = calc.simulate(panel, P({ sg: 1.3, sge: 17.2, shs: 4, sy: 2030 }), 8.8);
  R.income_fit_gghed = calc.incomeFit(calc.income(panel, P()), P());
  const f = calc.findings(R, P());
  assert.ok(f.length >= 3);
  assert.ok(f.every((x) => x.title && x.evidence && x.question && /\?$/.test(x.question) && x.action_key));
  assert.ok(f.every((x) => !('action' in x)));
  assert.equal(f[0].level, 'high');
  const D = ctx.I18N.dict;
  assert.deepEqual(Object.keys(D.en).filter((k) => /^fd\..*\.a(Ok|Low)?$/.test(k)), [], 'suggested actions are not shipped in the public dictionary');
});

// ---------- Outcomes ----------
const outCsv = d3.csvParse(fs.readFileSync(new URL('data/outcomes.csv', root), 'utf8'));
const OUTC = new Map();
for (const r of outCsv) {
  if (!OUTC.has(r.indicator)) OUTC.set(r.indicator, new Map());
  const m = OUTC.get(r.indicator); if (!m.has(r.code)) m.set(r.code, []);
  m.get(r.code).push({ year: +r.year, value: +r.value });
}
for (const m of OUTC.values()) for (const l of m.values()) l.sort((a, b) => a.year - b.year);
ctx.DHIE.setOutcomes(OUTC);
// as the app does on load: annual outcome values on the panel rows
for (const r of panel) for (const [k, m] of OUTC) { const l = m.get(r.code); const v = l && l.find((d) => d.year === +r.year); r[k] = v ? v.value : null; }

test('outcomes: UHC and maternal mortality scorecard for DRC', () => {
  const rows = calc.outcomes(panel, P());
  const uhc = rows.find((r) => r.indicator === 'uhc_sci'), mmr = rows.find((r) => r.indicator === 'mmr');
  assert.ok(uhc.drc >= 39 && uhc.drc <= 42, String(uhc.drc));
  assert.ok(mmr.drc > 400 && mmr.drc < 520, String(mmr.drc));
  assert.ok(mmr.median < mmr.drc);
  assert.equal(mmr.target, 70);
});

test('outcomes: sparse catastrophic spending uses the latest survey', () => {
  const c = calc.outcomes(panel, P()).find((r) => r.indicator === 'cata25');
  assert.equal(c.drc_year, 2012);
  assert.equal(c.drc, 0.61);
});

test('outcome vs spending scatter has a fit and DRC', () => {
  const sc = calc.outcomeScatter(panel, P(), 'uhc_sci');
  assert.ok(sc.rows.some((r) => r.code === 'COD'));
  assert.ok(sc.fit && sc.fit.slope > 0 && sc.fit.expected > 20);
  const m = calc.outcomeScatter(panel, P(), 'mmr');
  assert.ok(m.fit.slope < 0, 'more spending, lower maternal mortality');
});

test('under-5 mortality: DRC far above SDG 3.2 and peers, with a target row', () => {
  const u = calc.outcomes(panel, P()).find((r) => r.indicator === 'u5mr');
  assert.ok(u.drc > 85 && u.drc < 95, String(u.drc));
  assert.ok(u.median < u.drc && u.target === 25);
  const t = calc.targets(panel, P(), calc.snapshot(panel, P())).find((r) => r.indicator === 'u5mr');
  assert.ok(t && t.status !== 'met');
});

test('i18n: French labels, numbers and findings', () => {
  const I = ctx.I18N;
  I.setLang('fr');
  try {
    assert.equal(I.money(4.39, 1), '4,4\u00a0$');
    assert.equal(I.pct(38, 1), '38,0\u00a0%');
    assert.equal(I.num(1234.5, 1), '1\u202f234,5');
    assert.match(I.t('ind.gghed_gge'), /Part de la santé/);
    assert.equal(I.country('COD', 'Democratic Republic of the Congo'), 'République démocratique du Congo');
    const R = { snapshot: snap() };
    R.targets = calc.targets(panel, P(), R.snapshot);
    R.sim = calc.simulate(panel, P({ sg: 1.3, sge: 17.2, shs: 4, sy: 2030 }), 8.8);
    const f = calc.findings(R, P());
    assert.match(f[0].title, /santé/);
    assert.ok(!/\{\w+\}/.test(f.map((x) => x.evidence + x.question).join(' ')), 'no unfilled placeholders');
  } finally { I.setLang('en'); }
});

test('i18n: every English key has a French translation', () => {
  const D = ctx.I18N.dict;
  const missing = Object.keys(D.en).filter((k) => !(k in D.fr));
  assert.deepEqual(missing, []);
});

test('national commitments are tracked with their own horizons', () => {
  const pn = panel.map((r) => Object.assign({}, r));
  for (const r of pn) for (const [k, m] of OUTC) { const l = m.get(r.code); const v = l && l.find((d) => d.year === +r.year); r[k] = v ? v.value : null; }
  const R = calc.targets(pn, P(), snap());
  const nat = R.filter((r) => r.kind === 'national');
  const by = Object.fromEntries(nat.map((r) => [r.commitment, r]));
  assert.ok(by.csu_uhc && by.csu_uhc.benchmark_value === 60 && by.csu_uhc.by === 2030);
  assert.ok(by.csu_mmr && Math.abs(by.csu_mmr.benchmark_value - 492.9 / 2) < 0.1);
  assert.ok(by.pnds_cdr && by.pnds_cdr.by === 2033);
  assert.equal(R[0].kind, 'national');
});
