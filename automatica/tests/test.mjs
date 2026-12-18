import assert from "node:assert/strict";
import fs from "node:fs";
let S;
globalThis.HTMLElement=class {};
globalThis.customElements={get:()=>S,define:(tag,v)=>S=v};
await import("../home_assistant/www/hmh_dashboard/hmh-auto.js");
const config={dashboard_path:"hmh-automatica"};
const sensor="sensor.ha_dashboard_catalog";
const build=(rows,areas=[{id:"sala",name:"Sala"}])=>({catalogo:"json:"+JSON.stringify({areas}),entita:"json:"+JSON.stringify({entities:rows})});
const make=attributes=>({states:{[sensor]:{attributes,state:"1"}},entities:{},labels:{}});
const gen=h=>S.generate(config,h);
const row={id:"light.a",name:"A",area:"sala",brightness_supported:true};
const x=make(build([row])), empty=make(build([]));
const change=(h,attrs)=>({...h,states:make(attrs).states});
assert.equal((await gen(x)).views.length,2);
assert.equal((await gen(empty)).views.length,1);
assert.equal(S.shouldRegenerate(config,x,change(x,build([{...row,state:"on"}]))),false);
assert.equal(S.shouldRegenerate(config,x,change(x,build([]))),true);
assert.equal(S.shouldRegenerate(config,x,change(x,build([{...row,area:"studio"}]))),true);
assert.equal((await gen(make(build([{...row,area:"studio"}])))).views[1].path,"area-studio");
assert.equal((await gen(make(build([{...row,chip:true}])))).views[1].badges.length,1);
assert.equal((await gen(make({}))).views.length,1);
for(const [d,suffix] of [["weather",""],["image"," Sfondo"],["calendar"," Calendario"],["sensor"," Energia Ingresso"]]){
 const h=make(build([row]));
 h.labels.a={label_id:"a",name:"HMH Dashboard"+suffix};
 h.entities[d+".test"]={labels:["a"]};
 if(d==="image"){
   const picture=state=>({state,attributes:{entity_picture:"/api/image_proxy/image.test?demo=1"}});
   h.states["image.test"]=picture("v1");
   const result=await gen(h);
   assert.equal(result.views[0].background.image,"/api/image_proxy/image.test?demo=1&hmh_v=v1");
   assert.equal(result.views[0].background.size,"cover");
   assert(!JSON.stringify(result.views[0].sections).includes("image.test"));
   assert(!result.views[1].background);
   const next=state=>({...h,states:{...h.states,"image.test":picture(state)}});
   assert(S.shouldRegenerate(config,h,next("v2")));
   assert(!S.shouldRegenerate(config,h,next("v1")));
   assert(S.shouldRegenerate(config,h,next("unavailable")));
   assert(!(await gen(next("unavailable"))).views[0].background);
   assert(S.shouldRegenerate(config,next("unavailable"),h));
 }
 assert(JSON.stringify(await gen(h)).includes(d+".test"));
 h.entities[d+".test"].labels=[];
 assert(!JSON.stringify(await gen(h)).includes(d+".test"));
}
if(process.argv[2]){
 const attrs=JSON.parse(fs.readFileSync(process.argv[2]));
 const rows=JSON.parse(attrs.entita.slice(5)).entities;
 const result=await gen(make(attrs));
 const paths=result.views.map(v=>v.path);
 assert.equal(new Set(paths).size,paths.length);
 const cards=result.views.filter(v=>v.subview).flatMap(v=>[...v.badges,...v.sections.flatMap(s=>s.cards)]);
 for(const e of rows) assert.equal(cards.filter(c=>c.entity===e.id).length,1,e.id);
 for(const e of rows.filter(e=>e.power_entity)) assert(cards.some(c=>c.entity===e.power_entity));
 console.log(rows.length,paths.length, result.views.filter(v=>v.subview).length);
}
console.log("OK");
{
 const h=make(build([row]));
 for(const [id,suffix] of [["weather.a",""],["sensor.p"," Energia Ingresso"],["calendar.a"," Calendario"],["calendar.b"," Calendario"]]){
   h.labels[id]={label_id:id,name:"HMH Dashboard"+suffix};
   h.entities[id]={labels:[id]};
 }
 const sections=async()=> (await gen(h)).views[0].sections.map(s=>s.cards);
 const cards=await sections();
 assert.deepEqual(cards.map(s=>s[0].heading),["Stanze","Meteo","Ingresso rete"]);
 assert.deepEqual(cards[1].map(c=>c.type),["heading","weather-forecast","heading","calendar"]);
 assert.deepEqual(cards[1][3].entities,["calendar.a","calendar.b"]);
 delete h.entities["weather.a"];
 assert.equal((await sections())[1][0].heading,"Agenda");
 delete h.entities["calendar.a"];delete h.entities["calendar.b"];
 assert.equal((await sections()).length,2);
 console.log("Casa OK");
}
