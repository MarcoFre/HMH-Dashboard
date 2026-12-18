import assert from "node:assert/strict";
const elements=new Map();
class Element extends EventTarget{
 constructor(tag){super();this.tag=tag;this.children=[];}
 append(el){this.children.push(el);}
 replaceChildren(){this.children=[];}
 querySelector(tag){return this.children.find(x=>x.tag===tag);}
 attachShadow(){return this.shadowRoot=new Element();}
 setAttribute(){}
 dataset={};
}
globalThis.HTMLElement=Element;
globalThis.document={createElement:t=>elements.has(t)?new (elements.get(t))():new Element(t)};
globalThis.customElements={get:t=>elements.get(t),define:(t,v)=>elements.set(t,v)};
await import("../home_assistant/www/hmh_dashboard/hmh-auto.js");
const S=elements.get("ll-strategy-dashboard-hmh-auto"),ed=S.getConfigElement();
const rows=["light.a","sensor.b","switch.c"].map(id=>({id,name:id,area:"sala"}));
rows.push({id:"switch.d",area:"studio",name:"D"});
let cfg={type:"custom:hmh-auto",dashboard_path:"hmh-automatica"};
const h={states:{"sensor.ha_dashboard_catalog":{state:"2",attributes:{catalogo:{areas:[{id:"sala",name:"Sala"},{id:"studio",name:"Studio"}]},entita:{entities:rows}}}},entities:{},labels:{}};
ed.setConfig(cfg);ed.hass=h;ed.addEventListener("config-changed",e=>{cfg=e.detail.config;ed.setConfig(cfg);});
const read=async()=>{const v=(await S.generate(cfg,h)).views;return v.find(a=>a.path==="area-sala").sections.flatMap(s=>s.cards.map(c=>c.entity).filter(Boolean));};
const main=()=>ed.shadowRoot.querySelector("main").children;
async function drag(){
 main()[0].ondragstart({dataTransfer:{setData(){}}});
 main().at(-1).ondrop({preventDefault(){}});
 await ed.refresh();
}
await ed.refresh();await drag();
assert.deepEqual(cfg.order.rooms,["area-studio","area-sala"]);
const sel=ed.shadowRoot.querySelector("select");sel.value="area-sala";sel.onchange();
await drag();
assert.deepEqual(await read(),["sensor.b","switch.c","light.a"]);
main()[1].querySelector("button").onclick();await ed.refresh();
assert.deepEqual(await read(),["switch.c","sensor.b","light.a"]);
rows.push({id:"sensor.new",area:"sala"});
h.states["sensor.ha_dashboard_catalog"]={...h.states["sensor.ha_dashboard_catalog"]};
assert.deepEqual(await read(),["switch.c","sensor.b","light.a","sensor.new"]);
ed.shadowRoot.querySelector("button").onclick();
assert.deepEqual(await read(),["light.a","sensor.b","sensor.new","switch.c"]);
assert.deepEqual(cfg.order.rooms,["area-studio","area-sala"]);
console.log("OK");
