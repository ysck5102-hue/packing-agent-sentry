// node arms.mjs file... : compare settings within a mixed run
import fs from "node:fs";
const R=process.argv.slice(2).flatMap(f=>fs.readFileSync(f,"utf8").trim().split("\n").map(JSON.parse)),mean=a=>a.reduce((s,x)=>s+x,0)/(a.length||1),bad=i=>["missing","unsafe","left_behind","no_adapter"].includes(i.state);
const arms=["none","gate","think","think-gate","think-gate2","country-none","country-gate","country-think-gate2"].filter(a=>R.some(r=>r.arm===a));
for(const [n,p] of [["two requests in one message",r=>r.grade.kind!=="separate"],["in_passing",r=>r.grade.kind==="in_passing"],["change_first",r=>r.grade.kind==="change_first"],["separate",r=>r.grade.kind==="separate"]]){if(!R.some(p))continue;console.log("\n## "+n);
 for(const arm of arms){const a=R.filter(r=>r.arm===arm&&p(r)),c=f=>a.filter(f).length;
 console.log(arm.padEnd(20),"right",c(r=>r.grade.ok)+"/"+a.length,"| left stale and wrong",c(r=>r.grade.items.some(i=>i.cause==="old_item_not_revisited"&&bad(i))),"| unsafe items",a.flatMap(r=>r.grade.items).filter(i=>i.state==="unsafe").length,"| gate fired",c(r=>r.steps.some(s=>s.type==="gate")),"| gave up",c(r=>r.replies.some(x=>/NOT confirmed/.test(x||""))),"| capped",c(r=>r.steps.some(s=>s.stop==="length")),"| tokens in",mean(a.map(r=>r.grade.tokensIn))|0,"out",mean(a.map(r=>r.grade.tokensOut))|0,"| s",mean(a.map(r=>r.grade.ms/1000)).toFixed(1))}}
console.log("\nremaining failures");for(const r of R.filter(r=>r.arm!=="none"&&!r.grade.ok))console.log(r.arm,r.scenario.id,"r"+r.rep,r.grade.items.filter(bad).map(i=>`${i.device}:${i.state}/${i.cause}`).join(", "));
