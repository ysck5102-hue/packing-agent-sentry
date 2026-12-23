// node show.mjs file id [rep] : readable transcript
import fs from "node:fs";const [f,id,rep]=process.argv.slice(2);
for(const r of fs.readFileSync(f,"utf8").trim().split("\n").map(JSON.parse).filter(r=>r.scenario.id===id&&(!rep||r.rep==rep))){console.log(`\n##### ${r.model} ${id} rep${r.rep} ok=${r.grade.ok} trip ${r.scenario.before} -> ${r.scenario.after}`);
 r.scenario.turns.forEach((t,i)=>{console.log("USER:",t);r.steps.filter(s=>s.turn===i&&s.type==="tool").forEach(s=>console.log("  ",s.name,JSON.stringify(s.args),"->",JSON.stringify(s.result).slice(0,130)));console.log("AGENT:",(r.replies[i]??"[no answer]").slice(0,700))});
 console.log("GRADE",r.grade.items.map(i=>`${i.device}:${i.state}${i.cause?"("+i.cause+")":""}`).join(", "))}
