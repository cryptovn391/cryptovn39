/*
 * ENGINE · the signal: what makes your racer move.
 * Implements the member's design: 20‑period EMA trend, 5‑period RSI filter, and uses the current regime.
 * Added a simple volume filter: we only signal when the latest candle's volume is higher than the average of the previous 5 candles.
 * This addresses the backtest finding that many false entries occurred on low‑volume candles.
 */
import type { Snapshot } from "./racer.js";
import type { Regime } from "./regime.js";

export type Signal = { bias: "long" | "short" | "flat"; strength: number; reason: string };

/** simple exponential moving average */
function ema(values: number[], period: number): number {
  const k = 2 / (period + 1);
  let emaPrev = values[0];
  for (let i = 1; i < values.length; i++) {
    emaPrev = values[i] * k + emaPrev * (1 - k);
  }
  return emaPrev;
}

/** relative strength index, period = 5 */
function rsi(values: number[], period = 5): number {
  if (values.length < period + 1) return 50; // neutral if not enough data
  let gains = 0,
    losses = 0;
  for (let i = values.length - period; i < values.length; i++) {
    const change = values[i] - values[i - 1];
    if (change > 0) gains += change; else losses -= change; // losses as positive number
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

/** average of an array of numbers */
function avg(arr: number[]): number {
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

export function signal(snap: Snapshot, regime: Regime): Signal {
  const closes = snap.candles.map(c => c.c);
  const volumes = snap.candles.map(c => c.v);

  if (closes.length < 20) {
    return { bias: "flat", strength: 0, reason: "Not enough candles for EMA20." };
  }

  // volume filter: latest volume must be above average of previous 5 volumes
  const recentVolumes = volumes.slice(-6, -1); // 5 candles before the latest
  const avgRecentVol = avg(recentVolumes);
  const latestVol = volumes[volumes.length - 1];
  const volumeOk = latestVol > avgRecentVol;

  const ema20 = ema(closes, 20);
  const lastPrice = closes[closes.length - 1];
  const rsi5 = rsi(closes, 5);

  // check regime first – if market is in a neutral regime we stay flat
  if (regime === "neutral") {
    return { bias: "flat", strength: 0, reason: "Regime is neutral, no trade taken." };
  }

  // price crossing EMA: we need previous candle to detect a cross
  const prevPrice = closes[closes.length - 2];
  const prevEma = ema(closes.slice(0, -1), 20);

  // tighter RSI band and a price move relative to EMA
  const rsiOk = rsi5 >= 40 && rsi5 <= 60;
  const priceDiff = (lastPrice - ema20) / ema20; // relative difference
  const priceDiffPrev = (prevPrice - prevEma) / prevEma;

  if (!volumeOk) {
    return { bias: "flat", strength: 0, reason: "Low volume candle, skipping signal." };
  }

  if (prevPrice <= prevEma && lastPrice > ema20 && rsiOk && priceDiff >= 0.005 && priceDiffPrev <= 0) {
    return {
      bias: "long",
      strength: 1,
      reason: `Price crossed above EMA20 (EMA=${ema20.toFixed(2)}), RSI5=${rsi5.toFixed(1)} within 40‑60, price moved +0.5% (${(priceDiff * 100).toFixed(1)}%), volume high, regime=${regime}.`
    };
  }

  if (prevPrice >= prevEma && lastPrice < ema20 && rsiOk && priceDiff <= -0.005 && priceDiffPrev >= 0) {
    return {
      bias: "short",
      strength: 1,
      reason: `Price crossed below EMA20 (EMA=${ema20.toFixed(2)}), RSI5=${rsi5.toFixed(1)} within 40‑60, price moved -0.5% (${(priceDiff * 100).toFixed(1)}%), volume high, regime=${regime}.`
    };
  }

  return {
    bias: "flat",
    strength: 0,
    reason: `No EMA cross, RSI out of range (RSI5=${rsi5.toFixed(1)}), or low volume, regime=${regime}.`
  };
}
