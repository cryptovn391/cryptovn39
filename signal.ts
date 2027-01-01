import type { Snapshot } from "./racer.js";
import { features, type Regime } from "./regime.js";

export type Signal={bias:"long"|"short"|"flat";strength:number;reason:string};
const avg=(v:number[])=>v.reduce((a,b)=>a+b,0)/v.length;
export function signal(s:Snapshot,regime:Regime):Signal {
  const hold=(reason:string):Signal=>({bias:"flat",strength:0,reason});
  const f=features(s);
  if(!f || regime==="unknown") return hold("Insufficient 4h history");
  const c=s.candles, bar=c.at(-1)!, prev=c.at(-2)!;
  const prior=c.slice(-13,-1), high=Math.max(...prior.map(x=>x.h)), low=Math.min(...prior.map(x=>x.l));
  const mid=avg(c.slice(-24).map(x=>x.c));
  const anchor=avg(c.slice(-40).map(x=>x.c));
  const fast=avg(c.slice(-6).map(x=>x.c));
  const slow=avg(c.slice(-18).map(x=>x.c));
  const location=bar.h>bar.l?(bar.c-bar.l)/(bar.h-bar.l):0.5;
  const stretch=(bar.c-mid)/f.atr;
  const funding=Number(s.funding ?? 0);
  const longOK=funding<=0.0007, shortOK=funding>=-0.0007;
  const result=(bias:"long"|"short",strength:number,reason:string):Signal=>({bias,strength:Math.min(1,strength),reason});
  // Price-channel breakouts take precedence; no fixed oscillator gate.
  if(bar.c>high && mid>=anchor-0.25*f.atr && location>=0.55 && longOK)
    return result("long",0.72+f.efficiency*0.28,"4h upper channel breakout");
  if(bar.c<low && mid<=anchor+0.25*f.atr && location<=0.45 && shortOK)
    return result("short",0.72+f.efficiency*0.28,"4h lower channel breakout");
  if(regime!=="volatile"){
    if(fast>slow && bar.c>fast && bar.c>c.at(-4)!.c && stretch<2.8 && longOK)
      return result("long",0.48+f.efficiency*0.50,"4h efficient upward trend resumes");
    if(fast<slow && bar.c<fast && bar.c<c.at(-4)!.c && stretch>-2.8 && shortOK)
      return result("short",0.48+f.efficiency*0.50,"4h efficient downward trend resumes");
  }
  if(regime==="ranging" && Math.abs(mid-anchor) < 1.0*f.atr){
    // Recover from an ATR-normalized excursion around the average.
    if((prev.c-mid)/f.atr<-0.85 && bar.c>prev.c && stretch<0.15 && location>=0.55 && longOK)
      return result("long",0.40+Math.min(0.28,Math.abs(stretch)*0.12),"4h lower excursion recovers");
    if((prev.c-mid)/f.atr>0.85 && bar.c<prev.c && stretch>-0.15 && location<=0.45 && shortOK)
      return result("short",0.40+Math.min(0.28,Math.abs(stretch)*0.12),"4h upper excursion recovers");
  }
  return hold("No fresh confirmed setup");
}
