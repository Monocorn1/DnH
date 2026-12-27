// pretraga čarolija i predmeta na internetu, za stranicu igrača i DM-ov Compendium
// čarolije: D&D 5e SRD API (ima tačne liste po klasama), predmeti: Open5e; pravila iz 2014.
const SRD = "https://www.dnd5eapi.co/api/2014/", OPEN5E = "https://api.open5e.com/v2/";
let blockedNet=false;
document.addEventListener("securitypolicyviolation", e => { if(/dnd5eapi|open5e|supabase/.test(e.blockedURI)) blockedNet=true; });
const kept={}; // jednom učitane liste
const getJson = (url,keep) => { const go=async()=>{ const r=await fetch(url); if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); };
  return keep ? kept[url] ??= go().catch(e=>{ delete kept[url]; throw e; }) : go(); };
const plain = t => String(t||"").replace(/\|[ \t]*\n\s*(?=\|)/g,"|\n").replace(/\*+/g,"").replace(/^#+\s*/gm,"").replace(/^\|?[-:| ]{5,}\|?\n/gm,"").replace(/^\|(.*)\|$/gm,"$1").replace(/^- /gm,"• ").replace(/\n{3,}/g,"\n\n").trim();

const netError = async (e,site) => { await new Promise(r=>setTimeout(r,50)); // blokada se javi trenutak kasnije
  return blockedNet ? `This preview blocks internet access. Open ${PLAYER?"player":"index"}.html in your browser to search.`
    : navigator.onLine===false ? "You're offline, and the search needs internet."
    : `Couldn't reach ${site} (${e.message}). Try again, or check whether an ad blocker blocks it.`; };
const itemLists = kinds => Promise.all(kinds.map(async kind => (await getJson(`${OPEN5E}${kind}/?${new URLSearchParams({document__key__in:"srd-2014",limit:1000,fields:"key,name,category,weight"+(kind=="items"?"":",rarity")})}`,true)).results
  .map(x=>({key:kind+"/"+x.key, name:x.name, kind, group:(kind=="items"?"":"Magic: ")+(x.category?.name||"Other"), sub:x.rarity?.name || (+x.weight?+x.weight+" lb":"")})))).then(l=>l.flat().sort((a,b)=>(a.kind>b.kind)-(a.kind<b.kind) || a.group.localeCompare(b.group) || a.name.localeCompare(b.name)));
const LEVELS = ["Cantrips","1st level","2nd level","3rd level","4th level","5th level","6th level","7th level","8th level","9th level"];
const SAVE_OF = {str:"Strength",dex:"Dexterity",con:"Constitution",int:"Intelligence",wis:"Wisdom",cha:"Charisma"};
// zapis s API-ja u oblik koji lista koristi
function fromSrd(s){
  const heal=s.heal_at_slot_level, hurt=[].concat(s.damage||[]).filter(d=>d.damage_at_slot_level||d.damage_at_character_level), dice={};
  if(heal) Object.assign(dice,heal);
  else if(hurt.length) for(const [k,v] of Object.entries(hurt[0].damage_at_slot_level||hurt[0].damage_at_character_level)) dice[k]=[v,...hurt.slice(1).map(d=>(d.damage_at_slot_level||d.damage_at_character_level)[k]).filter(Boolean)].join(" + ");
  return {key:s.index, name:s.name, level:s.level, school:s.school?.name||"", time:s.casting_time||"", range:s.range||"", dur:s.duration||"", comp:(s.components||[]).join(", ")+(s.material?` (${s.material.replace(/\.$/,"")})`:""),
    conc:!!s.concentration, ritual:!!s.ritual, hit:!!s.attack_type, save:SAVE_OF[s.dc?.dc_type?.index]||"", dice, dmg:Object.values(dice)[0]||"", dtype:heal?"healing":[...new Set(hurt.map(d=>d.damage_type?.name.toLowerCase()).filter(Boolean))].join(", "),
    desc:plain([].concat(s.desc||[]).join("\n\n")), higher:plain([].concat(s.higher_level||[]).join("\n\n"))};
}
// zapis s Open5e u predmet; korisne brojke idu na početak opisa
function fromOpen5e(x){
  const w=x.weapon, a=x.armor, bits=[], lead=[];
  if(x.rarity) lead.push(x.rarity.name);
  if(w){ lead.push([w.damage_dice, w.damage_type?.name.toLowerCase()].filter(Boolean).join(" ")); (w.properties||[]).forEach(p=>p.property && lead.push(p.property.name+(p.detail?` (${p.detail})`:""))); }
  if(a){ lead.push("AC "+a.ac_display); if(a.strength_score_required) lead.push("Str "+a.strength_score_required); if(a.grants_stealth_disadvantage) lead.push("Stealth disadvantage"); }
  if(+x.cost) lead.push(+x.cost+" gp");
  if(lead.length) bits.push(lead.join(" · "));
  if(x.requires_attunement && x.attunement_detail) bits.push("Attunement: "+x.attunement_detail);
  const text=plain(x.desc); if(text && !(text.length<x.name.length+8 && text.toLowerCase().includes(x.name.toLowerCase()))) bits.push(text);
  return {key:x.key, name:x.name, qty:"1", lb:+x.weight ? String(+x.weight) : "", desc:bits.join("\n"), eq:false, att:!!x.requires_attunement, on:false};
}

// custom lista DM-a kampanje u kojoj je otvoreni lik; puni je js/player.js, bez naloga je nema
let customList = async kind => [], customFilter = what => [], customNone = what => () => "";
function pickBox({title,what,site,credit,filters,value,load,added,pick,top,after,none}){
  const box=document.createElement("dialog"), open=new Set(); box.className="beasts"; box.setAttribute("aria-label",title);
  box.innerHTML=`<div class="row"><input type="search" placeholder="Search by name" aria-label="Search by name" autocomplete="off"><select aria-label="Show">${filters.map(([v,t])=>`<option value="${v}" ${v==value?"selected":""}>${t}</option>`).join("")}</select></div>
   <div class="ptop"></div><p class="info" role="status"></p><div class="found"></div><div class="row end"><small>${credit}</small><button type="button" value="close">Done</button></div>`;
  const q=box.querySelector("input"), sel=box.querySelector("select"), info=box.querySelector(".info"), found=box.querySelector(".found"), head=box.querySelector(".ptop");
  let all=[], turn=0, wait;
  const close=()=>{ clearTimeout(wait); turn++; box.close(); box.remove(); after(); };
  const why=e=>netError(e,site);
  const row=x=>{ const a=added(x); return `<button type="button" data-key="${esc(x.key)}" ${a===true?"disabled":""}><b>${esc(x.name)}</b><small>${a===true?"Added":a||esc(x.sub||"")}</small></button>`; };
  function draw(){
    head.innerHTML=top?.()||""; const name=q.value.trim().toLowerCase();
    if(name){ const l=all.filter(x=>x.name.toLowerCase().includes(name)).sort((a,b)=>!a.name.toLowerCase().startsWith(name)-!b.name.toLowerCase().startsWith(name) || a.name.localeCompare(b.name));
      if(!l.length) info.textContent=`No ${what} found. You can add your own by hand.`; else info.textContent=l.length>80?`Showing 80 of ${l.length}. Type more of the name.`:"";
      found.innerHTML=l.slice(0,80).map(row).join(""); return; }
    const by=new Map(); all.forEach(x=>by.has(x.group)?by.get(x.group).push(x):by.set(x.group,[x]));
    info.textContent=!all.length && none?.() || (all.length==1 ? `1 ${what.slice(0,-1)}. Tap it to add it.` : `${all.length} ${what}. Tap one to add it.`);
    found.innerHTML=[...by].map(([g,l])=>`<details class="folder" data-g="${esc(g)}" ${open.has(g)?"open":""}><summary>${esc(g)} (${l.length})</summary><div class="crlist">${l.map(row).join("")}</div></details>`).join("");
  }
  async function start(){ const t=++turn; found.innerHTML=""; info.textContent="Loading…"; if(sel.value=="custom") open.add("Custom "+what);
    try{ const l=await load(sel.value); if(t!=turn) return; all=l; draw(); } catch(e){ const m=await why(e); if(t==turn) info.textContent=m; } }
  box.addEventListener("click", async e => { const b=e.target.closest("button"); if(!b) return;
    if(b.value=="close"){ close(); return; } if(!b.dataset.key || b.disabled) return;
    const x=all.find(o=>o.key==b.dataset.key), t=turn; b.disabled=true; b.querySelector("small").textContent="Adding…";
    let m; try{ m=await pick(x); } catch(err){ m=await why(err); }
    if(!box.isConnected){ after(); return; } if(t!=turn) return;
    const y=found.scrollTop; draw(); found.scrollTop=y; info.textContent=m; });
  box.addEventListener("toggle", e=>{ const g=e.target.dataset?.g; if(g!==undefined && e.target.isConnected) e.target.open?open.add(g):open.delete(g); }, true);
  q.addEventListener("input", ()=>{ clearTimeout(wait); wait=setTimeout(()=>{ if(all.length) draw(); },120); }); sel.addEventListener("change", start);
  box.addEventListener("cancel", e=>{ e.preventDefault(); close(); });
  box.addEventListener("keydown", e=>{ e.stopPropagation(); if(e.key=="Escape"){ e.preventDefault(); close(); } });
  document.body.append(box); box.showModal(); start();
}
