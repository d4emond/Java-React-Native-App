// Pure helpers behind the charts and the cash calculator.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { cashSuggestions, parseAmount } from '../src/cash';
import { axisLabel, niceScale, percentChange, reportChart, timeBuckets } from '../src/charts';

describe('chart scales', () => {
  test('the axis starts at zero, ends on a round number and covers the data', () => {
    for (const max of [1, 3, 9, 35_400, 47_400, 99_999, 1_234_567]) {
      const scale = niceScale(max);
      assert.ok(scale.max >= max, `${scale.max} covers ${max}`);
      assert.equal(scale.ticks[0], 0);
      assert.equal(scale.ticks.at(-1), scale.max);
    }
    assert.equal(niceScale(35_400).max, 40_000);
    assert.deepEqual(niceScale(0).ticks, [0]);
  });

  test('ticks are compact only on long axes', () => {
    assert.equal(axisLabel(2_000, 4_000), '2,000');
    assert.equal(axisLabel(20_000, 40_000), '20K');
    assert.equal(axisLabel(1_500_000, 3_000_000), '1.5M');
  });

  test('change needs an earlier period to compare with', () => {
    assert.equal(percentChange(150, 100), 50);
    assert.equal(percentChange(50, 100), -50);
    assert.equal(percentChange(50, 0), null);
  });
});

describe('sales over time', () => {
  test('days without a sale are kept as zero', () => {
    const { unit, points } = timeBuckets([{ key: '2026-12-03', value: 10 }], '2026-12-01', '2026-12-04');
    assert.equal(unit, 'day');
    assert.deepEqual(points.map((p) => p.value), [0, 0, 10, 0]);
  });

  test('longer ranges are grouped by week and month without losing value', () => {
    const rows = [{ key: '2026-10-05', value: 5 }, { key: '2026-11-20', value: 7 }, { key: '2026-12-29', value: 9 }];
    const weeks = timeBuckets(rows, '2026-10-01', '2026-12-29');
    assert.equal(weeks.unit, 'week');
    assert.equal(weeks.points.length, 13);
    const months = timeBuckets(rows, '2025-12-31', '2026-12-29');
    assert.equal(months.unit, 'month');
    assert.equal(months.points.at(-1)?.key, '2026-12');
    for (const { points } of [weeks, months]) assert.equal(points.reduce((s, p) => s + p.value, 0), 21);
  });
});

describe('report charts', () => {
  const range = { from: '2026-12-01', to: '2026-12-02' };

  test('ranks from the largest and leaves reports without a chart alone', () => {
    const chart = reportChart('sales-category', { columns: ['category', 'units', 'revenue'], rows: [['A', 1, 100], ['B', 9, 300]] }, range);
    assert.deepEqual(chart?.points.map((p) => p.key), ['B', 'A']);
    assert.equal(reportChart('movements', { columns: ['date'], rows: [['2026-12-01']] }, range), null);
  });

  test('no chart for an empty result or a loss below zero', () => {
    assert.equal(reportChart('profit', { columns: [], rows: [] }, range), null);
    assert.equal(reportChart('profit', { columns: ['date', 'gross_profit'], rows: [['2026-12-01', -50]] }, range), null);
  });
});

describe('cash at the counter', () => {
  test('suggests the exact total and round amounts that cover it', () => {
    assert.deepEqual(cashSuggestions(17_400), [17_400, 18_000, 20_000, 50_000]);
    assert.deepEqual(cashSuggestions(20_000), [20_000, 50_000]);
    assert.deepEqual(cashSuggestions(0), []);
  });

  test('reads amounts the way people type them', () => {
    assert.equal(parseAmount('20,000₮'), 20_000);
    assert.equal(parseAmount('20 000'), 20_000);
    assert.equal(parseAmount(' '), null);
    assert.ok(Number.isNaN(parseAmount('12.5')));
  });
});
