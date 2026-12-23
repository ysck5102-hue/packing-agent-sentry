// Sends one scripted conversation to a fake Sentry on this computer and inspects exactly what would leave it.
import test from "node:test";import assert from "node:assert/strict";import http from "node:http";import os from "node:os";import zlib from "node:zlib";
import {start,stop,tracer} from "./trace.mjs";import {converse,TOOLS,SYSTEM} from "./agent.mjs";import {scenarios} from "./scenarios.mjs";
test("spans reach Sentry with the right shape and no machine details",async()=>{
 const bodies=[];const srv=http.createServer((q,r)=>{const b=[];q.on("data",x=>b.push(x));q.on("end",()=>{let x=Buffer.concat(b);if(q.headers["content-encoding"]==="gzip")x=zlib.gunzipSync(x);bodies.push(x.toString());r.end("{}")})});
 await new Promise(r=>srv.listen(0,"127.0.0.1",r));start(`http://key@127.0.0.1:${srv.address().port}/1`);
 const call=(name,a)=>({id:"c"+name,function:{name,arguments:a}}),save=(d,x,...ad)=>call("save_item",{device:d,decision:x,adapters:ad,reason:"r"}),US=[save("phone charger","pack"),save("curling iron","pack"),save("hair dryer","leave_home")];
 const run=async(arm,rest)=>{const q=[[call("get_country_power",{country:"USA"}),...US],[],...rest].map(c=>({message:{role:"assistant",content:c.length?"":"done",tool_calls:c},in:100,out:10,stop:"stop"}));
  return converse(scenarios[0],async()=>q.shift(),14,arm,tracer({model:"qwen3.5:4b",arm,scenario:"d1",wording:"direct",conversation:"conv-"+arm},TOOLS,SYSTEM))};
 const uk=call("get_country_power",{country:"UK"});
 await run("none",[[uk,call("get_device_label",{device:"toaster"})],[]]);await run("gate",[[uk],[],[save("phone charger","pack","G"),save("curling iron","leave_home"),save("hair dryer","leave_home")],[]]);
 const done=await stop();srv.close();assert.equal(done.sent[200],bodies.length);assert.equal(Object.keys(done.sent).length,1);const raw=bodies.join("\n");if(process.env.DUMP)console.log(raw);
 const spans=raw.split("\n").filter(Boolean).map(l=>JSON.parse(l)).flatMap(x=>x.items||[]).filter(x=>x.span_id);
 const at=(s,k)=>s.attributes[k]?.value,by=op=>spans.filter(s=>at(s,"sentry.op")===op);
 const turns=by("gen_ai.invoke_agent");assert.equal(turns.length,4);assert.equal(new Set(turns.map(s=>s.trace_id)).size,4);
 assert.deepEqual(turns.map(s=>at(s,"gen_ai.conversation.id")).sort(),["conv-gate","conv-gate","conv-none","conv-none"]);
 assert.deepEqual(turns.map(s=>[at(s,"packing.setting"),at(s,"packing.stale_items"),s.status]).filter(x=>x[2]==="error"),[["none",3,"error"]]);
 assert.equal(spans.filter(s=>at(s,"gen_ai.tool.name")==="finish_check").length,1);assert.equal(by("gen_ai.execute_tool").filter(s=>s.status==="error").length,1);
 for(const s of [...by("gen_ai.chat"),...by("gen_ai.execute_tool")]){assert.ok(turns.some(t=>t.trace_id===s.trace_id&&t.span_id===s.parent_span_id));assert.ok(at(s,"gen_ai.conversation.id"))}
 assert.equal(at(by("gen_ai.chat")[0],"gen_ai.usage.input_tokens"),100);
 for(const bad of [os.hostname(),os.userInfo().username,os.homedir()])assert.ok(!raw.toLowerCase().includes(bad.toLowerCase()),"would leak a machine or user name");
});
