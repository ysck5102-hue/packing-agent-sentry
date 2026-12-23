// Sentry Agent Tracing for the packing agent. One trace per traveller message, one conversation per trip.
import * as Sentry from "@sentry/node";
const AGENT="packing-assistant",J=JSON.stringify;
export function start(dsn=process.env.SENTRY_DSN){if(!dsn)throw Error("SENTRY_DSN is empty. Put it in sentry.env.");
 // Only what the spans need: the default set would also send machine details and file paths.
 Sentry.init({dsn,transport:counted,tracesSampleRate:1,environment:process.env.SENTRY_ENVIRONMENT||"experiment",release:"packing-agent@1",serverName:"local",defaultIntegrations:false,integrations:Sentry.getDefaultIntegrations({}).filter(i=>i.name==="ConversationId")});}
// HTTP status of every delivery, so a rejected or rate-limited batch cannot go unnoticed.
const sent={},count=k=>{sent[k]=(sent[k]||0)+1};
const counted=o=>{const t=Sentry.makeNodeTransport(o);return {...t,send:e=>Promise.resolve(t.send(e)).then(x=>{count(x?.statusCode??"no status");return x},x=>{count("error: "+(x?.code||x?.message));throw x})}};
export const stop=async()=>{const flushed=await Sentry.close(20000);return {flushed,sent}};
const part=m=>m.role==="tool"?{role:"tool",parts:[{type:"tool_call_response",name:m.tool_name,content:m.content}]}:
 {role:m.role,parts:[m.thinking&&{type:"reasoning",content:m.thinking},m.content&&{type:"text",content:m.content},...(m.tool_calls||[]).map(c=>({type:"tool_call",id:c.id,name:c.function.name,arguments:c.function.arguments}))].filter(Boolean)};
const base=(op,x)=>({"gen_ai.operation.name":op,"gen_ai.agent.name":AGENT,...x});
// meta: {model, arm, conversation, scenario, wording}
export const tracer=(meta,tools,system)=>{
 const tag={"packing.setting":meta.arm,"packing.scenario":meta.scenario,"packing.wording":meta.wording};
 const defs=J(tools.map(t=>({type:"function",...t.function})));
 return {
  turn:(n,text,f)=>Sentry.withIsolationScope(()=>{Sentry.setConversationId(meta.conversation);
   return Sentry.startNewTrace(()=>Sentry.startSpan({op:"gen_ai.invoke_agent",name:"invoke_agent "+AGENT,attributes:base("invoke_agent",{...tag,"packing.turn":n+1,"gen_ai.request.model":meta.model,"gen_ai.input.messages":J([part({role:"user",content:text})])})},async span=>{
    const end=await f();
    span.setAttributes({"gen_ai.output.messages":J([part({role:"assistant",content:end.reply??""})]),"packing.stale_items":end.stale.length,"packing.stale_names":end.stale.join(", "),"packing.gate_fired":end.gates});
    // The run "succeeded" as far as HTTP is concerned. Mark it failed when it leaves old decisions unchecked.
    if(end.stale.length||end.reply===null){span.setStatus({code:2,message:"internal_error"});span.setAttribute("error.type",end.reply===null?"no_final_answer":"stale_items_left")}
    return end}))}),
  chat:(messages,f)=>Sentry.startSpan({op:"gen_ai.chat",name:"chat "+meta.model,attributes:base("chat",{...tag,"gen_ai.provider.name":"ollama","gen_ai.request.model":meta.model,"gen_ai.response.model":meta.model,"packing.thinking":meta.arm.includes("think"),"gen_ai.system_instructions":system,"gen_ai.tool.definitions":defs,"gen_ai.input.messages":J(messages.filter(m=>m.role!=="system").map(part))})},async span=>{
    const r=await f();
    span.setAttributes({"gen_ai.output.messages":J([part(r.message)]),"gen_ai.usage.input_tokens":r.in,"gen_ai.usage.output_tokens":r.out,"gen_ai.usage.total_tokens":(r.in||0)+(r.out||0),"gen_ai.response.finish_reasons":J([r.message.tool_calls?.length?"tool_calls":r.stop||"stop"])});
    return r}),
  tool:(name,args,f)=>Sentry.startSpan({op:"gen_ai.execute_tool",name:"execute_tool "+name,attributes:base("execute_tool",{...tag,"gen_ai.tool.name":name,"gen_ai.tool.call.arguments":J(args??{})})},span=>{
    const res=f();span.setAttribute("gen_ai.tool.call.result",J(res));
    if(res.error){span.setStatus({code:2,message:"invalid_argument"});span.setAttribute("error.type","tool_rejected_input")}
    return res}),
// The gate is our code, not a model decision. It is recorded as a tool span because Conversations only shows gen_ai spans.
  gate:(stale,text)=>Sentry.startSpan({op:"gen_ai.execute_tool",name:"execute_tool finish_check",attributes:base("execute_tool",{...tag,"gen_ai.tool.name":"finish_check","gen_ai.tool.description":"Run by the app, not the model, whenever the model tries to end its turn with unchecked items.","gen_ai.tool.call.arguments":J({unchecked:stale}),"gen_ai.tool.call.result":text,"packing.gate":true,"packing.stale_names":stale.join(", ")})},()=>{}),
 }};
