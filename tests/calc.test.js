// Unit tests for the app's calculations: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as d3 from 'd3';

const root = new URL('../public/', import.meta.url);
const panel = d3.csvParse(fs.readFileSync(new URL('data/drc_peers_panel.csv', root), 'utf8'));

// Load app.js with a minimal browser stub; it exposes window.DHIE.calc
const stubDoc = { readyState: 'loading', addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; } };
const ctx = { d3, document: stubDoc, localStorage: { getItem() { return null; } }, fetch: undefined, location: { search: '', pathname: '/', hash: '' }, history: { replaceState() {} }, console, URLSearchParams, Math, Number, String, Object, Array, Map, Set };
ctx.window = ctx;
vm.createContext(ctx);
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
