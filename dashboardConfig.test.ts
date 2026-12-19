import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyConfig,
  parseDashboardConfigText,
  serializeDashboardConfig,
  validateDashboardConfig,
  findSecretProblems,
  type DashboardConfigV1,
} from '../src/custom/dashboardConfig';

function sample(): DashboardConfigV1 {
  const c = createEmptyConfig('Test dashboard');
  c.source = { type: 'local-file', fileName: 'data.xlsx', sheet: 'Sheet1' };
  c.charts = [
    { chartId: 'chart_a', kind: 'dimension', column: 'Gender', title: { ar: 'الجنس', en: 'Gender' }, chartType: 'donut', visible: true, fullWidth: false },
    // the same field used a second time must be accepted
    { chartId: 'chart_b', kind: 'dimension', column: 'Gender', title: { ar: '', en: 'Gender bars' }, chartType: 'bar', visible: true, fullWidth: true },
    { chartId: 'chart_c', kind: 'group', columns: ['Dry Food', 'First Aid'], title: { ar: '', en: 'Services' }, chartType: 'column', visible: true, fullWidth: false },
  ];
  c.kpis = [{ kpiId: 'kpi_1', column: 'Beneficiaries', operation: 'sum', label: { ar: '', en: 'Total' }, target: 500 }];
  c.filters.dateFrom = '2026-01-01';
  c.filters.dateTo = '2026-06-30';
  c.dateColumn = 'Date';
  return c;
}

test('round-trip: a valid configuration serializes and validates again', () => {
  const text = serializeDashboardConfig(sample());
  const result = parseDashboardConfigText(text);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.value.charts.length, 3);
    assert.equal(result.value.charts[1].column, 'Gender', 'same field may be charted twice');
    assert.equal(result.value.kpis[0].target, 500);
  }
});

test('secret-looking keys anywhere in the file are rejected', () => {
  const bad = JSON.parse(serializeDashboardConfig(sample()));
  bad.source.apiToken = 'abc123';
  const r = validateDashboardConfig(bad);
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.errors[0], /SECRET_FIELDS/);
});

test('nested password fields are found', () => {
  const hits = findSecretProblems({ a: { b: [{ password: 'x' }] } });
  assert.ok(hits.some((h) => h.includes('password')));
});

test('URLs with embedded credentials or key query params are rejected', () => {
  const bad1 = JSON.parse(serializeDashboardConfig(sample()));
  bad1.source.fileName = 'https://user:pass@example.com/file.xlsx';
  assert.equal(validateDashboardConfig(bad1).ok, false);
  const bad2 = JSON.parse(serializeDashboardConfig(sample()));
  bad2.source.fileName = 'https://example.com/file.xlsx?token=zzz';
  assert.equal(validateDashboardConfig(bad2).ok, false);
});

test('serializing a configuration that carries a credential throws', () => {
  const cfg = { ...sample(), apiToken: 'secret-value' } as unknown as DashboardConfigV1;
  assert.throws(() => serializeDashboardConfig(cfg));
});

test('unsupported or missing schema version is refused with a clear code', () => {
  const v2 = { ...JSON.parse(serializeDashboardConfig(sample())), schemaVersion: 2 };
  const r2 = validateDashboardConfig(v2);
  assert.equal(r2.ok, false);
  if (!r2.ok) assert.equal(r2.errors[0], 'UNSUPPORTED_VERSION:2');
  const none = JSON.parse(serializeDashboardConfig(sample()));
  delete none.schemaVersion;
  const r0 = validateDashboardConfig(none);
  assert.equal(r0.ok, false);
  if (!r0.ok) assert.equal(r0.errors[0], 'MISSING_SCHEMA_VERSION');
});

test('invalid JSON, non-object and oversized input are refused', () => {
  assert.equal(parseDashboardConfigText('{not json').ok, false);
  assert.equal(validateDashboardConfig([]).ok, false);
  assert.equal(parseDashboardConfigText('x'.repeat(3 * 1024 * 1024)).ok, false);
});

test('duplicate chart IDs and unknown chart kinds are errors', () => {
  const data = JSON.parse(serializeDashboardConfig(sample()));
  data.charts[1].chartId = 'chart_a';
  data.charts[2].kind = 'mystery';
  const r = validateDashboardConfig(data);
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.ok(r.errors.some((e) => e.startsWith('CHART_1_INVALID_OR_DUPLICATE_ID')));
    assert.ok(r.errors.some((e) => e.startsWith('CHART_2_UNKNOWN_KIND')));
  }
});

test('reversed date range is an error; unknown fields are dropped, not kept', () => {
  const data = JSON.parse(serializeDashboardConfig(sample()));
  data.filters.dateFrom = '2026-12-01';
  assert.equal(validateDashboardConfig(data).ok, false);

  const extra = JSON.parse(serializeDashboardConfig(sample()));
  extra.randomField = 'ignored';
  const ok = validateDashboardConfig(extra);
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal('randomField' in ok.value, false);
});

test('chart type falls back to column when unknown, and kpi targets must be numbers', () => {
  const data = JSON.parse(serializeDashboardConfig(sample()));
  data.charts[0].chartType = 'pie3d';
  data.kpis[0].target = 'many';
  const r = validateDashboardConfig(data);
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.value.charts[0].chartType, 'column');
    assert.equal(r.value.kpis[0].target, null);
  }
});
