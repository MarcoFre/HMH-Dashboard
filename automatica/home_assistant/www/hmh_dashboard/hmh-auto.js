// HMH Dashboard · native Lovelace strategy 1.3.2
const tag = "ll-strategy-dashboard-hmh-auto";
const cache = new WeakMap();
const domain = id => id.split(".")[0];
const decode = s => typeof s === "string" ? JSON.parse(s.replace(/^json:/,"")) : s;

function catalog(c,h) {
  const state = h.states[c.catalog || "sensor.ha_dashboard_catalog"];
  if (!state || ["unavailable","unknown"].includes(state.state)) return null;
  if (cache.has(state)) return cache.get(state);
  try {
    const areas = decode(state.attributes.catalogo).areas;
    const {entities} = decode(state.attributes.entita);
    const rows = entities.map(e => {
      const {id,area,name,chip,device_class,device,device_name,group_section,power_entity,
        brightness_supported,speed_supported,cover_open,cover_close,cover_stop,battery_only} = e;
      return {id,area,name,chip,device_class,device,device_name,group_section,power_entity,
        brightness_supported,speed_supported,cover_open,cover_close,cover_stop,battery_only};
    });
    const data = {areas: areas.map(({id,name,icon})=>({id,name,icon})),rows};
    cache.set(state,{...data,key:JSON.stringify(data)});
    return cache.get(state);
  } catch { return null; }
}
async function labelsFor(h){
  let labels=h.labels;
  if(!labels || !Object.keys(labels).length){
    try { labels=await h.callWS({type:"config/label_registry/list"}); }
    catch { labels=[]; }
  }
  const names=new Map(Object.values(labels).map(l=>[l.label_id,l.name.trim().toLowerCase()]));
  const registry=Object.entries(h.entities || {});
  return (suffix,d)=>registry.filter(([id,e])=>domain(id)===d &&
    e.labels?.some(label=>names.get(label)==="hmh dashboard"+suffix)).map(([id])=>id).sort();
}
const grid = cards=>({type:"grid",cards});
const title = (heading,icon)=>({type:"heading",heading,...(icon?{icon}:{})});
const tile = (entity,name)=>({type:"tile",entity,grid_options:{columns:6},...(name?{name}:{})});
const wide={columns:12};
const palette={temperature:"deep-orange",humidity:"blue",pm25:"teal",illuminance:"amber",power:"indigo"};
const symbols={light:"lightbulb-group",cover:"blinds",climate:"thermostat",fan:"fan",sensor:"chart-line",
  switch:"power-socket-eu",binary_sensor:"door",alarm_control_panel:"shield-home"};
function graph(entity,name,color,columns=6){
  return {type:"sensor",entity,name,graph:"line",hours_to_show:12,detail:2,color,grid_options:{columns}};
}
function pack(blocks){
  const sections=[];
  let cards=[],height=0;
  for(const block of blocks){
    const size=1+Math.ceil(block.slice(1).reduce((n,c)=>n+(c.type==="thermostat"?6:
      c.type==="sensor"?1.5:c.features?2:c.grid_options?.columns===12?1:0.5),0));
    if(height && height+size>10){sections.push(grid(cards));cards=[];height=0;}
    cards.push(...block);height+=size;
  }
  if(cards.length) sections.push(grid(cards));
  return sections;
}
function card(e,h) {
  const d=domain(e.id), base=tile(e.id,e.name);
  if(d==="climate") return {...base,type:"thermostat",grid_options:wide};
  if(d==="sensor" && ["temperature","humidity","pm25","illuminance"].includes(e.device_class))
    return graph(e.id,e.name,palette[e.device_class]);
  if(d==="alarm_control_panel") base.grid_options=wide;
  if(d==="light") base.color="amber";
  if(d==="switch" || d==="input_boolean") base.color="teal";
  if(d==="fan") base.color="cyan";
  if(d==="binary_sensor") base.color=["door","window","problem"].includes(e.device_class)?"orange":"blue";
  if(d==="sensor" && e.device_class==="power") base.color="indigo";
  if(d==="weather") return {...base,type:"weather-forecast",show_forecast:false};
  const features=[];
  if(d==="light" && e.brightness_supported) features.push({type:"light-brightness"});
  if(d==="fan" && e.speed_supported) features.push({type:"fan-speed"});
  if(d==="cover"){
    if(e.cover_open || e.cover_close || e.cover_stop) features.push({type:"cover-open-close"});
    if((h.states[e.id]?.attributes.supported_features || 0)&4) features.push({type:"cover-position"});
  }
  if(["button","alarm_control_panel"].includes(d)){
    base.tap_action={action:"more-info"};
    base.icon_tap_action={action:"more-info"};
  }
  return features.length ? {...base,features,grid_options:{columns:12}} : base;
}
const groups={light:"Luci",switch:"Interruttori",input_boolean:"Interruttori",cover:"Tende e tapparelle",
  climate:"Clima",fan:"Ventilazione",alarm_control_panel:"Sicurezza",binary_sensor:"Stati",
  sensor:"Sensori",button:"Comandi",number:"Regolazioni",input_number:"Regolazioni"};
