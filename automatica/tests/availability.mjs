import assert from "node:assert/strict";
globalThis.HTMLElement=class {};
const elements=new Map();
globalThis.customElements={get:k=>elements.get(k),define:(k,v)=>elements.set(k,v)};
await import("../home_assistant/www/hmh_dashboard/hmh-auto.js");
const S=elements.get("ll-strategy-dashboard-hmh-auto"), config={dashboard_path:"hmh-automatica"};
const rows=[{id:"light.a",brightness_supported:true},{id:"sensor.b",device_class:"temperature"},
 {id:"binary_sensor.c",chip:true},{id:"sensor.d",battery_only:true},{id:"switch.e",power_entity:"sensor.f"}]
 .map(e=>({...e,name:e.id,area:"sala"}));
const src="sensor.ha_dashboard_catalog";
const base={entities:{"weather.home":{labels:["dash"]}},labels:{dash:{label_id:"dash",name:"HMH Dashboard"}},
 states:{[src]:{state:"1",attributes:{catalogo:{areas:[{id:"sala",name:"Sala"}]},entita:{entities:rows}}}}};
const set=(h,id,state)=>({...h,states:{...h.states,[id]:{state,attributes:{unit_of_measurement:"%"}}}});
const widgets=async h=>(await S.generate(config,h)).views.flatMap(v=>[...(v.badges||[]),...v.sections.flatMap(s=>s.cards)]).filter(c=>c.entity);
for(const id of [...rows.map(r=>r.id),"sensor.f","weather.home"]){
 const on=set(base,id,"on"), off=set(on,id,"off"), unknown=set(on,id,"unknown"), bad=set(on,id,"unavailable");
 const before=await widgets(on);
 assert(!S.shouldRegenerate(config,on,off));
 assert(!S.shouldRegenerate(config,on,unknown));
 assert(!S.shouldRegenerate(config,on,set(on,"sensor.unrelated","unavailable")));
 assert(S.shouldRegenerate(config,on,bad));
 const after=await widgets(bad);
 assert.deepEqual(before.map(c=>c.entity),after.map(c=>c.entity));
 assert(after.some(c=>c.entity===id));
 for(const c of after) assert.equal(!!c.card_mod?.style.includes("0.72"),c.entity===id);
 assert(S.shouldRegenerate(config,bad,off));
 assert.deepEqual(await widgets(off),before);
 const copy={...bad,states:{...bad.states,[src]:{...bad.states[src]}}};
 assert(!S.shouldRegenerate(config,bad,copy));
 assert(S.shouldRegenerate(config,copy,set(copy,id,"off")));
}
console.log("Availability OK");
