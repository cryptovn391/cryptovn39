/*
 * BRAKES · position size, stop and take‑profit.
 * The size is calculated from recent volatility so every trade risks the same
 * share of capital.  Stop‑loss is 0.5 % of the entry price and take‑profit
 * is 1 % or when the EMA reverses.
 */
import type { Snapshot } from "./racer.js";
import type { Signal } from "./signal.js";

/**
 * Calculate position size based on volatility.
 * We use the average range of the last 20 candles as a simple volatility
 * proxy.  The trade size is chosen so that risking 10 % of the equity
 * would correspond to a 1 % price move.  Because we do not have the
 * current equity in this function, we return a size that is proportional
 * to the volatility – the caller can scale it by the available capital.
 */
export function sizeAndStops(snap: Snapshot, sig: Signal): { size: number; stop: number; take: number } {
  const candles = snap.candles;
  const last = candles[candles.length - 1].c;
  const dir = sig.bias === "long" ? 1 : -1;

  // Simple volatility: average candle range over the last 20 candles
  const volCandles = candles.slice(-20);
  const avgRange = volCandles.reduce((sum, c) => sum + (c.h - c.l), 0) / volCandles.length;
  // Size that would risk 10 % of equity on a 1 % move
  const size = 0.10 / (avgRange / last);

  const stop = last * (1 - 0.005 * dir);
  const take = last * (1 + 0.01 * dir);
  return { size, stop, take };
}
