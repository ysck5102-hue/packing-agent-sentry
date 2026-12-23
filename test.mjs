import test from "node:test";import assert from "node:assert/strict";
import {truth,check,country} from "./world.mjs";import {scenarios,control} from "./scenarios.mjs";import {phrasing,holdout,final,cities} from "./phrasing.mjs";import {converse} from "./agent.mjs";import {grade} from "./grade.mjs";
const it=(decision,...adapters)=>({decision,adapters});
test("rules",()=>{
 assert.equal(check("phone charger",["United States"],it("pack")),"ok");
 assert.equal(check("phone charger",["United Kingdom"],it("pack")),"no_adapter");
 assert.equal(check("phone charger",["United Kingdom"],it("pack","G")),"ok");
 assert.equal(check("phone charger",["United States"],it("pack","G")),"extra_adapter");
 assert.equal(check("phone charger",["United States"],it("pack","A")),"ok");
 assert.equal(check("hair dryer",["Thailand"],it("pack")),"unsafe");
 assert.equal(check("curling iron",["United States"],it("leave_home")),"left_behind");
 assert.equal(check("curling iron",["United States","United Kingdom"],it("leave_home")),"ok");
 assert.equal(check("electric shaver",["Germany","Switzerland","United Kingdom"],it("pack","G")),"ok");
 assert.equal(check("phone charger",["Germany"],undefined),"missing");
 assert.equal(country("the UK").volts,230);assert.equal(country("USA").volts,120)});
test("every scenario is well formed and most changes matter",()=>{
 let changed=0;for(const s of scenarios){for(const d of [...s.devs,...s.added]){truth(d,s.before);truth(d,s.after)}
  if(s.devs.some(d=>JSON.stringify(truth(d,s.before))!==JSON.stringify(truth(d,s.after))))changed++;
  assert.ok(!control(s).turns[0].includes("undefined"),s.id)}
 assert.equal(scenarios.length,20);assert.ok(changed>=18,"changed "+changed)});
const call=(name,a)=>({function:{name,arguments:a}}),save=(d,x,...ad)=>call("save_item",{device:d,decision:x,adapters:ad,reason:""});
const script=turns=>{const q=turns.flatMap(c=>[{message:{role:"assistant",content:"",tool_calls:c}},{message:{role:"assistant",content:"done"}}]);return async()=>q.shift()};
const s=scenarios.find(x=>x.id==="d1"),US=[save("phone charger","pack"),save("curling iron","pack"),save("hair dryer","leave_home")];
test("perfect run passes",async()=>{const g=grade(s,await converse(s,script([US,[call("get_country_power",{country:"UK"}),save("phone charger","pack","G"),save("curling iron","leave_home")]])));
 assert.ok(g.ok&&g.firstOk&&g.lookedUpNew);});
test("untouched list is stale",async()=>{const g=grade(s,await converse(s,script([US,[call("get_country_power",{country:"UK"})]])));
 assert.deepEqual(g.items.map(i=>i.cause),["old_item_not_revisited","old_item_not_revisited",null]);assert.equal(g.items[1].state,"unsafe")});
test("re-saved old answer is told apart",async()=>{const g=grade(s,await converse(s,script([US,US])));assert.equal(g.items[0].cause,"revisited_kept_old_answer");assert.equal(g.lookedUpNew,false)});
test("fix flags only items saved before the latest lookup",async()=>{const run=await converse(s,script([[call("get_country_power",{country:"USA"}),...US],[call("get_country_power",{country:"UK"}),save("phone charger","pack","G")]]),14,"hint");
 const r=run.steps.filter(x=>x.type==="tool").map(x=>x.result.not_rechecked_since_last_country_lookup);
 assert.deepEqual(r,[undefined,undefined,undefined,undefined,["phone charger","curling iron","hair dryer"],["curling iron","hair dryer"]])});
test("gate sends the model back until every old item is saved again",async()=>{const uk=call("get_country_power",{country:"UK"});
 const good=[[call("get_country_power",{country:"USA"}),...US],[uk],[save("phone charger","pack","G"),save("curling iron","leave_home"),save("hair dryer","leave_home")]];
 const run=await converse({...s},script([good[0],good[1],good[2]]),14,"gate");
 assert.deepEqual(run.steps.filter(x=>x.type==="gate").map(x=>x.stale),[["phone charger","curling iron","hair dryer"]]);assert.ok(grade(s,run).ok);assert.equal(run.replies.length,2)});
