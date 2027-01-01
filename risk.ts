import type { Snapshot } from "./racer.js";
import type { Signal } from "./signal.js";
import { features, regimeOf } from "./regime.js";

export function sizeAndStops(s:Snapshot,sig:Signal):{size:number;stop:number;take:number}{
  const f=features(s);
  if(!f || sig.bias==="flat" || !Number.isFinite(sig.strength) || f.atrPct>=0.045)
    return {size:0,stop:0,take:0};
  const p=s.candles.at(-1)!.c, dir=sig.bias==="long"?1:-1;
  const conviction=Math.max(0,Math.min(1,sig.strength));
  const vol=Math.min(2.2,0.012/f.atrPct);
  const regime=regimeOf(s);
  const mode=regime==="ranging"?0.70:regime==="volatile"?0.55:1;
  // No hard minimum. Round only to the Arena's 0.01 target precision.
  const size=Math.round(Math.min(1,0.20*(0.5+2*conviction)*vol*mode)*100)/100;
  return {size,stop:p-dir*f.atr*1.7,take:p+dir*f.atr*2.5};
}
