import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  achievementPercent,
  applyTableFilters,
  computeKpi,
  countByColumn,
  displayValue,
  flattenRecord,
  MISSING_KEY,
  profileColumns,
  sumBinaryColumns,
  toBinary,
  toIsoDate,
  toNumber,
  type TableRecord,
} from '../src/custom/tableEngine';

const rows: TableRecord[] = [
  { Gender: 'Male', Age: 25, Yes: 'Yes', Date: '2026-03-05', Dry_Food: 1, Name: 'A' },
  { Gender: 'Female', Age: '31', Yes: 'لا', Date: '05/03/2026', Dry_Food: 0, Name: 'B' },
  { Gender: '', Age: '', Yes: '', Date: 'not a date', Dry_Food: '', Name: 'A' },
  { Gender: 'Female', Age: 'n/a', Yes: 'نعم', Date: '2026-04-10', Dry_Food: 1, Name: 'C' },
];

test('binary normalization: yes/no in English and Arabic, numeric 1/0, unknown stays unknown', () => {
  assert.equal(toBinary('Yes'), 1);
  assert.equal(toBinary('نعم'), 1);
  assert.equal(toBinary('لا'), 0);
  assert.equal(toBinary(1), 1);
  assert.equal(toBinary(0), 0);
  assert.equal(toBinary(''), null, 'empty must never become zero');
  assert.equal(toBinary('maybe'), null);
});

test('dates: ISO, day-first text, invalid calendar dates and Excel serials', () => {
  assert.equal(toIsoDate('2026-03-05'), '2026-03-05');
  assert.equal(toIsoDate('05/03/2026'), '2026-03-05', 'day first, as used in the region');
  assert.equal(toIsoDate('31/02/2026'), null, 'impossible date rejected');
  assert.equal(toIsoDate('not a date'), null);
  assert.equal(toIsoDate(46000), '2025-12-09');
  assert.equal(toIsoDate(''), null);
});

test('numbers: commas tolerated, text and blanks are not numbers', () => {
  assert.equal(toNumber('1,250'), 1250);
  assert.equal(toNumber('n/a'), null);
  assert.equal(toNumber(''), null);
});

test('missing values are their own bucket and totals reconcile with row count', () => {
  const data = countByColumn(rows, 'Gender', false);
  const total = data.reduce((s, d) => s + d.count, 0);
  assert.equal(total, rows.length);
  const missing = data.find((d) => d.key === MISSING_KEY);
  assert.equal(missing?.count, 1);
  assert.equal(data.find((d) => d.key === 'Female')?.count, 2);
});

test('group counts only count 1/Yes answers; blanks are not counted as No', () => {
  const data = sumBinaryColumns(rows, ['Dry_Food']);
  assert.equal(data[0].count, 2);
  assert.equal(data[0].percent, 50);
});

test('filters: equality and date range, and unreadable dates are reported not silently dropped', () => {
  const r = applyTableFilters(rows, {
    dateColumn: 'Date',
    dateFrom: '2026-03-01',
    dateTo: '2026-04-30',
    equals: {},
  });
  assert.equal(r.rows.length, 3);
  assert.equal(r.excludedInvalidDate, 1);

  const eq = applyTableFilters(rows, { dateColumn: null, dateFrom: '', dateTo: '', equals: { Gender: 'Female' } });
  assert.equal(eq.rows.length, 2);
});

test('KPIs: count ignores blanks, sum skips and reports non-numeric values', () => {
  assert.equal(computeKpi(rows, 'Name', 'count').value, 4);
  assert.equal(computeKpi(rows, 'Name', 'uniqueCount').value, 3);
  const sum = computeKpi(rows, 'Age', 'sum');
  assert.equal(sum.value, 56);
  assert.equal(sum.skipped, 1, 'n/a is skipped and reported');
  assert.equal(computeKpi(rows.slice(2, 3), 'Age', 'average').value, null, 'no numeric values gives null');
});

test('achievement is null for zero or missing targets (never a fake percentage)', () => {
  assert.equal(achievementPercent(50, 0), null);
  assert.equal(achievementPercent(50, null), null);
  assert.equal(achievementPercent(50, 200), 25);
});

test('column profile detects types and counts filled cells', () => {
  const profile = profileColumns(rows);
  const byName = Object.fromEntries(profile.map((p) => [p.name, p]));
  assert.equal(byName.Yes.kind, 'text', 'mixed yes/no words with unknowns are text unless all are binary');
  assert.equal(byName.Dry_Food.kind, 'binary');
  assert.equal(byName.Age.kind, 'text');
  assert.equal(byName.Gender.nonEmpty, 3);
  assert.equal(profile.find((p) => p.name === 'Date')?.kind, 'text');
});

test('nested objects are flattened with dot names; arrays become text', () => {
  const flat = flattenRecord({ a: { b: 1 }, tags: ['x', 'y'] });
  assert.equal(flat['a.b'], 1);
  assert.equal(flat.tags, 'x, y');
});

test('display keys are stable for numbers and blanks', () => {
  assert.equal(displayValue(3), '3');
  assert.equal(displayValue('  '), MISSING_KEY);
});
