// Paired permutation test over trips: settings are shuffled only within the same trip and wording.
import fs from "node:fs";const [f,kinds="in_passing,change_first"]=process.argv.slice(2);const R=fs.readFileSync(f,"utf8").trim().split("\n").map(JSON.parse).filter(r=>kinds.split(",").includes(r.grade.kind));
for(const [x,y] of [["none","gate"],["none","think"],["think","think-gate"],["gate","think-gate"],["none","think-gate"]]){const p=[...new Set(R.map(r=>r.scenario.id))].map(id=>[x,y].map(a=>R.find(r=>r.scenario.id===id&&r.arm===a))).filter(z=>z[0]&&z[1]).map(z=>z.map(r=>+r.grade.ok));
 const better=p.filter(z=>z[1]>z[0]).length,worse=p.filter(z=>z[1]<z[0]).length,n=better+worse;let t=0;const C=(n,k)=>{let r=1;for(let i=0;i<k;i++)r=r*(n-i)/(i+1);return r};for(let k=0;k<=n;k++)if(Math.abs(k-n/2)>=Math.abs(better-n/2)-1e-9)t+=C(n,k)/2**n;
 console.log(`${x} -> ${y}: pairs ${p.length}, fixed ${better}, broken ${worse}, exact sign test p=${t.toFixed(4)}`)}
