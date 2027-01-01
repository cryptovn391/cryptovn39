/*
 * THE CAR · puts the parts together: pit strategy → engine → brakes.
 * You rarely need to change this file: upgrade the parts instead.
 */
import { features, regimeOf } from "./regime.js";
import { signal } from "./signal.js";
import { sizeAndStops } from "./risk.js";

export type Candle = { t: number; o: number; h: number; l: number; c: number; v: number };
export type Snapshot = { asset: string; interval: string; candles: Candle[]; funding?: number; openInterest?: number };
export type Decision = { action: "long" | "short" | "flat"; size: number; stop: number | null; take: number | null; reason: string; exit?: boolean; exitSide?: "long" | "short" };

/** the Arena sends the snapshot as JSON inside the task text */
export function parseSnapshot(text: string): Snapshot {
  const start = text.indexOf("{");
  const s = JSON.parse(start >= 0 ? text.slice(start) : text) as Partial<Snapshot> & { closes?: number[] };
  const candles = s.candles ?? (s.closes ?? []).map((c, i) => ({ t: i, o: c, h: c, l: c, c, v: 0 }));
  return { asset: String(s.asset ?? "BTC"), interval: String(s.interval ?? "4h"), candles, funding: s.funding, openInterest: s.openInterest };
}

export async function decide(snap: Snapshot): Promise<Decision> {
  const flat=(reason:string,exit=false,exitSide?:"long"|"short"):Decision=>({action:"flat",size:0,stop:null,take:null,reason,exit,exitSide});
  const c=snap.candles;
  if(snap.interval!=="4h" || c.length<40 || c.some((x,i)=>![x.t,x.o,x.h,x.l,x.c,x.v].every(Number.isFinite)||x.o<=0||x.c<=0||x.l<=0||x.h<Math.max(x.o,x.c)||x.l>Math.min(x.o,x.c)||x.v<0||(i>0&&x.t<=c[i-1].t)))
    return flat("Invalid or insufficient 4h data");
  const regime=regimeOf(snap), f=features(snap);
  if(!f) return flat("Unusable volatility");
  if(f.atrPct>=0.045) return flat("Extreme volatility",true);
  const sig=signal(snap,regime);
  if(sig.bias==="flat"){
    const price=c.at(-1)!.c;
    const mean=c.slice(-18).reduce((a,x)=>a+x.c,0)/18;
    if(price<mean-f.atr*1.15) return flat(sig.reason,false,"long");
    if(price>mean+f.atr*1.15) return flat(sig.reason,false,"short");
    return flat(sig.reason,true);
  }
  const risk=sizeAndStops(snap,sig);
  if(risk.size<=0) return flat("Target rounded to zero",true);
  return {action:sig.bias,...risk,reason:sig.reason+" | "+regime};
}
export function targetForDecision(d:Decision,held?:number):number|null{
  if(d.action==="flat") return d.exit || (d.exitSide==="long"&&(held??0)>0) || (d.exitSide==="short"&&(held??0)<0) ? 0:null;
  const next=Math.round(Math.min(1,Math.max(0,d.size))*(d.action==="long"?100:-100))/100;
  if(held!==undefined && next*held>0 && Math.abs(next-held)<0.029999) return null;
  return next;
}
