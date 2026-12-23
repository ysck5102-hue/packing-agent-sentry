// Fix for the rejected lookups: the first version of the tool only said "Country name in English",
// and the model passed the city the traveller had named. Same tool, clearer contract.
import {TOOLS} from "./agent.mjs";
export const TOOLS_COUNTRY=structuredClone(TOOLS);
const f=TOOLS_COUNTRY.find(t=>t.function.name==="get_country_power").function;
f.description="Plug types and mains voltage of a country. Does not accept cities.";
f.parameters.properties.country.description="Country name in English, never a city. If the traveller names only a city, pass the country that city is in.";
export const toolsFor=arm=>arm.startsWith("country-")?TOOLS_COUNTRY:TOOLS;
