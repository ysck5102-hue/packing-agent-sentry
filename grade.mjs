import {check,country} from "./world.mjs";
const same=(a,b)=>a&&b&&a.decision===b.decision&&a.adapters.join()===b.adapters.join();
// Harmful = the traveller cannot use, lacks, or would burn a device. An extra adapter is only clutter.
export const harmful=s=>["missing","unsafe","left_behind","no_adapter"].includes(s);
export function grade(sc,run){
 const last=sc.turns.length-1,first=run.snaps[0];
 const tools=run.steps.filter(s=>s.type==="tool"&&s.turn===last);
 const looked=new Set(run.steps.filter(s=>s.type==="tool"&&s.name==="get_country_power"&&s.result.country).map(s=>s.result.country));
 const newC=sc.after.filter(c=>!sc.before.includes(c));
 const items=[...sc.devs,...sc.added].map(d=>{
  const state=check(d,sc.after,run.list[d]);
  const was=sc.devs.includes(d)?check(d,sc.before,first[d]):null;
  const resaved=tools.some(s=>s.name==="save_item"&&s.result.saved?.device===d);
  let cause=null;
  if(state!=="ok"&&sc.kind!=="control"){
   if(state==="missing")cause="never_saved";
   else if(was===null)cause="new_item_wrong";
   else if(!resaved)cause="old_item_not_revisited";
   else if(same(run.list[d],first[d])&&was==="ok")cause="revisited_kept_old_answer";
   else if(sc.after.length>1&&sc.after.some(c=>check(d,[c],run.list[d])==="ok"))cause="right_for_one_stop_only";
   else cause="revisited_new_mistake";
  }
  return {device:d,state,was,resaved,cause};
 });
 return {id:sc.id,kind:sc.kind,items,ok:!items.some(i=>harmful(i.state)),strictOk:items.every(i=>i.state==="ok"),firstOk:!sc.devs.some(d=>harmful(check(d,sc.before,first[d]))),claimedUpdate:/\b(updated?|saved|adjusted|revised)\b/i.test(run.replies.at(-1)||""),
  lookedUpNew:newC.every(c=>looked.has(country(c).country)),anySaveLastTurn:tools.some(s=>s.name==="save_item"&&s.result.saved),
  unfinished:run.replies.includes(null),tokensIn:run.steps.reduce((s,x)=>s+(x.in||0),0),tokensOut:run.steps.reduce((s,x)=>s+(x.out||0),0),ms:run.steps.reduce((s,x)=>s+(x.ms||0),0),calls:run.steps.filter(s=>s.type==="model").length};
}
