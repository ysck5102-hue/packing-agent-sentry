// Live demo for the video: node --env-file=sentry.env demo.mjs [setting] [trip id]
// Settings: none, gate, think, think-gate. Everything printed happens live; nothing is replayed.
import {phrasing,holdout,final,cities} from "./phrasing.mjs";import {converse,TOOLS,SYSTEM} from "./agent.mjs";import {check,country,devices} from "./world.mjs";import {off} from "./no-trace.mjs";
const [arm="think",id="h6-in_passing"]=process.argv.slice(2),sc=[...phrasing,...holdout,...final,...cities].find(s=>s.id===id);if(!sc)throw Error("unknown trip "+id);
const model="qwen3.5:4b",host=process.env.HOST_URL||"http://127.0.0.1:11500",seed=+(process.env.SEED||Date.now()%1e6);
const c=(n,s)=>`\x1b[${n}m${s}\x1b[0m`,wrap=(s,p)=>s.replace(/\*\*/g,"").split("\n").filter(x=>x.trim()).flatMap(l=>l.match(/.{1,86}(\s|$)/g)||[l]).map(l=>p+l.trim()).join("\n");
const sentry=process.env.SENTRY_DSN?await import("./trace.mjs"):null;sentry?.start();
const conversation=`demo-${id}-${arm}-${Date.now().toString(36)}`,S=sentry?sentry.tracer({model,arm,scenario:id,wording:sc.kind,conversation},TOOLS,SYSTEM):off;
const label={none:"thinking off",gate:"thinking off + finish check",think:"thinking on",["think-gate"]:"thinking on + finish check"}[arm];
console.log("\n"+c(1,`PACKING AGENT  |  ${model}  |  ${label}`));
const T={...S,
 turn:(n,text,f)=>{console.log("\n"+c("1;36","TRAVELLER")+"\n"+wrap(text,"  "));return S.turn(n,text,f)},
 tool:(name,a,f)=>{const r=S.tool(name,a,f);const d=name==="save_item"&&r.saved?`${r.saved.device}: ${r.saved.decision==="pack"?"pack":"leave home"}${r.saved.adapters.length?" + adapter "+r.saved.adapters.join(", "):""}`:Object.values(a||{}).join(", ");console.log(c(name==="save_item"?33:90,`  ${r.error?"x":">"} ${name}  ${d}`));return r},
 gate:(old,text)=>{S.gate(old,text);console.log(c("1;35",`\n  FINISH CHECK: not done. Decided before the trip changed: ${old.join(", ")}\n`))}};
const chat=async messages=>{process.stdout.write(c(90,"  ... model working"));const r=await fetch(host+"/api/chat",{method:"POST",body:JSON.stringify({model,messages,tools:TOOLS,stream:false,think:arm.startsWith("think"),keep_alive:"10m",options:{seed,num_ctx:12288,num_predict:3000}})});if(!r.ok)throw Error("model server: HTTP "+r.status);const j=await r.json();process.stdout.write("\r\x1b[2K");
 if(!j.message.tool_calls?.length)last=j.message.content;return {message:j.message,in:j.prompt_eval_count,out:j.eval_count,stop:j.done_reason}};
let last="";const show=T.turn;T.turn=async(n,t,f)=>{const e=await show(n,t,f);console.log("\n"+c("1;32","AGENT")+"\n"+wrap(e?.reply??last,"  "));return e};
const run=await converse(sc,chat,14,arm,T);
console.log("\n"+c(1,`WHAT IS ON THE SAVED LIST  (trip: ${sc.after.join(", ")})`));
const why={ok:"right",extra_adapter:"right (one spare adapter)",missing:"WRONG: never saved",unsafe:"WRONG: this mains voltage would damage it",left_behind:"WRONG: it would have worked",no_adapter:"WRONG: will not fit the socket"};
for(const d of [...sc.devs,...sc.added]){const it=run.list[d],s=check(d,sc.after,it),good=s==="ok"||s==="extra_adapter";console.log(`  ${d.padEnd(17)}${(it?(it.decision==="pack"?"pack":"leave home")+(it.adapters.length?" + adapter "+it.adapters.join(", "):""):"-").padEnd(24)}${c(good?32:"1;31",s==="unsafe"&&!sc.after.some(x=>country(x).volts>devices[d].max)?"WRONG: this mains voltage is too low for it":why[s])}`)}
if(sentry){const r=await sentry.stop();console.log(c(90,`\nSentry conversation: ${conversation}  (${Object.entries(r.sent).map(([k,v])=>`${v} deliveries, HTTP ${k}`).join("; ")})`))}
