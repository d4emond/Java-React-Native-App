import type { ReportResult } from './db/reports.impl';

// Chart data for the dashboard and reports. Pure functions, tested in tests/ui.test.ts.

export type ChartPoint = { key: string; value: number };

/** Clean axis from zero: a round maximum and three ticks (0, half, max). */
export function niceScale(max: number): { max: number; ticks: number[] } {
  if (!(max > 0)) return { max: 1, ticks: [0] };
  const power = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 4, 5, 6, 8, 10].find((s) => s * power >= max)! * power;
  const top = max <= 2 ? 2 : step;
  return { max: top, ticks: [0, top / 2, top] };
}

/** Axis ticks: in full below 10,000, compact on an axis that reaches it (20K, 1.5M). */
export function axisLabel(value: number, axisMax: number) {
  if (value === 0 || axisMax < 10_000) return value.toLocaleString('en-US');
  if (axisMax >= 1_000_000) return `${Math.round(value / 100_000) / 10}M`;
  return `${Math.round(value / 100) / 10}K`;
}

/** Percentage change against an earlier period, or null when there is nothing to compare with. */
export function percentChange(current: number, previous: number) {
  return previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;
}

const DAY = 86_400_000;
const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);

/**
 * Spreads daily rows over the whole range, so days without a sale show as gaps instead of vanishing.
 * Up to 31 days: one column a day; up to 92: one a week; longer: one a month ("YYYY-MM").
 */
export function timeBuckets(rows: ChartPoint[], from: string, to: string): { unit: 'day' | 'week' | 'month'; points: ChartPoint[] } {
  const start = utc(from);
  const days = Math.round((utc(to) - start) / DAY) + 1;
  const unit = days <= 31 ? 'day' : days <= 92 ? 'week' : 'month';
  const bucket = (time: number) =>
    unit === 'month' ? iso(time).slice(0, 7) : unit === 'week' ? iso(start + Math.floor((time - start) / (7 * DAY)) * 7 * DAY) : iso(time);
  const totals = new Map<string, number>();
  for (let i = 0; i < days; i++) totals.set(bucket(start + i * DAY), 0);
  for (const row of rows) {
    const key = bucket(utc(row.key));
    if (totals.has(key)) totals.set(key, totals.get(key)! + row.value);
  }
  return { unit, points: [...totals].map(([key, value]) => ({ key, value })) };
}

type ChartDef = { kind: 'time' | 'rank'; label: string; value: string; money: boolean };

/** Reports that read better with a chart above the table, and the column each one draws. */
const CHARTS: Record<string, ChartDef> = {
  'sales-daily': { kind: 'time', label: 'date', value: 'net', money: true },
  profit: { kind: 'time', label: 'date', value: 'gross_profit', money: true },
  'best-sellers': { kind: 'rank', label: 'medicine', value: 'units', money: false },
  'sales-category': { kind: 'rank', label: 'category', value: 'revenue', money: true },
  valuation: { kind: 'rank', label: 'category', value: 'at_cost', money: true },
  customers: { kind: 'rank', label: 'customer', value: 'spent', money: true },
};

export type ReportChart = ChartDef & { points: ChartPoint[]; unit?: 'day' | 'week' | 'month' };

export const RANK_LIMIT = 8;

/** The chart for a report result, or null when it has none (too few rows, or losses below zero). */
export function reportChart(id: string, result: ReportResult, range: { from: string; to: string }): ReportChart | null {
  const def = CHARTS[id];
  if (!def) return null;
  const labelAt = result.columns.indexOf(def.label);
  const valueAt = result.columns.indexOf(def.value);
  if (labelAt < 0 || valueAt < 0) return null;
  const rows = result.rows.map((row) => ({ key: String(row[labelAt] ?? '—'), value: Number(row[valueAt] ?? 0) }));
  if (rows.length === 0 || rows.some((row) => !(row.value >= 0))) return null;
  if (def.kind === 'time') {
    const { unit, points } = timeBuckets(rows, range.from, range.to);
    return points.length > 1 ? { ...def, unit, points } : null;
  }
  return rows.length > 1 ? { ...def, points: rows.sort((a, b) => b.value - a.value).slice(0, RANK_LIMIT) } : null;
}
