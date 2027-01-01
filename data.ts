/*
 * AERODYNAMICS · market data for practice and backtests.
 * Candles, funding and open interest come from Hyperliquid's public API (no key needed).
 */
import type { Candle, Snapshot } from "./racer.js";

/** fetch 1‑minute candles (or any interval) for the given asset */
export async function candles(asset: string, interval = "4h", days = 120): Promise<Candle[]> {
  const endTime = Date.now();
  const startTime = endTime - days * 864e5;
  const r = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "candleSnapshot",
      req: { coin: asset, interval, startTime, endTime },
    }),
  });
  if (!r.ok) throw new Error(`market data answered ${r.status}`);
  const rows = (await r.json()) as { t: number; o: string; h: string; l: string; c: string; v: string }[];
  return rows.filter(x => interval !== "4h" || x.t + 14400000 <= endTime).map(x => ({ t: x.t, o: +x.o, h: +x.h, l: +x.l, c: +x.c, v: +x.v }));
}

/** fetch funding rate and open interest for a single asset */
async function fetchFundingAndOi(asset: string): Promise<{ funding?: number; openInterest?: number }> {
  const r = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "metaAndAssetCtxs" }),
  });
  if (!r.ok) throw new Error(`meta data answered ${r.status}`);
  const data = (await r.json()) as [
    { universe: { name: string }[] },
    { funding: number; openInterest: number }[]
  ];
  const universe = data[0].universe;
  const ctxs = data[1];
  const idx = universe.findIndex(u => u.name === asset);
  if (idx === -1) return {};
  const { funding, openInterest } = ctxs[idx];
  return { funding: Number(funding), openInterest: Number(openInterest) };
}

/** build a snapshot that includes recent candles, funding and open interest */
export async function snapshot(asset: string, interval = "4h"): Promise<Snapshot> {
  // get the most recent 60 candles (or fewer if not enough data)
  const recentCandles = (await candles(asset, interval, 20)).slice(-60);
  // fetch funding and open interest; if the API fails we still return candles only
  let funding: number | undefined;
  let openInterest: number | undefined;
  try {
    const meta = await fetchFundingAndOi(asset);
    funding = meta.funding;
    openInterest = meta.openInterest;
  } catch (e) {
    // propagate a clear error – the caller can decide to stop the backtest if needed
    console.warn(`Funding metadata unavailable for ${asset}`);
  }
  return { asset, interval, candles: recentCandles, funding, openInterest };
}