// Decorate only the affected native widgets. No per-card template subscriptions.
const offline=(h,id)=>h.states[id]?.state==="unavailable";
const watched=new WeakMap();
function markAvailability(views,h,data){
  const ids=new Set();
  function mark(c,badge=false){
    if(!c.entity) return;
    ids.add(c.entity);
    if(!offline(h,c.entity)) return;
    const target=badge?":host":"ha-card";
    c.card_mod={style:target+" { opacity: 0.72 !important; filter: saturate(0.55); transition: opacity 180ms ease; }"};
    // Keep the native, localized state visible. A gauge cannot render a non-number.
    if(c.type==="gauge") {
      const replacement=tile(c.entity,c.name);
      Object.assign(c,replacement,{grid_options:{columns:6,rows:3},vertical:true});
      delete c.min; delete c.max; delete c.severity;
    }
    if(badge) c.show_state=true;
    if(c.type==="tile"){
      c.state_content="state";
      c.tap_action={action:"more-info"};
      c.icon_tap_action={action:"more-info"};
      c.hold_action={action:"more-info"};
    }
  }
  for(const view of views){
    for(const b of view.badges||[]) mark(b,true);
    for(const section of view.sections) for(const c of section.cards) mark(c);
  }
  watched.set(data,ids);
}
function availabilityChanged(a,b,old,h){
  if(!a || !b || old.states===h.states) return false;
  const ids=watched.get(a);
  if(ids){
    if(a!==b) watched.set(b,ids);
    for(const id of ids) if(offline(old,id)!==offline(h,id)) return true;
    return false;
  }
  return b.rows.some(e=>offline(old,e.id)!==offline(h,e.id) ||
    (e.power_entity && offline(old,e.power_entity)!==offline(h,e.power_entity)));
}
// Keep the signed image URL in memory only, never in the saved strategy.
const backgroundIds=new WeakMap();
function backgroundImage(h,ids){
  for(const id of ids){
    const state=h.states[id], url=state?.attributes?.entity_picture;
    if(!url || ["unknown","unavailable"].includes(state.state)) continue;
    if(!url.startsWith("/api/image_proxy/")) continue;
    return url+(url.includes("?")?"&":"?")+"hmh_v="+encodeURIComponent(state.state);
  }
  return null;
}
class HMHAuto extends HTMLElement {
  static getConfigElement(){return document.createElement(editorTag);}
  static registryDependencies=["entities","areas","devices","labels"];
  static shouldRegenerate(c,old,h){
    if (!old || old.entities!==h.entities || old.labels!==h.labels) return true;
    const ids=backgroundIds.get(old.entities);
    if(ids?.some(id=>old.states[id]!==h.states[id]) &&
       backgroundImage(old,ids)!==backgroundImage(h,ids)) return true;
    const a=catalog(c,old), b=catalog(c,h);
    if(a?.key!==b?.key || availabilityChanged(a,b,old,h)) return true;
    if(a && a.rows.some(e=>domain(e.id)==="cover" &&
      old.states[e.id]?.attributes.supported_features!==h.states[e.id]?.attributes.supported_features)) return true;
    return false;
  }
  static async generate(c,h){
    const data=catalog(c,h);
    const home={type:"sections",title:"Casa",path:"casa",max_columns:3,sections:[]};
    const views=[home];
    const selected=await labelsFor(h);
    if(!data){
      home.sections.push(grid([{type:"markdown",content:
        "### Catalogo HMH non disponibile\nVerifica il sensore del catalogo e gli attributi catalogo ed entita."}]));
      return {views};
    }
    const root="/"+(c.dashboard_path || location.pathname.split("/")[1]);
    const ids=new Set(data.rows.map(e=>e.id));
    const areas=new Map(data.areas.map(a=>[a.id,{...a,items:[]}]));
    for(const e of data.rows){
      if(!areas.has(e.area)) areas.set(e.area,{id:e.area,name:e.area || "Altro",items:[]});
      areas.get(e.area).items.push(e);
    }
    const links=[title("Stanze","mdi:floor-plan")], powers=new Set();
    const batteries=new Set();
    for(const area of ordered([...areas.values()],c.order?.rooms,a=>"area-"+encodeURIComponent(a.id || "altro"))){
      if(!area.items.length) continue;
      const path="area-"+encodeURIComponent(area.id || "altro");
      const icon=area.icon || "mdi:home-outline";
      links.push({type:"button",name:area.name,icon,icon_height:"32px",show_state:false,
        grid_options:{columns:area.name.length>17?12:6,rows:2},tap_action:{action:"navigate",navigation_path:root+"/"+path}});
      const view={type:"sections",title:area.name,path,subview:true,back_path:root+"/casa",
        max_columns:3,badges:[],sections:[]};
      views.push(view);
      const blocks=new Map();
      for(const e of area.items){
        if(e.chip){view.badges.push({type:"entity",entity:e.id,name:e.name,show_name:true});continue;}
        const grouped=e.device && (e.group_section || area.items.some(x=>x.device===e.device && x.battery_only));
        const name=grouped ? (e.device_name || e.name) : (groups[domain(e.id)] || "Altro");
        const key=grouped?"device:"+e.device:"group:"+name;
        if(!blocks.has(key)) blocks.set(key,[title(name,"mdi:"+(grouped?"devices":symbols[domain(e.id)] || "tune"))]);
        const block=blocks.get(key);
        block.push(card(e,h));
        if(e.battery_only) batteries.add(e.id);
        if(e.power_entity){
          if(!ids.has(e.power_entity) && !powers.has(e.power_entity)) block.push(tile(e.power_entity,"Potenza · "+e.name));
          powers.add(e.power_entity);
        }
      }
      const sorted=orderedBlocks(blocks.values(),c.order?.[path]);
      view.badges=ordered(view.badges,c.order?.[path+"-badges"],b=>b.entity);
      for(const block of sorted){
        if(block.length===2 && block[1].grid_options?.columns===6) block[1].grid_options=wide;
      }
      view.sections=pack(sorted);
      if(!view.sections.length) view.sections.push(grid([title(area.name,icon)]));
    }
    if(links.length>1) home.sections.push(grid(links));
    const forecasts=selected("","weather");
    for(const weather of forecasts) home.sections.push(grid([title("Meteo","mdi:weather-partly-cloudy"),
      {type:"weather-forecast",entity:weather,show_forecast:false,grid_options:wide}]));
    const middle=forecasts.length ? home.sections[home.sections.length-forecasts.length] : null;
    const agenda=selected(" calendario","calendar");
    if(agenda.length){
      const cards=[title("Agenda","mdi:calendar"),
        {type:"calendar",initial_view:"listWeek",entities:agenda,grid_options:wide}];
      if(middle) middle.cards.push(...cards);
      else home.sections.push(grid(cards));
    }
    const inputs=selected(" energia ingresso","sensor");
    if(inputs.length) home.sections.push(grid([title("Ingresso rete","mdi:transmission-tower"),
      ...inputs.map((id,i)=>graph(id,h.states[id]?.attributes.friendly_name || id,i%2?"indigo":"teal",inputs.length===1?12:6))]));
    for(const id of inputs) powers.add(id);
    const images=selected(" sfondo","image");
    if(h.entities) backgroundIds.set(h.entities,images);
    const image=backgroundImage(h,images);
    if(image) home.background={image,opacity:45,size:"cover",alignment:"center",repeat:"no-repeat",attachment:"fixed"};
    if(!data.rows.length) home.sections.unshift(grid([{type:"markdown",content:"### Nessuna stanza\nAssegna un’area e l’etichetta HMH Dashboard alle entità."}]));

    if(powers.size) views.push({type:"sections",title:"Potenza",path:"potenza",sections:[
      grid([title("Potenza istantanea","mdi:flash"),...[...powers].map(id=>({...tile(id),grid_options:wide}))]),
      grid([{type:"history-graph",title:"Ultime 24 ore",hours_to_show:24,entities:[...powers]}])]});
    if(batteries.size) views.push({type:"sections",title:"Batterie",path:"batterie",
      sections:[grid([title("Livelli","mdi:battery"),...[...batteries].map(id=>domain(id)==="sensor" && (offline(h,id) || h.states[id]?.attributes?.unit_of_measurement==="%") ?
        {type:"gauge",entity:id,min:0,max:100,severity:{red:0,yellow:20,green:40},grid_options:{columns:6}} :
        {...tile(id),grid_options:wide})])]});
    home.sections=ordered(home.sections,c.order?.home,sectionId);
    for(const v of views.filter(v=>["potenza","batterie"].includes(v.path))){
      const [heading,...items]=v.sections[0].cards;
      v.sections[0].cards=[heading,...ordered(items,c.order?.[v.path],i=>i.entity)];
    }
    markAvailability(views,h,data);
    return {views};
  }
}
if(!customElements.get(tag)) customElements.define(tag,HMHAuto);
function ordered(items,ids,key){
  if(!Array.isArray(ids)) return items;
  const ranks=new Map(ids.map((v,i)=>[v,i]));
  return [...items].sort((a,b)=>(ranks.get(key(a))??Infinity)-(ranks.get(key(b))??Infinity));
}
function orderedBlocks(blocks,ids){
  if(!ids?.length) return [...blocks];
  const rows=[...blocks].flatMap(([header,...cards])=>cards.map(card=>({header,card})));
  const result=[];
  for(const {header,card} of ordered(rows,ids,r=>r.card.entity)){
    if(result.at(-1)?.[0]!==header) result.push([header]);
    result.at(-1).push(card);
  }
  return result;
}
const editorTag="hmh-auto-order-editor";
class HMHOrderEditor extends HTMLElement {
  constructor(){super();this.attachShadow({mode:"open"});this.rev=0;}
  setConfig(config){this.cfg=config;this.refresh();}
  set hass(h){
    const changed=!this.h || this.h.entities!==h.entities || catalog(this.cfg||{},this.h)?.key!==catalog(this.cfg||{},h)?.key;
    this.h=h;
    if(changed) this.refresh();
  }
  async refresh(){
    if(!this.cfg || !this.h) return;
    const rev=++this.rev;
    const {views}=await HMHAuto.generate(this.cfg,this.h);
    if(rev!==this.rev) return;
    const rooms=views.filter(v=>v.subview);
    this.lists=[["rooms","Stanze",rooms.map(v=>[v.path,v.title])]];
    for(const v of views){
      if(v.path==="casa"){
        this.lists.push(["home","Sezioni di Casa",v.sections.map(s=>[sectionId(s),s.cards.filter(c=>c.heading).map(c=>c.heading).join(" + ")||s.cards[0].entity||"Avviso"])]);
        continue;
      }
      const cards=v.sections.flatMap(s=>s.cards).filter(c=>c.entity);
      for(const [suffix,items] of [["",cards],["-badges",v.badges||[]]]){
        if(items.length) this.lists.push([v.path+suffix,v.title+(suffix?" · badge":""),items.map(c=>[c.entity,c.name||this.h.states[c.entity]?.attributes.friendly_name||c.entity])]);
      }
    }
    this.draw();
  }
  save(key,ids){
    const order={...this.cfg.order};
    if(ids) order[key]=ids; else delete order[key];
    this.cfg={...this.cfg,order};
    this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:this.cfg},bubbles:true,composed:true}));
    this.refresh();
  }
  draw(){
    const root=this.shadowRoot,scroll=root.querySelector("main")?.scrollTop||0;
    root.replaceChildren();
    function add(parent,tag,text){
      const el=document.createElement(tag);el.textContent=text||"";parent.append(el);return el;
    }
    add(root,"style",`
      :host{display:block;color:var(--primary-text-color);font:inherit}
      select,button{color:inherit;background:var(--card-background-color,#fff);border:1px solid var(--divider-color,#aaa6);border-radius:12px;padding:8px;font:inherit;min-height:44px}
      button{cursor:pointer;min-width:44px}button:disabled{opacity:.3}select{width:100%}
      main{overflow:auto;max-height:46vh;margin:12px 0}
      div{display:flex;align-items:center;gap:6px;padding:6px;border-bottom:1px solid var(--divider-color,#aaa4);cursor:grab}
      div[data-over]{box-shadow:inset 0 0 0 2px var(--primary-color,#0ba)}
      span{flex:1;overflow-wrap:anywhere}small{display:block;color:var(--secondary-text-color);font-size:11px}
      b{color:var(--primary-color,#0ba)}`);
    add(root,"p","Trascina le righe o usa le frecce, poi salva la dashboard.");
    const select=add(root,"select");select.setAttribute("aria-label","Elenco da ordinare");
    for(const [k,name] of this.lists) add(select,"option",name).value=k;
    const [key,,rows]=this.lists.find(l=>l[0]===this.key)||this.lists[0];
    this.key=select.value=key;
    select.onchange=()=>{this.key=select.value;this.draw();root.querySelector("main").scrollTop=0;};
    const list=add(root,"main");
    const move=(i,j)=>{
      if(i===j || i<0 || j<0 || i>=rows.length || j>=rows.length) return;
      const ids=rows.map(r=>r[0]);ids.splice(j,0,...ids.splice(i,1));this.save(key,ids);
    };
    let from=-1;
    rows.forEach(([id,name],i)=>{
      const row=add(list,"div");row.draggable=true;
      row.ondragstart=e=>{from=i;e.dataTransfer.setData("text/plain",id);};
      row.ondragover=e=>{e.preventDefault();row.dataset.over="";};
      row.ondragleave=()=>delete row.dataset.over;
      row.ondrop=e=>{e.preventDefault();delete row.dataset.over;move(from,i);};
      row.ondragend=()=>{from=-1;};
      add(row,"b","⠿");
      const label=add(row,"span",name);if(id.includes(".")) add(label,"small",id);
      for(const [dir,arrow] of [[-1,"↑"],[1,"↓"]]){
        const btn=add(row,"button",arrow);btn.type="button";btn.disabled=i+dir<0||i+dir>=rows.length;
        btn.setAttribute("aria-label",(dir<0?"Alza ":"Abbassa ")+name);btn.onclick=()=>move(i,i+dir);
      }
    });
    list.scrollTop=scroll;
    const reset=add(root,"button","Ripristina ordine automatico");reset.type="button";reset.onclick=()=>this.save(key);
  }
}
function sectionId(s){
  const c=s.cards[0];
  return c.entity || (c.heading||"info")+(s.cards[1]?.entity && c.heading==="Meteo" ? ":"+s.cards[1].entity : "");
}
if(!customElements.get(editorTag)) customElements.define(editorTag,HMHOrderEditor);
if(typeof window!=="undefined"){
  window.customStrategies=window.customStrategies||[];
  if(!window.customStrategies.some(x=>x.type==="hmh-auto"))
    window.customStrategies.push({type:"hmh-auto",strategyType:"dashboard",name:"HMH Automatica",description:"Stanze ed entità dal catalogo HMH con ordine personalizzabile"});
}
