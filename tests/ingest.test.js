// Tests for the upload processor (assets/ingest-core.js): node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const root = new URL('../public/', import.meta.url);
const ctx = { TextDecoder, console, Math, Set, Map, Object, Number, String, Array, RegExp, Error, JSON };
ctx.globalThis = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('assets/ingest-core.js', root), 'utf8'), ctx);
const { ingestPanelCSV, validate } = ctx.GHED;
const csv = fs.readFileSync(new URL('data/drc_peers_panel.csv', root), 'utf8');

test('panel CSV round-trips with all columns', () => {
  const { rows, meta } = ingestPanelCSV(csv);
  assert.equal(rows.length, 564);
  assert.equal(meta.countries, 41);
  assert.equal(meta.first_year, 2010);
  assert.ok(rows.every((r) => /^[A-Z]{3}$/.test(r.code)));
});

test('legacy *_usd2023_pc column names are accepted', () => {
  const legacy = csv.replace('che_pc_const', 'che_usd2023_pc').replace('gghed_pc_const', 'gghed_usd2023_pc').replace('gdp_pc_const', 'gdp_usd2023_pc');
  const { rows, meta } = ingestPanelCSV(legacy);
  assert.equal(meta.constant_year, 2023);
  assert.ok(rows[0].gghed_pc_const > 0);
});

test('validation passes on the shipped data', () => {
  const { rows, meta } = ingestPanelCSV(csv);
  assert.equal(validate(rows, meta, null).status, 'pass');
});

test('validation fails without DRC and warns on broken shares', () => {
  const { rows, meta } = ingestPanelCSV(csv);
  assert.equal(validate(rows.filter((r) => r.code !== 'COD'), meta, null).status, 'fail');
  const broken = rows.map((r, i) => i === 0 ? Object.assign({}, r, { gghed_che: 90 }) : r);
  assert.equal(validate(broken, meta, null).status, 'warn');
});

test('missing columns are rejected with a clear message', () => {
  assert.throws(() => ingestPanelCSV('code,year\nCOD,2020'), /missing columns/);
});

test('GHO reader keeps national totals and rejects breakdown-only files', () => {
  const codes = new Set(['COD', 'KEN']);
  const head = 'IndicatorCode,Indicator,SpatialDimValueCode,Period,FactValueNumeric,FactValueNumericLow,FactValueNumericHigh,Dim1\n';
  const ok = ctx.GHED.ingestGHO(head + 'WHOSIS_000004,x,COD,2023,228,183,278,Both sexes\nWHOSIS_000004,x,COD,2023,250,,,Male\nWHOSIS_000004,x,KEN,2023,200,,,Both sexes\nWHOSIS_000004,x,COD,2030,100,,,Both sexes\n', codes, 2023);
  assert.equal(ok.indicators[0].key, 'adult_mort');
  assert.equal(ok.indicators[0].rows.length, 2);
  assert.equal(ok.indicators[0].drc_latest.value, 228);
  assert.throws(() => ctx.GHED.ingestGHO(head + 'FINPROTECTION_CATA_TOT_10_POP,x,COD,2012,5,,,Adults only\nFINPROTECTION_CATA_TOT_10_POP,x,COD,2012,6,,,Multigenerational\n', codes, 2023), /no national total/);
  assert.throws(() => ctx.GHED.ingestGHO(head, codes, 2023), /no data rows/);
});
