/** Small formatting helpers shared by UI and experiment export. */

export function fixed(value: number, digits = 2): string {
  return Number.isFinite(value) ? value.toFixed(digits) : '0.00';
}

export function percent(value: number): string {
  return `${Math.round(clamp01(value) * 100)}%`;
}

export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function roundMetric(value: number): number {
  return Math.round(value * 1000) / 1000;
}
