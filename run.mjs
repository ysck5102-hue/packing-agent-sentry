// ARMS=none,gate,think mixes settings in one shuffled run so they share the same load.
// node run.mjs <model> <reps> [ids|all] [change|control|both] [parallel]
import fs from "node:fs";
import {scenarios,control} from "./scenarios.mjs";import {phrasing,holdout,final,cities} from "./phrasing.mjs";import {converse,SYSTEM} from "./agent.mjs";import {grade} from "./grade.mjs";import {off} from "./no-trace.mjs";import {toolsFor} from "./tools-country.mjs";
// SENTRY=1 with node --env-file=sentry.env sends every run to Sentry.
const sentry=process.env.SENTRY==="1"?await import("./trace.mjs"):null;sentry?.start();const batch=Date.now().toString(36);
const [model,reps="1",ids="all",mode="both",par="4"]=process.argv.slice(2),arms=(process.env.ARMS||(process.env.THINK==="1"?"think":process.env.FIX||"none")).split(","),ctx=+(process.env.CTX||(arms.some(a=>a.includes("think"))?12288:8192)),host=process.env.HOST_URL||"http://127.0.0.1:11500";
const list=ids.startsWith("kind:")?null:ids.split(","),pick=(mode==="phrasing"?phrasing:mode==="holdout"?holdout:mode==="final"?final:mode==="cities"?cities:scenarios).filter(s=>ids==="all"||(list?list.includes(s.id):ids.slice(5).split("+").includes(s.kind)));
const jobs=[];for(const arm of arms)for(let r=1;r<=+reps;r++)for(const s of pick){if(mode!=="control")jobs.push([s,r,arm]);if(!["change","phrasing","holdout","final","cities"].includes(mode))jobs.push([control(s),r,arm])}
for(let i=jobs.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[jobs[i],jobs[j]]=[jobs[j],jobs[i]]}
fs.mkdirSync("runs",{recursive:true});const file=`runs/${model.replace(/\W/g,"_")}_${arms.join("-")}_${mode}_${Date.now()}.jsonl`;
const chatFor=(seed,think,TOOLS)=>async messages=>{const t=Date.now();const r=await fetch(host+"/api/chat",{method:"POST",body:JSON.stringify({model,messages,tools:TOOLS,stream:false,think,keep_alive:"10m",options:{seed,num_ctx:ctx,num_predict:3000}}),signal:AbortSignal.timeout(240000)});
 if(!r.ok)throw Error("HTTP "+r.status+" "+(await r.text()).slice(0,200));const j=await r.json();return {message:j.message,in:j.prompt_eval_count,out:j.eval_count,stop:j.done_reason,ms:Date.now()-t,pe:j.prompt_eval_duration/1e6|0,ev:j.eval_duration/1e6|0,ld:j.load_duration/1e6|0}};
const t0=Date.now();let n=0,err=0;const next=async()=>{while(jobs.length){const [s,r,arm]=jobs.shift();try{const run=await converse(s,chatFor(1000*r+7,arm.includes("think"),toolsFor(arm)),14,arm,sentry?sentry.tracer({model,arm,scenario:s.id,wording:s.kind,conversation:`${s.id}-${arm}-r${r}-${batch}`},toolsFor(arm),SYSTEM):off);const g=grade(s,run);fs.appendFileSync(file,JSON.stringify({model,rep:r,arm,ctx,grade:g,scenario:s,...run})+"\n");n++}catch(e){err++;console.log("ERR",arm,s.id,r,String(e).slice(0,160))}}};
await Promise.all(Array.from({length:+par},next));console.log(`${file} done ${n} errors ${err} in ${((Date.now()-t0)/1000).toFixed(0)}s`);

if(sentry)console.log("sentry deliveries",JSON.stringify(await sentry.stop()));
