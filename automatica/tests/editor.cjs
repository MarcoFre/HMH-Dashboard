const {chromium}=require("playwright"),assert=require("node:assert/strict"),path=require("node:path");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:["--no-sandbox"]});
 try{
 const p=await browser.newPage();p.setDefaultTimeout(3500);
 p.on("pageerror",console.error);
 await p.addScriptTag({path:path.resolve(__dirname,"../home_assistant/www/hmh_dashboard/hmh-auto.js"),type:"module"});
 await p.evaluate(async()=>{
 const S=await customElements.whenDefined("ll-strategy-dashboard-hmh-auto");
 const ed=S.getConfigElement();
 const rows=["light.a","sensor.b","switch.c"].map(id=>({id,name:id,area:"sala"}));
 rows.push({id:"switch.d",area:"studio",name:"D"});
 window.cfg={type:"custom:hmh-auto",dashboard_path:"hmh-automatica"};
 window.h={states:{"sensor.ha_dashboard_catalog":{state:"2",attributes:{catalogo:{areas:[{id:"sala",name:"Sala"},{id:"studio",name:"Studio"}]},entita:{entities:rows}}}},entities:{},labels:{}};
 ed.setConfig(cfg);ed.hass=h;ed.addEventListener("config-changed",e=>{window.cfg=e.detail.config;ed.setConfig(cfg);});
 document.body.append(ed);
 window.read=async()=>{const v=(await S.generate(cfg,h)).views;return v.find(a=>a.path==="area-sala").sections.flatMap(s=>s.cards.map(c=>c.entity).filter(Boolean));};
 });
 const rows=p.locator("main div");
 await rows.first().dragTo(rows.last());
 assert.deepEqual(await p.evaluate(()=>cfg.order.rooms),["area-studio","area-sala"]);
 await p.locator("select").selectOption("area-sala");
 await rows.first().dragTo(rows.last());
 assert.deepEqual(await p.evaluate(()=>read()),["sensor.b","switch.c","light.a"]);
 await rows.nth(1).locator("button").first().click();
 assert.deepEqual(await p.evaluate(()=>read()),["switch.c","sensor.b","light.a"]);
 await p.getByText("Ripristina ordine automatico").click();
 assert.deepEqual(await p.evaluate(()=>read()),["light.a","sensor.b","switch.c"]);
 console.log("OK drag, touch controls, reset");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
