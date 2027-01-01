# Cryptovn39 — results (2027-01-01 UTC)

Version: 4h channel / path-efficiency / ATR excursion revision. Base target 0.20x, no fixed minimum, maximum 1.00x per market. Same-direction target changes under 0.03x are held; this is a rebalance deadband, not a minimum entry size.

## Historical replay

Source: Hyperliquid public 4h OHLCV, retrieved 2027-01-01, 60-candle maximum lookback. Closed-bar signal, executed at next open; fee 0.05% per unit turnover including final close. Start flat for each asset and month. No historical funding, slippage or intrabar stop execution; stop/take values are advisory and not signed Arena orders. Original ZIP baseline uses its actual Arena target clamp and neutral-to-zero mapping, not its flawed backtest. Synthetic test cases are not trading evidence.

| Month UTC | Market | Target changes old/new | Return % old/new | Max drawdown % old/new |
|---|---|---:|---:|---:|
| 2026-11 | BTC | 49/88 | 4.1506/-0.8614 | 4.0225/3.9309 |
| 2026-11 | ETH | 46/64 | 3.1713/3.2748 | 9.1600/2.3260 |
| 2026-11 | SOL | 56/74 | -4.1727/-1.0814 | 10.4073/3.6004 |
| 2026-12 | BTC | 48/75 | 12.0851/1.8448 | 6.3859/2.6394 |
| 2026-12 | ETH | 60/65 | -0.5668/-1.7278 | 9.7522/3.3618 |
| 2026-12 | SOL | 64/73 | -4.2299/-2.0341 | 21.2432/2.9359 |

Target changes 323 → 439; all six sample maximum drawdowns decreased. Returns were mixed (three improved, three declined). Samples were inspected while developing this revision, so not independent holdout results. No claim of improved live rank or future profit.

To rerun: npm run backtest -- BTC 90 30 (repeat ETH and SOL), or npm run backtest -- BTC market-data/BTC.json 2026-11-01 2026-12-01 with matching candles; use BACKTEST_BASELINE_MODULE pointing to the original racer.ts to compare. Historical data retention may change.
- BTC input SHA-256: df6560960853ddc29e52de09287b00e2abfe9a343d6976c5f1a5a8f51b8ac6de
- ETH input SHA-256: 6138e8dcc38792ec76f532032e1aa5b89f4346372019255845124c15aecd2efc
- SOL input SHA-256: aa4a1cf2c2ea865a0d652b24704c3fea9abd454a8a8b7f338ca0ade16e11b1bd

## Actual local practice — 2027-01-01

| Observed UTC | Market | Last closed candle open UTC | Target |
|---|---|---|---:|
| 2027-01-01T08:49:41.371Z | BTC | 2027-01-01T04:00:00.000Z | 0 |
| 2027-01-01T08:49:41.372Z | ETH | 2027-01-01T04:00:00.000Z | 0 |
| 2027-01-01T08:49:41.419Z | SOL | 2027-01-01T04:00:00.000Z | 0.13 |

60 closed 4h candles per asset. No keys or Arena orders were used. These are local practice checks, not three registered Garage laps.

## Verification

TypeScript compile and 4 deterministic tests passed: bidirectional regime; invalid data holds; sub-0.10 sizing and 1x cap; target mapping/deadband. Arena signs the same payload, respects 61-second order interval, and accepts existing RACER_KEY or AGENT_KEY. SDK and Agent unchanged; no workflow provided in the ZIP or modified. Held targets are in-memory (the same as the original); after restart, side-specific exit may need a new known position. Actual fills, live ranking, Quality Check and Garage lap credit require user verification.
