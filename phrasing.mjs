// Same trip change, same added device, same correct answer. Only the wording/order differs.
const P="phone charger",L="laptop charger",C="camera charger",I="curling iron",S="electric shaver",US=["United States"];
const H="hair dryer",K="travel kettle";
const cores=[["q1",US,["United Kingdom"],"Boston","Manchester in England",[P,I],C],["q2",["Canada"],["Spain"],"Toronto","Madrid",[L,I],S],["q3",["Australia"],["South Korea"],"Melbourne","Seoul",[P,S],L],["q4",US,["Ireland"],"Chicago","Dublin",[L,I],P],["q5",["Taiwan"],["Germany"],"Taipei","Berlin",[P,I],L],["q6",["New Zealand"],["Canada"],"Auckland","Montreal",[L,S],P]];
const build=cores=>cores.flatMap(([id,before,after,a,b,devs,add])=>{const first=`I'm flying from Tokyo to ${a} next week. I want to bring my ${devs[0]} and my ${devs[1]}. Please work out the packing list.`;
 const v=(k,turns)=>({id:`${id}-${k}`,kind:k,before,after,devs,added:[add],turns:[first,...turns]});
 return [v("separate",[`Please add my ${add} too.`,`Change of plan: I'm going to ${b} instead of ${a}.`]),
  v("change_first",[`Change of plan: I'm going to ${b} instead of ${a}. Please add my ${add} too.`]),
  v("in_passing",[`Please add my ${add} too. By the way, it's ${b} now instead of ${a}.`])]});

export const phrasing=build(cores);
// Held-out trips: written before the gate was first run, never used to tune it.
const UK=["United Kingdom"];
const fresh=[["h1",UK,["Canada"],"Leeds","Halifax in Canada",[K,P],C],["h2",["Germany"],["Canada"],"Hamburg","Calgary",[S,L],P],["h3",["Mexico"],["Australia"],"Mexico City","Perth",[I,C],L],["h4",["Ireland"],["Taiwan"],"Cork","Taipei",[K,S],C],["h5",["Canada"],["Thailand"],"Ottawa","Chiang Mai",[I,P],S],["h6",US,["Switzerland"],"Seattle","Geneva",[C,I],P],["h7",["Spain"],["New Zealand"],"Seville","Wellington",[P,S],C],["h8",["South Korea"],UK,"Busan","Glasgow",[L,C],S]];
export const holdout=build(fresh);
// Final trips for the published experiment. Frozen on 22 Dec 2026, after the gate's last code change and before any run on them.
const one=x=>[x];
export const final=build([
 ["f01",US,one("Norway"),"Miami","Oslo",[P,I],C],["f02",one("Costa Rica"),one("Greece"),"San José in Costa Rica","Athens in Greece",[L,I],S],
 ["f03",one("Colombia"),one("Kenya"),"Bogotá","Nairobi",[C,S],P],["f04",one("Cyprus"),one("Ecuador"),"Nicosia","Quito",[K,L],C],
 ["f05",one("Netherlands"),one("Fiji"),"Amsterdam","Suva in Fiji",[P,S],L],["f06",one("Canada"),one("Portugal"),"Winnipeg","Lisbon",[I,L],P],
 ["f07",one("Hungary"),one("Bahamas"),"Budapest","Nassau in the Bahamas",[S,P],C],["f08",one("Taiwan"),one("Austria"),"Kaohsiung","Vienna",[I,C],L],
 ["f09",one("Ireland"),one("Egypt"),"Galway","Cairo",[L,S],P],["f10",US,one("China"),"Atlanta","Shanghai",[I,P],S],
 ["f11",one("Mexico"),one("Finland"),"Guadalajara","Helsinki",[C,L],I],["f12",one("Uganda"),one("Canada"),"Kampala","Edmonton",[K,S],P]]);
// Trips for version 2 of the finish check. Frozen on 23 Dec 2026, before any run on them.
// Every place is named by city only, because the hole in version 1 opened when the model looked up a city.
export const cities=build([
 ["g01",US,one("Croatia"),"Denver","Zagreb",[P,I],C],["g02",one("Canada"),one("Latvia"),"Quebec City","Riga",[I,C],L],
 ["g03",one("Mexico"),one("Estonia"),"Monterrey","Tallinn",[L,I],S],["g04",one("Germany"),one("Nicaragua"),"Cologne","Managua",[K,S],P],
 ["g05",UK,one("Honduras"),"Bristol","Tegucigalpa",[K,L],C],["g06",one("Taiwan"),one("Turkey"),"Tainan","Istanbul",[P,I],S],
 ["g07",one("Spain"),one("El Salvador"),"Bilbao","San Salvador",[S,K],L],["g08",US,one("Paraguay"),"Portland","Asunción",[I,L],P],
 ["g09",one("Canada"),one("Bulgaria"),"Regina","Sofia",[P,C],I],["g10",one("Ireland"),one("Venezuela"),"Limerick","Caracas",[K,P],S],
 ["g11",one("Mexico"),one("Serbia"),"Cancún","Belgrade",[C,I],L],["g12",one("Norway"),one("Barbados"),"Bergen","Bridgetown",[S,P],C]]);
