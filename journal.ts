/*
 * TELEMETRY · every decision with its inputs, and its outcome when the next round arrives.
 * The function writes a JSON line with the decision and the market snapshot.
 * If an outcome is supplied (e.g. profit/loss from the previous trade), it is added.
 * The next round can call the same function with the outcome to record the result.
 */
import { appendFile } from "node:fs/promises";
import type { Decision, Snapshot } from "./racer.js";

/**
 * Record a decision.  The snapshot contains the market data that was used.
 * When the next round arrives, call this function again with the same decision
 * and provide the outcome (positive for profit, negative for loss).  The
 * outcome will be stored in the same JSON line.
 */
export async function record(snap: Snapshot, d: Decision, outcome?: number) {
  const lastPrice = snap.candles[snap.candles.length - 1]?.c ?? null;
  const entry = {
    at: new Date().toISOString(),
    asset: snap.asset,
    price: lastPrice,
    ...d,
    outcome: outcome ?? null,
  };
  await appendFile("journal.jsonl", JSON.stringify(entry) + "\n");
}
