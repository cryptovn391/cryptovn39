/*
 * TEST TRACK · replays your racer on past candles.
 * Run it with: npm run backtest <asset> <tuneDays> <testDays>
 *   <asset>    – BTC or ETH (default BTC)
 *   <tuneDays> – number of days used for tuning (default 90)
 *   <testDays> – number of days used for out‑of‑sample test (default 30)
 *
 * The script:
 *   1. Loads 4‑hour candles for the requested asset.
 *   2. Splits the series into a tuning window (first part) and a test window (last part).
 *   3. Runs the racer on the test window, applying a taker fee of 0.04 % per trade.
 *   4. Reports win rate, total return, and the worst drawdown observed during the test.
 */
import { candles } from "./data.js";
import { decide } from "./racer.js";

// ----- configuration -----
const FEE_RATE = 0.0004; // 0.04 % taker fee per round‑trip trade

// ----- helper functions -----
/**
 * Apply fee to a trade profit/loss. The fee is taken on both entry and exit,
 * so we multiply the gross return by (1‑fee)².
 */
function applyFee(grossReturn: number): number {
  return grossReturn * Math.pow(1 - FEE_RATE, 2);
}

/**
 * Compute the worst (maximum) drawdown given an equity curve.
 * Returns a positive percentage (e.g., 12.3 for a 12.3 % drawdown).
 */
function worstDrawdown(equityCurve: number[]): number {
  let peak = equityCurve[0];
  let maxDd = 0;
  for (const eq of equityCurve) {
    if (eq > peak) peak = eq;
    const dd = (peak - eq) / peak;
    if (dd > maxDd) maxDd = dd;
  }
  return maxDd * 100;
}

// ----- main routine -----
const asset = process.argv[2] ?? "BTC";
const tuneDays = Number(process.argv[3] ?? "90"); // days used for tuning (not used by this script, but kept for API compatibility)
const testDays = Number(process.argv[4] ?? "30"); // out‑of‑sample period

// Load enough candles: 4h interval → 6 candles per day
const candlesPerDay = 24 / 4; // 6
const totalDays = tuneDays + testDays;
const all = await candles(asset, "4h", totalDays);

// Determine split index (the first candle of the test window)
const testStartIdx = all.length - testDays * candlesPerDay;
if (testStartIdx <= 0) throw new Error("Not enough data for the requested tuning and test periods.");

let equity = 1; // start with 1 unit of capital
let equityCurve: number[] = [equity];
let wins = 0;
let trades = 0;

for (let i = testStartIdx; i < all.length - 1; i++) {
  // Build a snapshot that mimics the live arena call – we give the last 61 candles (1‑hour look‑back)
  const snapshot = {
    asset,
    interval: "4h",
    candles: all.slice(i - 60, i + 1), // 61 candles, inclusive of current
  } as const;

  const d = await decide(snapshot);
  if (d.action === "flat") continue;

  // Price move from current candle to next candle
  const priceNow = all[i].c;
  const priceNext = all[i + 1].c;
  const rawReturn = ((priceNext - priceNow) / priceNow) * (d.action === "long" ? 1 : -1) * d.size;
  const netReturn = applyFee(rawReturn);

  equity *= 1 + netReturn;
  equityCurve.push(equity);
  trades++;
  if (netReturn > 0) wins++;
}

const winRate = trades ? Math.round((wins / trades) * 100) : 0;
const totalReturn = ((equity - 1) * 100).toFixed(1);
const maxDrawdown = worstDrawdown(equityCurve).toFixed(1);

console.log(
  `${asset} · ${trades} trades · win rate ${winRate}% · return ${totalReturn}% · worst drawdown ${maxDrawdown}%`
);
