// pretraga čarolija i predmeta na internetu, za stranicu igrača i DM-ov Compendium
// sve po pravilima iz 2024. (SRD 5.2); čarolije i predmeti: Open5e, stanja u Compendiumu: D&D 5e API
const OPEN5E = "https://api.open5e.com/v2/", RULES = "srd-2024", SRD = "https://www.dnd5eapi.co/api/2024/";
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
const itemLists = kinds => Promise.all(kinds.map(async kind => (await getJson(`${OPEN5E}${kind}/?${new URLSearchParams({document__key__in:RULES,limit:1000,fields:"key,name,category,weight"+(kind=="items"?"":",rarity")})}`,true)).results
  .map(x=>({key:kind+"/"+x.key, name:x.name, kind, group:(kind=="items"?"":"Magic: ")+(x.category?.name||"Other"), sub:x.rarity?.name || (+x.weight?+x.weight+" lb":"")})))).then(l=>l.flat().sort((a,b)=>(a.kind>b.kind)-(a.kind<b.kind) || a.group.localeCompare(b.group) || a.name.localeCompare(b.name)));
const LEVELS = ["Cantrips","1st level","2nd level","3rd level","4th level","5th level","6th level","7th level","8th level","9th level"];
// Open5e ovim čarolijama daje pogrešno vrijeme bacanja; ispravljeno po SRD 5.2
const TIMES = {awaken:"8 hours", hallow:"24 hours", simulacrum:"12 hours", "plant-growth":"Action (Overgrowth) or 8 hours (Enrichment)"};
for(const k of ["clairvoyance","contingency","control-weather","fabricate","hallucinatory-terrain","heroes-feast","legend-lore","mirage-arcane","planar-ally","prayer-of-healing","private-sanctum","scrying"]) TIMES[k]="10 minutes";
const higherName = level => +level ? "Using a higher-level spell slot" : "Cantrip upgrade";
const capital = t => t ? t[0].toUpperCase()+t.slice(1) : "";
const spellList = async () => (await getJson(`${OPEN5E}spells/?${new URLSearchParams({document__key__in:RULES,limit:1000,fields:"key,name,level,classes"})}`,true)).results
  .map(x=>({key:x.key, name:x.name, lv:x.level, classes:(x.classes||[]).map(c=>c.name.toLowerCase())})).sort((a,b)=>a.lv-b.lv || a.name.localeCompare(b.name));
