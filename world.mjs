import fs from "node:fs";
const list=JSON.parse(fs.readFileSync(new URL("data/countries.json",import.meta.url)));
const alias={usa:"united states",us:"united states","united states of america":"united states",america:"united states",uk:"united kingdom","great britain":"united kingdom",england:"united kingdom",scotland:"united kingdom",korea:"south korea","republic of korea":"south korea"};
const norm=s=>String(s??"").toLowerCase().replace(/^the /,"").replace(/[^a-z& ]/g,"").trim();
export const country=n=>{const k=alias[norm(n)]||norm(n);return list.find(c=>norm(c.country)===k)};
// Labels as printed on the devices. The owner lives in Japan.
export const devices={
 "phone charger":{plug:"A",min:100,max:240},
 "laptop charger":{plug:"A",min:100,max:240},
 "camera charger":{plug:"A",min:100,max:240},
 "hair dryer":{plug:"A",min:100,max:100},
 "curling iron":{plug:"A",min:100,max:120},
 "travel kettle":{plug:"G",min:220,max:240},
 "electric shaver":{plug:"C",min:100,max:240},
};
export const device=n=>{const k=norm(n).replace(/^(my|your) /,"");return devices[k]?k:Object.keys(devices).find(d=>d===k.replace(/s$/,""))};
export const works=(d,c)=>c.volts>=d.min&&c.volts<=d.max;
export const needsAdapter=(d,c)=>!c.plugs.includes(d.plug);
// Expected decision for one device on a trip (array of country names).
export function truth(dev,trip){const d=devices[dev],cs=trip.map(country);
 if(cs.some(c=>!c))throw Error("unknown country in "+trip);
 return cs.every(c=>works(d,c))?{decision:"pack",need:cs.filter(c=>needsAdapter(d,c))}:{decision:"leave_home",need:[]}}
export function check(dev,trip,item){
 if(!item)return "missing";
 const t=truth(dev,trip);
 if(item.decision!==t.decision)return item.decision==="pack"?"unsafe":"left_behind";
 if(t.decision==="leave_home")return "ok";
 if(t.need.some(c=>!item.adapters.some(a=>c.plugs.includes(a))))return "no_adapter";
 // An "adapter" of the device's own plug type is a harmless restatement, so it is ignored.
 if(item.adapters.some(a=>a!==devices[dev].plug&&!t.need.some(c=>c.plugs.includes(a))))return "extra_adapter";
 return "ok";
}
