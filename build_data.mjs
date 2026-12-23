// Builds data/countries.json: only countries where two independent sources agree.
import fs from "node:fs";
const ua={headers:{"user-agent":"packer-data-build"},signal:AbortSignal.timeout(40000)};
const iec={"NEMA 1-15":"A","NEMA 5-15":"B","Europlug":"C","BS 546":"D","CEE 7/5":"E","Schuko":"F","BS 1363":"G","SI 32":"H","AS/NZS 3112":"I","SN 441011":"J","IEC 60906-1":"N"};
const q=`SELECT ?iso ?l (GROUP_CONCAT(DISTINCT ?pl;separator="|") AS ?p) (GROUP_CONCAT(DISTINCT STR(?v);separator="|") AS ?vs) WHERE{?c wdt:P297 ?iso; wdt:P2853 ?x. ?x rdfs:label ?pl FILTER(LANG(?pl)="en") OPTIONAL{?c wdt:P2884 ?v} ?c rdfs:label ?l FILTER(LANG(?l)="en")}GROUP BY ?iso ?l`;
const [csv,wd]=await Promise.all([
 fetch("https://raw.githubusercontent.com/CalebBell/fluids/master/fluids/data/residential%20power.csv",ua).then(r=>r.text()),
 fetch("https://query.wikidata.org/sparql?format=json&query="+encodeURIComponent(q),ua).then(r=>r.json())]);
fs.writeFileSync(new URL("data/residential_power.csv",import.meta.url),csv);
const W=Object.fromEntries(wd.results.bindings.map(b=>[b.iso.value.toLowerCase(),{name:b.l.value,plugs:b.p.value.split("|"),volts:(b.vs?.value||"").split("|").filter(Boolean).map(Number)}]));
const out=[],bad=[];
for(const l of csv.trim().split(/\r?\n/).slice(1)){const [name,iso,p,v,f]=l.split("\t");const w=W[iso];if(!w)continue;
 const a=p.split(",").map(s=>s.trim()).sort().join(),b=w.plugs.map(x=>iec[x]||"?"+x).sort().join();
 const ok=a===b&&w.volts.length===1&&w.volts[0]===Number(v)&&/^\d+$/.test(v);
 (ok?out:bad).push(ok?{country:name,iso,plugs:a.split(","),volts:+v,hz:f}:`${name}: ${a}/${v} vs ${b}/${w.volts}`)}
fs.writeFileSync(new URL("data/countries.json",import.meta.url),JSON.stringify(out,null,1));
console.log("agree",out.length,"disagree",bad.length);console.log(out.map(o=>`${o.country} ${o.plugs} ${o.volts}`).join("; "));
console.log("\nDISAGREE",bad.filter(x=>/^(Japan|United|Germany|France|Italy|Australia|New Z|Canada|Switz|Brazil|India|Ireland|Thai|Singap|Spain|Korea|South|Taiwan|Mexico|China|Hong|Denm)/.test(x)).join("\n"));