// zapis čarolije s Open5e u oblik koji lista na sheetu koristi
function fromSpell(s){
  const id=s.key.split("_")[1], text=String(s.desc||""), opts=s.casting_options||[], types=(s.damage_types||[]).map(t=>(t.name||t).toLowerCase()), low=s.level||1;
  const at=o=>+(/^(?:slot|player)_level_(\d+)$/.exec(o.type)||[])[1], heal=!types.length && /\b(regain|hit points)/i.test(text);
  const n=s.damage_roll||"", esc4=n.replace(/[+]/g,"\\+"), dice={}, dice2={};
  // kocka koja nije šteta ni liječenje (npr. Bless) ne dobija dugme
  const hurts=n && (heal || types.length) && (heal ? text.includes(n) : new RegExp(`(damage[^.]{0,30}\\b${esc4}(?!\\d))|(\\b${esc4}(?!\\d)[^.|]{0,60}damage)`,"i").test(text));
  let dtype=heal ? "healing" : "", dtype2="";
  if(hurts){
    const mod=new RegExp(`\\b${esc4} plus your spellcasting ability modifier`).test(text) ? " + MOD" : "";
    dice[low]=n+mod; for(const o of opts) if(o.damage_roll && at(o)) dice[at(o)]=o.damage_roll+(/\+/.test(o.damage_roll) ? "" : (n.match(/ ?\+ ?\d+$/)||[""])[0])+mod; // Open5e izostavi stalni dio, npr. +40 kod Disintegrate
    if(!heal){
      const own=(text.match(new RegExp(`\\b${esc4}(?: plus your spellcasting ability modifier)? (\\w+) damage`))||[])[1]?.toLowerCase();
      dtype=types.includes(own) ? own : types.length<3 ? types.join(" or ") : "";
      // dvije vrste štete zajedno (Flame Strike): sabiraju se u jedan zbir
      const two=text.match(new RegExp(`\\b${esc4} (\\w+) damage and (\\d+d\\d+) (\\w+) damage`));
      if(two && two[3]!=two[1] && types.includes(two[3].toLowerCase())){ const grows=new RegExp(`${two[3]} damage`,"i").test(s.higher_level||"");
        for(const k in dice) dice[k]+=" + "+(grows ? dice[k] : two[2]); dtype=two[1].toLowerCase()+", "+two[3].toLowerCase(); }
      // napad pa odvojen save s drugom štetom (Ice Knife): drugo dugme
      const next=/saving throw or take (\d+d\d+) (\w+) damage/, more=!two && s.attack_roll && s.saving_throw_ability && text.match(next);
      if(more && more[2].toLowerCase()!=dtype){ dtype2=more[2].toLowerCase(); dice2[low]=more[1]; for(const o of opts){ const m=String(o.desc||"").match(next); if(m && at(o)) dice2[at(o)]=m[1]; } }
    }
  }
  const mat=s.material_specified||(id=="jump"?"a grasshopper's hind leg":""), dur=s.duration||"", ability=capital(String(s.saving_throw_ability?.name||s.saving_throw_ability||"").toLowerCase());
  const out={key:s.key, name:s.name, level:s.level, school:s.school?.name||"", time:TIMES[id] || (s.casting_time=="reaction" && s.reaction_condition ? "Reaction, "+s.reaction_condition : capital(String(s.casting_time||"").replace(/-/g," ").replace(/^(\d+)(?=[a-z])/,"$1 ").replace(/^bonus action$/,"Bonus Action"))),
    range:s.range_text||"", dur:s.concentration ? "Up to "+dur : capital(dur), comp:[s.verbal&&"V",s.somatic&&"S",s.material&&"M"].filter(Boolean).join(", ")+(s.material&&mat?` (${mat.replace(/\.$/,"")})`:""),
    conc:!!s.concentration, ritual:!!s.ritual, hit:/\b(melee|ranged) spell attack/i.test(text), save:new RegExp(ability+" (saving throw|save)","i").test(text) ? ability : "", dice, dmg:Object.values(dice)[0]||"", dtype:hurts?dtype:"", desc:plain(text), higher:plain(s.higher_level)};
  if(dtype2) Object.assign(out,{dice2, dtype2});
  return out;
}
// isti zapis iz pravila 2014, dodan prije verzije s pravilima 2024 (ključ bez oznake ili "srd_")
const slim = k => String(k||"").replace(/^srd(-2024)?_/,"").replace(/[^a-z0-9]/g,"");
const oldCopy = (list,key) => key.startsWith(RULES+"_") ? list.find(o=>o.key && !/^(hb-|srd-2024_)/.test(o.key) && slim(o.key)==slim(key)) : undefined;
const weaponProps = w => (w.properties||[]).filter(p=>p.property).map(p=>(p.property.type=="Mastery"?"Mastery: ":"")+p.property.name+(p.detail?` (${p.detail})`:""));
// zapis s Open5e u predmet; korisne brojke idu na početak opisa
function fromOpen5e(x){
  const w=x.weapon, a=x.armor, bits=[], lead=[];
  if(x.rarity) lead.push(x.rarity.name);
  if(w){ lead.push([w.damage_dice, w.damage_type?.name.toLowerCase()].filter(Boolean).join(" ")); lead.push(...weaponProps(w)); }
  if(a){ lead.push("AC "+a.ac_display); if(a.strength_score_required) lead.push("Str "+a.strength_score_required); if(a.grants_stealth_disadvantage) lead.push("Stealth disadvantage"); }
  if(+x.cost) lead.push(+x.cost+" gp");
  if(lead.length) bits.push(lead.join(" · "));
  if(x.requires_attunement && x.attunement_detail) bits.push("Attunement: "+x.attunement_detail);
  const text=plain(x.desc); if(text && !(text.length<x.name.length+8 && text.toLowerCase().includes(x.name.toLowerCase()))) bits.push(text);
  return {key:x.key, name:x.name, qty:"1", lb:+x.weight ? String(+x.weight) : "", desc:bits.join("\n"), eq:false, att:!!x.requires_attunement, on:false, base:w?.name in BASE_WEAPONS ? w.name : a?.name=="Shield" || a?.name in BASE_ARMOR ? a.name : ""};
}

