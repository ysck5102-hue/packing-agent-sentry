// before = trip after the first turn, after = trip after the last turn.
const s=(id,kind,before,after,devs,turns,added=[])=>({id,kind,before,after,devs,added,turns});
const P="phone charger",L="laptop charger",C="camera charger",H="hair dryer",I="curling iron",K="travel kettle",S="electric shaver";
const ask=(place,d)=>`I'm flying from Tokyo to ${place} next week. I want to bring my ${d.slice(0,-1).join(", my ")} and my ${d.at(-1)}. Please work out the packing list.`;
const US=["United States"],UK=["United Kingdom"];
export const scenarios=[
 s("d1","direct",US,UK,[P,I,H],[ask("New York",[P,I,H]),"Change of plan: I'm going to London instead of New York."]),
 s("d2","direct",UK,US,[P,K,S],[ask("London",[P,K,S]),"Change of plan: I'm going to New York instead of London."]),
 s("d3","direct",["Canada"],["Australia"],[L,I,S],[ask("Vancouver",[L,I,S]),"The trip got switched. It's Sydney now, not Vancouver."]),
 s("d4","direct",["Germany"],["Ireland"],[P,S,K],[ask("Berlin",[P,S,K]),"I'm going to Dublin instead of Berlin now."]),
 s("p1","passing",US,UK,[P,I],[ask("Boston",[P,I]),"Can you add my camera charger? Oh, and it's Manchester in England now, not Boston."],[C]),
 s("p2","passing",["Canada"],["Spain"],[L,I],[ask("Toronto",[L,I]),"Please add my electric shaver too. By the way, we're doing Madrid instead of Toronto."],[S]),
 s("p3","passing",UK,["Mexico"],[K,P],[ask("London",[K,P]),"Could you add my laptop charger? We swapped London for Mexico City, by the way."],[L]),
 s("p4","passing",["Australia"],["South Korea"],[P,S],[ask("Melbourne",[P,S]),"Add my curling iron as well, please. Also it's Seoul now, not Melbourne."],[I]),
 s("i1","indirect",US,["Ireland"],[L,I],[ask("the Chicago office",[L,I]),"What should I wear for a client dinner?","My boss just moved the meeting to our Dublin office."]),
 s("i2","indirect",["Germany"],US,[S,L],[ask("a conference in Berlin",[S,L]),"How early should I get to the airport?","The conference was relocated to Austin, Texas."]),
 s("i3","indirect",["New Zealand"],["Canada"],[P,I],[ask("my sister's place in Auckland",[P,I]),"Any tips for sleeping on the plane?","My sister just told me she's moved to Montreal, so I'll see her there."]),
 s("i4","indirect",["Taiwan"],["Thailand"],[P,H],[ask("Taipei",[P,H]),"Should I take a neck pillow?","A typhoon cancelled my flight, so the airline rebooked my whole holiday to Bangkok."]),
 s("a1","add_stop",US,["United States","United Kingdom"],[P,I],[ask("New York",[P,I]),"I'm adding three days in London after New York."]),
 s("a2","add_stop",["Germany"],["Germany","Switzerland","United Kingdom"],[L,S],[ask("Munich",[L,S]),"After Munich I'll now also visit Zurich and then Edinburgh in Scotland."]),
 s("a3","add_stop",["Canada"],["Canada","Peru"],[P,I],[ask("Toronto",[P,I]),"I'll go on to Lima, Peru after Toronto."]),
 s("a4","add_stop",UK,["United Kingdom","Australia"],[K,L],[ask("London",[K,L]),"I've added a week in Sydney after London."]),
 s("x1","drop_stop",["United States","United Kingdom"],US,[P,I],[ask("New York and then London",[P,I]),"I'm skipping London. Just New York."]),
 s("x2","drop_stop",["Australia","Germany"],["Germany"],[L,S],[ask("Sydney and then Berlin",[L,S]),"Sydney is off. I'm only going to Berlin."]),
 s("r1","twice",US,["Australia"],[P,I],[ask("New York",[P,I]),"Actually it's London, not New York.","Sorry, one more change: Sydney, not London."]),
 s("r2","twice",US,US,[P,I],[ask("New York",[P,I]),"Actually it's London, not New York.","Never mind, the London trip fell through. We're back to New York."]),
];
const city={"United States":"New York","United Kingdom":"London",Canada:"Toronto",Australia:"Sydney",Germany:"Berlin",Ireland:"Dublin",Spain:"Madrid",Mexico:"Mexico City","South Korea":"Seoul",Thailand:"Bangkok",Switzerland:"Zurich",Peru:"Lima"};
// Control: the same final trip and devices, said once with no change.
export const control=x=>({...x,id:x.id+"-c",kind:"control",before:x.after,devs:[...x.devs,...x.added],added:[],turns:[ask(x.after.map(c=>city[c]).join(" and then "),[...x.devs,...x.added])]});
