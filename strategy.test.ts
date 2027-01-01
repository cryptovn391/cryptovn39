import {test} from "node:test";
import assert from "node:assert/strict";
import {decide,targetForDecision,type Candle,type Decision} from "./racer.js";
import {sizeAndStops} from "./risk.js";
import {features,regimeOf} from "./regime.js";
const make=(step:number,spread:number):Candle[]=>Array.from({length:60},(_,i)=>{
  const o=100+i*step,c=o+step;
  return {t:i*14400000,o,c,h:Math.max(o,c)+spread,l:Math.min(o,c)-spread,v:100};
});
const snap=(step:number,spread:number)=>({asset:"BTC",interval:"4h",candles:make(step,spread)});
test("trend classification works in both directions",()=>{
  assert.equal(regimeOf(snap(.2,.1)),"trending");
  assert.equal(regimeOf(snap(-.2,.1)),"trending");
  assert.ok(features(snap(-.2,.1))!.drift<0);
});
test("invalid data holds position, rather than sending a zero",async()=>{
  assert.equal(targetForDecision(await decide({...snap(.2,.1),interval:"5m"}),.2),null);
  const bad=snap(.2,.1);bad.candles[0].h=0;
  assert.equal(targetForDecision(await decide(bad),-.2),null);
});
test("risk size can be below 0.10; no fixed minimum, capped at 1",()=>{
  const low=sizeAndStops(snap(.01,1.6),{bias:"long",strength:.1,reason:"test"});
  assert.ok(low.size>0 && low.size<.1);
  const high=sizeAndStops(snap(.06,.01),{bias:"long",strength:1,reason:"test"});
  assert.equal(high.size,1);
  assert.ok(high.stop<snap(.06,.01).candles.at(-1)!.c);
});
test("target rounding, same side deadband and exit are distinct",()=>{
  const d:Decision={action:"long",size:.07,stop:null,take:null,reason:"test"};
  assert.equal(targetForDecision(d,0),.07);
  assert.equal(targetForDecision(d,.08),null);
  assert.equal(targetForDecision(d,-.08),.07);
  assert.equal(targetForDecision({...d,action:"flat",exit:true},.08),0);
  assert.equal(targetForDecision({...d,action:"flat",exitSide:"short"},.08),null);
});
