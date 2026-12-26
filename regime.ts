/*
 * PIT STRATEGY · what kind of market is this?
 * The regime is decided from the recent 1‑minute candles.
 *  - "trending"  : price is consistently above the 20‑period EMA and the EMA is rising.
 *  - "ranging"   : price stays close to the EMA (within 2 %) and the EMA is flat.
 *  - "volatile"  : the price swings more than 4 % in the last 20 candles.
 *  - "unknown"   : not enough data.
 */
import type { Snapshot } from "./racer.js";

export type Regime = "trending" | "ranging" | "volatile" | "unknown";

/** simple exponential moving average over the last n candles */
function ema(candles: number[], period: number): number {
  if (candles.length < period) return NaN;
  const k = 2 / (period + 1);
  let emaPrev = candles.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (let i = period; i < candles.length; i++) {
    emaPrev = candles[i] * k + emaPrev * (1 - k);
  }
  return emaPrev;
}

export function regimeOf(snap: Snapshot): Regime {
  const closes = snap.candles.map(c => c.c);
  if (closes.length < 20) return "unknown";

  const ema20 = ema(closes, 20);
  if (isNaN(ema20)) return "unknown";

  const price = closes[closes.length - 1];
  const priceDiff = price - ema20;
  const emaSlope = closes[closes.length - 1] - closes[closes.length - 20];

  // volatility: if price moved more than 4 % in the last 20 candles
  const max = Math.max(...closes.slice(-20));
  const min = Math.min(...closes.slice(-20));
  if ((max - min) / min > 0.04) return "volatile";

  // trending: price above EMA and EMA rising
  if (priceDiff > 0 && emaSlope > 0) return "trending";

  // ranging: price close to EMA (within 2 %) and EMA flat
  if (Math.abs(priceDiff) / ema20 < 0.02 && Math.abs(emaSlope) < 0.001) return "ranging";

  return "unknown";
}
