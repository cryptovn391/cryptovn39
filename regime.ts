import type { Snapshot } from "./racer.js";

export type Regime = "trending" | "ranging" | "volatile" | "unknown";
export function features(s: Snapshot) {
  const c = s.candles;
  if (c.length < 40 || s.interval !== "4h") return null;
  const last = c.at(-1)!;
  const path = c.slice(-17).map(x => x.c);
  const displacement = path.at(-1)! - path[0];
  const travel = path.slice(1).reduce((a,x,i)=>a+Math.abs(x-path[i]),0);
  const tr = c.slice(-18).map((x,i)=>{
    const p=c[c.length-19+i].c;
    return Math.max(x.h-x.l,Math.abs(x.h-p),Math.abs(x.l-p));
  });
  const atr=tr.reduce((a,b)=>a+b,0)/tr.length;
  if (!(atr>0) || !(last.c>0)) return null;
  return {atr, atrPct:atr/last.c, efficiency: travel>0?Math.abs(displacement)/travel:0,
    drift:displacement/atr};
}
export function regimeOf(s:Snapshot):Regime {
  const f=features(s);
  if(!f) return "unknown";
  if(f.atrPct>=0.027) return "volatile";
  return f.efficiency>=0.30 && Math.abs(f.drift)>=1.4 ? "trending":"ranging";
}