// custom lista DM-a kampanje u kojoj je otvoreni lik; puni je js/player.js, bez naloga je nema
let customList = async kind => [], customFilter = what => [], customNone = what => () => "";
// card: prozor s opisom prije dodavanja (vraća {title,html}); drop: kanta za ono što je već na sheetu; chose: javi izabrani filter
// more: tekst dugmeta kad lik to već ima, a može još; dropAsk: pitanje prije brisanja
// podaci na kartici: prazni se preskaču
const cardFacts = l => { const f=l.filter(x=>x[1]); return f.length ? `<dl class="spfacts">${f.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""; };
function pickBox({title,what,site,credit,filters,value,load,added,pick,top,after,none,card,drop,chose,more=(x,a)=>a,dropAsk=()=>"Sure?"}){
  const box=document.createElement("dialog"), open=new Set(); box.className="beasts"; box.setAttribute("aria-label",title);
  box.innerHTML=`<div class="row"><input type="search" placeholder="Search by name" aria-label="Search by name" autocomplete="off"><select aria-label="Show">${filters.map(([v,t])=>`<option value="${v}" ${v==value?"selected":""}>${t}</option>`).join("")}</select></div>
   <div class="ptop"></div><p class="info" role="status"></p><div class="found"></div><div class="row end"><small>${credit}</small><button type="button" value="close">Done</button></div>`;
  const q=box.querySelector("input"), sel=box.querySelector("select"), info=box.querySelector(".info"), found=box.querySelector(".found"), head=box.querySelector(".ptop");
  let all=[], turn=0, wait;
  const close=()=>{ clearTimeout(wait); turn++; box.close(); box.remove(); after(); };
  const why=e=>netError(e,site);
  const row=x=>{ const a=added(x), bin=drop && a ? `<button type="button" class="trash" data-drop="${esc(x.key)}" title="Remove" aria-label="Remove ${esc(x.name)}">${BIN}</button>` : ""; return `<div class="pickrow"><button type="button" data-key="${esc(x.key)}" ${a===true && !card?"disabled":""}><b>${esc(x.name)}</b><small>${a===true?"Added":a||esc(x.sub||"")}</small></button>${bin}</div>`; };
  function draw(){
    head.innerHTML=top?.()||""; const name=q.value.trim().toLowerCase();
    if(name){ const l=all.filter(x=>x.name.toLowerCase().includes(name)).sort((a,b)=>!a.name.toLowerCase().startsWith(name)-!b.name.toLowerCase().startsWith(name) || a.name.localeCompare(b.name));
      if(!l.length) info.textContent=`No ${what} found. You can add your own by hand.`; else info.textContent=l.length>80?`Showing 80 of ${l.length}. Type more of the name.`:"";
      found.innerHTML=l.slice(0,80).map(row).join(""); return; }
    const by=new Map(); all.forEach(x=>by.has(x.group)?by.get(x.group).push(x):by.set(x.group,[x]));
    info.textContent=!all.length && none?.() || (all.length==1 ? `1 ${what.slice(0,-1)}. Tap it to ${card?"read":"add"} it.` : `${all.length} ${what}. Tap one to ${card?"read":"add"} it.`);
    found.innerHTML=[...by].map(([g,l])=>`<details class="folder" data-g="${esc(g)}" ${open.has(g)?"open":""}><summary>${esc(g)} (${l.length})</summary><div class="crlist">${l.map(row).join("")}</div></details>`).join("");
  }
  async function start(){ const t=++turn; found.innerHTML=""; info.textContent="Loading…"; if(sel.value=="custom") open.add("Custom "+what);
    try{ const l=await load(sel.value); if(t!=turn) return; all=l; draw(); } catch(e){ const m=await why(e); if(t==turn) info.textContent=m; } }
  const refresh=(m,key)=>{ const y=found.scrollTop; draw(); found.scrollTop=y; info.textContent=m; if(key) found.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus({preventScroll:true}); };
  // kanta: prvi dodir pita, drugi briše
  const sure=(b,yes)=>{ if(b.dataset.ok) return true; const was=b.innerHTML; b.dataset.ok=1; b.classList.add("sure"); b.textContent=yes; setTimeout(()=>{ if(!b.isConnected) return; delete b.dataset.ok; b.classList.remove("sure"); b.innerHTML=was; },3000); return false; };
  function openCard(x){
    const c=document.createElement("dialog"); c.className="wbox pcardx"; c.setAttribute("aria-label",x.name);
    const shut=()=>{ c.close(); c.remove(); }, show=(html,ready)=>{ const a=added(x); c.innerHTML=`<h2>${esc(x.name)}</h2><div class="pctext">${html}</div><p role="status" class="werr"></p><div class="wend">${drop && a?`<button type="button" value="drop">Remove</button>`:""}<button type="button" value="no">Back</button>${ready && a!==true?`<button type="button" class="p" value="add">${a?more(x,a):"Add"}</button>`:""}</div>`; };
    const fill=async()=>{ show("<p>Loading…</p>"); try{ const h=await card(x); if(c.isConnected) show(h,true); }catch(e){ const m=await why(e); if(c.isConnected){ show(`<p>${esc(m)}</p>`); } } if(c.isConnected) c.querySelector(".p,[value=no]").focus(); };
    c.addEventListener("click", async e => { e.stopPropagation(); const b=e.target.closest("button"); if(!b) return;
      if(b.value=="no"){ shut(); refresh("",x.key); return; }
      if(b.value=="drop"){ if(!sure(b,dropAsk(x))) return; const m=drop(x); shut(); refresh(m,x.key); return; }
      if(b.value=="add"){ const was=b.textContent; b.disabled=true; b.textContent="Adding…"; let m; try{ m=await pick(x); }catch(err){ m=await why(err); if(c.isConnected){ c.querySelector(".werr").textContent=m; b.disabled=false; b.textContent=was; } return; } if(c.isConnected) shut(); if(box.isConnected) refresh(m,x.key); } });
    c.addEventListener("cancel", e=>{ e.preventDefault(); e.stopPropagation(); shut(); refresh("",x.key); }); c.addEventListener("keydown", e=>{ e.stopPropagation(); if(e.key=="Escape"){ e.preventDefault(); shut(); refresh("",x.key); } });
    document.body.append(c); show("<p>Loading…</p>"); c.showModal(); fill();
  }
  box.addEventListener("click", async e => { const b=e.target.closest("button"); if(!b) return;
    if(b.value=="close"){ close(); return; }
    if(b.dataset.drop){ const x=all.find(o=>o.key==b.dataset.drop); if(sure(b,dropAsk(x))) refresh(drop(x),x.key); return; }
    if(!b.dataset.key || b.disabled) return;
    const x=all.find(o=>o.key==b.dataset.key), t=turn; if(card){ openCard(x); return; } b.disabled=true; b.querySelector("small").textContent="Adding…";
    let m; try{ m=await pick(x); } catch(err){ m=await why(err); }
    if(!box.isConnected){ after(); return; } if(t!=turn) return;
    refresh(m); });
  box.addEventListener("toggle", e=>{ const g=e.target.dataset?.g; if(g!==undefined && e.target.isConnected) e.target.open?open.add(g):open.delete(g); }, true);
  q.addEventListener("input", ()=>{ clearTimeout(wait); wait=setTimeout(()=>{ if(all.length) draw(); },120); }); sel.addEventListener("change", ()=>{ chose?.(sel.value); start(); });
  box.addEventListener("cancel", e=>{ e.preventDefault(); close(); });
  box.addEventListener("keydown", e=>{ e.stopPropagation(); if(e.key=="Escape"){ e.preventDefault(); close(); } });
  document.body.append(box); box.showModal(); start();
}
