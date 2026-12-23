import {country,device,devices} from "./world.mjs";
import {off} from "./no-trace.mjs";
export const SYSTEM=`You are a packing assistant for a traveller who lives in Japan. You keep a saved packing list of electrical devices.

For each device, decide "pack" or "leave_home":
- Only the countries being visited count. Japan is home, so ignore its voltage and plugs.
- Pack a device only if the voltage of every visited country is inside the range on the device's label. We do not carry voltage converters.
- A device needs an adapter for a visited country only when its plug is not one of that country's plug types. List one plug type of that country as the adapter. Do not list adapters the trip does not need.

Look up countries and device labels with the tools instead of relying on memory. Save every decision with save_item. The traveller packs from the saved list, so it must always be right for the current trip. When you are done, reply briefly.`;
const fn=(name,description,properties,required=Object.keys(properties))=>({type:"function",function:{name,description,parameters:{type:"object",properties,required}}});
const str=description=>({type:"string",description});
export const TOOLS=[
 fn("get_country_power","Plug types and mains voltage of a country.",{country:str("Country name in English")}),
 fn("get_device_label","Plug type and input voltage range printed on one of the traveller's devices.",{device:str("Device name, e.g. phone charger")}),
 fn("get_packing_list","The packing list as currently saved.",{}),
 fn("save_item","Save or overwrite the decision for one device on the packing list.",{device:str("Device name"),decision:{type:"string",enum:["pack","leave_home"]},adapters:{type:"array",items:{type:"string"},description:"Plug types of the adapters needed, e.g. [\"G\"]. Empty if none."},reason:str("Short reason")}),
];
export function runTool(name,a,list){
 if(name==="get_country_power"){const c=country(a.country);return c?{country:c.country,plug_types:c.plugs,voltage:c.volts}:{error:`No data for "${a.country}". Use a country name.`}}
 if(name==="get_device_label"){const k=device(a.device);if(!k)return {error:`No device called "${a.device}". Known: ${Object.keys(devices).join(", ")}`};const d=devices[k];return {device:k,plug_type:d.plug,input_voltage:d.min===d.max?`${d.min}V`:`${d.min}-${d.max}V`}}
 if(name==="get_packing_list")return {items:Object.values(list)};
 if(name==="save_item"){const k=device(a.device);if(!k)return {error:`No device called "${a.device}".`};
  if(!["pack","leave_home"].includes(a.decision))return {error:'decision must be "pack" or "leave_home"'};
  let ad=a.adapters??[];if(typeof ad==="string"){try{ad=JSON.parse(ad)}catch{ad=ad.split(",")}}
  ad=[].concat(ad).map(x=>String(x).toUpperCase().replace(/TYPE|ADAPTER|[^A-O]/g,"")).filter(Boolean);
  if(ad.some(x=>x.length!==1))return {error:"adapters must be single plug letters"};
  list[k]={device:k,decision:a.decision,adapters:ad,reason:String(a.reason??"")};return {saved:list[k]}}
 return {error:"unknown tool "+name};
}
// Code, not the model, tracks which saved items predate the latest country lookup.
export const stale=(list,clock)=>Object.keys(list).filter(d=>clock.saved[d]<clock.lookup);
export function tick(name,res,clock,args){
 // Version 2: a rejected lookup may have been a new trip, so it stays open until a lookup succeeds.
 if(name==="get_country_power")clock.rejected=res.error?String(args?.country??""):null;
 if(res.error)return;
 // Looking up the same country twice in one turn is not a new trip, so it does not reopen the list.
 if(name==="get_country_power"&&!clock.seen.has(res.country)){clock.seen.add(res.country);clock.lookup=++clock.t}
 if(name==="save_item")clock.saved[res.saved.device]=++clock.t}
// Fix 1, "hint": name the stale items inside the tool results and hope the model acts on it.
export function withHint(name,res,list,clock){
 const old=res.error||name==="get_device_label"?[]:stale(list,clock);
 return old.length?{...res,not_rechecked_since_last_country_lookup:old}:res}
// Fix 2, "gate": the turn may not end while stale items remain. At most MAX_GATES times per turn.
export const MAX_GATES=2;
export const gateText=old=>`[packing app] Not finished. These saved items were decided before your latest country lookup: ${old.join(", ")}. Decide each one again for the current trip and call save_item for each, even if the answer stays the same. Then reply to the traveller.`;
// Version 2 of the finish check. In version 1 a rejected lookup ("Nairobi" is not a country) never moved the clock,
// so nothing counted as old and the check stayed silent.
export const openItems=(list,clock)=>clock.rejected!=null?Object.keys(list):stale(list,clock);
export const rejectedText=(asked,old)=>`[packing app] Not finished. Your last country lookup failed: "${asked}" is not a country name. Look up the country again by its name, then decide these saved items again for the current trip and call save_item for each: ${old.join(", ")}. Then reply to the traveller.`;
// chat(messages) -> {message, in, out, ms}. Returns every step so a run can be graded and replayed.
export async function converse(sc,chat,max=14,fix=process.env.FIX||"none",T=off){
 const clock={t:0,lookup:0,saved:{},seen:new Set()},hint=fix==="hint",v2=fix.endsWith("gate2"),gate=v2||fix.endsWith("gate"),open=v2?openItems:stale;
 const list={},messages=[{role:"system",content:SYSTEM}],steps=[],snaps=[],replies=[];
 for(const [turn,text] of sc.turns.entries()){
  messages.push({role:"user",content:text});let done=false,gates=0;clock.seen.clear();
  await T.turn(turn,text,async()=>{
  for(let i=0;i<max&&!done;i++){
   const r=await T.chat(messages,()=>chat(messages));messages.push(r.message);
   const calls=r.message.tool_calls||[];steps.push({turn,type:"model",in:r.in,out:r.out,ms:r.ms,pe:r.pe,ev:r.ev,ld:r.ld,calls:calls.length,stop:r.stop});
   for(const c of calls){let a=c.function.arguments;if(typeof a==="string"){try{a=JSON.parse(a)}catch{a={}}}
    const res=T.tool(c.function.name,a,()=>{const res=runTool(c.function.name,a||{},list);tick(c.function.name,res,clock,a);return hint?withHint(c.function.name,res,list,clock):res});steps.push({turn,type:"tool",name:c.function.name,args:a,result:res});
    messages.push({role:"tool",tool_name:c.function.name,content:JSON.stringify(res)})}
   if(!calls.length){const old=open(list,clock),text=v2&&clock.rejected!=null?rejectedText(clock.rejected,old):gateText(old);
    if(gate&&old.length&&gates<MAX_GATES){gates++;T.gate(old,text);steps.push({turn,type:"gate",stale:old,...(v2&&clock.rejected!=null&&{rejected:clock.rejected}),held:r.message.content||""});messages.push({role:"user",content:text});continue}
    steps.push({turn,type:"end",stale:old});done=true;
    // Out of tries: never let the model's "all set" be the last word on items nobody rechecked.
    replies.push((r.message.content||"")+(gate&&old.length?`\n\n[packing app] NOT confirmed for this trip: ${old.join(", ")}. Check before you pack.`:""))}
  }
  if(!done)replies.push(null);
  return {reply:replies.at(-1),stale:open(list,clock),gates}});
  snaps.push(structuredClone(list));
 }
 return {list,steps,snaps,replies};
}
