/** Likely amounts a customer hands over: the exact total, then the next round sums of banknotes. */
export function cashSuggestions(total: number): number[] {
  if (total <= 0) return [];
  const rounded = [1_000, 5_000, 10_000, 20_000, 50_000].map((note) => Math.ceil(total / note) * note);
  return [...new Set([total, ...rounded])].sort((a, b) => a - b).slice(0, 4);
}

/** "20,000" / "20 000₮" → 20000; null when empty; NaN when it isn't a whole amount. */
export function parseAmount(text: string): number | null {
  const digits = text.replace(/[\s,₮]/g, '');
  if (!digits) return null;
  return /^\d+$/.test(digits) ? Number(digits) : NaN;
}