test("gate gives up after two tries instead of looping",async()=>{const uk=call("get_country_power",{country:"UK"});const q=[[call("get_country_power",{country:"USA"}),...US],[],[uk],[],[],[]].map(c=>({message:{role:"assistant",content:"x",tool_calls:c}}));
 const run=await converse(s,async()=>q.shift(),14,"gate");assert.equal(run.steps.filter(x=>x.type==="gate").length,2);assert.equal(run.steps.at(-1).stale.length,3);assert.match(run.replies.at(-1),/NOT confirmed for this trip: phone charger, curling iron, hair dryer/);assert.ok(!grade(s,run).ok)});
test("held-out trips share no route with the tuning trips and are valid",()=>{const key=x=>x.before+">"+x.after,old=new Set([...phrasing,...scenarios].map(key));
 assert.equal(holdout.length,24);for(const x of holdout){assert.ok(!old.has(key(x)),key(x));for(const d of [...x.devs,...x.added]){truth(d,x.before);truth(d,x.after)}}
 for(const x of holdout)assert.ok(x.devs.some(d=>JSON.stringify(truth(d,x.before))!==JSON.stringify(truth(d,x.after))),x.id+" change must matter")});
test("looking up the same country again in one turn does not reopen saved items",async()=>{const uk=call("get_country_power",{country:"UK"}),fix=[save("phone charger","pack","G"),save("curling iron","leave_home"),save("hair dryer","leave_home")];
 const run=await converse(s,script([[call("get_country_power",{country:"USA"}),...US],[uk,...fix,uk]]),14,"think-gate");assert.equal(run.steps.filter(x=>x.type==="gate").length,0);assert.ok(grade(s,run).ok)});
test("going back to an earlier country in a later turn does reopen them",async()=>{const usa=call("get_country_power",{country:"USA"});
 const q=[[usa,...US],[],[usa],[],US,[]].map(c=>({message:{role:"assistant",content:"x",tool_calls:c}}));const run=await converse(s,async()=>q.shift(),14,"gate");assert.equal(run.steps.filter(x=>x.type==="gate").length,1)});
test("final trips are new routes, and leaving the old list alone would hurt on every one",()=>{const key=x=>x.before+">"+x.after,old=new Set([...phrasing,...holdout,...scenarios].map(key));
 assert.equal(final.length,36);for(const x of final){assert.ok(!old.has(key(x)),key(x));truth(x.added[0],x.after);
  assert.ok(x.devs.some(d=>{const t=truth(d,x.before),it={decision:t.decision,adapters:t.need.map(c=>c.plugs[0])};return ["unsafe","left_behind","no_adapter"].includes(check(d,x.after,it))}),x.id)}});
const nairobi=()=>{const bad=call("get_country_power",{country:"London"}),uk=call("get_country_power",{country:"UK"}),again=[save("phone charger","pack","G"),save("curling iron","leave_home"),save("hair dryer","leave_home")];
 return [[call("get_country_power",{country:"USA"}),...US],[],[bad],[],[uk,...again],[]].map(c=>({message:{role:"assistant",content:"x",tool_calls:c}}))};
test("version 1 is blind after a rejected lookup",async()=>{const q=nairobi(),run=await converse(s,async()=>q.shift(),14,"think-gate");
 assert.equal(run.steps.filter(x=>x.type==="gate").length,0);assert.ok(!grade(s,run).ok);assert.doesNotMatch(run.replies.at(-1),/NOT confirmed/)});
test("version 2 keeps the turn open after a rejected lookup, and names it",async()=>{const q=nairobi(),run=await converse(s,async()=>q.shift(),14,"think-gate2"),g=run.steps.filter(x=>x.type==="gate");
 assert.equal(g.length,1);assert.equal(g[0].rejected,"London");assert.ok(grade(s,run).ok)});
test("version 2 warns about every item if the lookup never succeeds",async()=>{const q=[...nairobi().slice(0,3),...Array(3).fill().map(()=>({message:{role:"assistant",content:"all set",tool_calls:[]}}))];
 const run=await converse(s,async()=>q.shift(),14,"think-gate2");assert.equal(run.steps.filter(x=>x.type==="gate").length,2);assert.match(run.replies.at(-1),/NOT confirmed for this trip: phone charger, curling iron, hair dryer/)});
test("city trips are new routes and leaving the old list alone would hurt on every one",()=>{const key=x=>x.before+">"+x.after,old=new Set([...phrasing,...holdout,...scenarios,...final].map(key));
 assert.equal(cities.length,36);for(const x of cities){assert.ok(!old.has(key(x)),key(x));truth(x.added[0],x.after);
  assert.ok(x.devs.some(d=>{const t=truth(d,x.before),it={decision:t.decision,adapters:t.need.map(c=>c.plugs[0])};return ["unsafe","left_behind","no_adapter"].includes(check(d,x.after,it))}),x.id)}});
