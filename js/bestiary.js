// pretraga monstera na Open5e (https://open5e.com); izabrani monster se otvara kao nova kartica
const O5E = "https://api.open5e.com/v2/creatures/";
const BOOKS = [["srd-2024","2024 rules"],["srd-2014","2014 rules"],["","All books"]];
let book="srd-2024"; try{ localStorage.removeItem("dmsto-book"); book=localStorage.getItem("dmsto-rules") ?? book; }catch{}
const crText = n => n==null ? "–" : ({0.125:"1/8",0.25:"1/4",0.5:"1/2"}[n] ?? +n);
// pregled fajla unutar druge aplikacije zna zabraniti vezu s internetom
let netBlocked=false;
document.addEventListener("securitypolicyviolation", e => { if(e.blockedURI.startsWith("https://api.open5e.com")) netBlocked=true; });
// bez AbortSignala: neki pregledi presreću fetch i ne mogu ga prenijeti; zastarjeli odgovori se samo zanemare
async function o5e(path, params){
  const r=await fetch(O5E+path+"?"+new URLSearchParams(params));
  if(!r.ok) throw new Error("HTTP "+r.status);
  return r.json();
}
// šteta se čita iz teksta, jer su brojevi u zasebnim poljima na Open5e ponekad nepotpuni
const DICE_RE = String.raw`(?:\d+\s*\((\d+d\d+(?:\s*[+-]\s*\d+)?)\)|(\d+d\d+(?:\s*[+-]\s*\d+)?|\d+))\s+((?:\w+\s+){0,2}?)(?:damage|(?=(?:plus|and)\s+\d+\s*\())`;
const cleanText = t => String(t||"").replace(/ \[[^\]]*\]\|\w+\|\w+/g,"").replace(/\*+|_/g,"").replace(/[−–](?=\s*\d)/g,"-").replace(/[ \t\r]+/g," ").replace(/ ?\n ?/g,"\n").replace(/\n{3,}/g,"\n\n").trim();
function parseAction(a){
  const text=cleanText(a.desc), u=a.usage_limits, extra=[];
  if(u?.type=="RECHARGE_ON_ROLL") extra.push("Recharge "+(u.param<6?u.param+"-6":"6"));
  if(u?.type=="PER_DAY") extra.push(u.param+"/Day");
  if(u?.type=="RECHARGE_AFTER_REST") extra.push("Recharges after a Rest");
  if(a.legendary_action_cost>1) extra.push(`Costs ${a.legendary_action_cost} Actions`);
  if(a.action_type=="LAIR_ACTION") extra.push("Lair");
  const out={name:a.name+(extra.length && !/\((?:recharge|costs|\d+\/)/i.test(a.name) ? ` (${extra.join(", ")})` : ""), atk:"none", effect:text};
  const head=text.match(/^([^:.\n]*\bAttack(?: Roll)?):\s*([+-]\s*\d+)(?: to hit)?,?\s*/i);
  const hit=text.match(new RegExp(DICE_RE,"i")); if(!hit) return out;
  let end=hit.index+hit[0].length;
  out.dmg=((hit[1]||hit[2])+" "+hit[3].toLowerCase()).trim();
  // "plus 7 (2d6) fire damage" se sabira, osim kad je uz uslov
  const more=new RegExp(String.raw`^,?\s*\b(?:plus|and)\s+`+DICE_RE+String.raw`(?!\s+(?:if|when|while|for|on)\b)`,"i");
  for(let m; m=text.slice(end).match(more);){ out.dmg+=" + "+((m[1]||m[2])+" "+m[3].toLowerCase()).trim(); end+=m[0].length; }
  const before=head && text.slice(head[0].length, Math.max(hit.index,head[0].length));
  // šteta opisana tek usred rečenice: ostaje cijeli tekst, a kocke se svejedno mogu baciti
  if(!head || !/(?:Hit:|ft\.|feet|target|creature|\))[.,]?\s*$/i.test(before)) return out;
  out.atk=head[1].trim(); out.bonus=head[2].replace(/\s/g,"");
  out.reach=before.replace(/\s*\bHit:\s*$/i,"").replace(/[\s.,]+$/,"").replace(/\b(ft)$/,"$1.");
  out.effect=text.slice(end).replace(/^[\s.]+/,"");
  return out;
}
const SKILL = s => title(s.replaceAll("_"," ")).replace(" Of "," of ");
function fromO5e(c){
  const low=o=>Object.entries(o||{}).filter(([,v])=>typeof v=="number"), ab=c.ability_scores||{}, r=c.resistances_and_immunities||{}, sp=c.speed||{};
  const ft=(t,v)=>v ? `${t} ${+v} ft.` : "", names=(d,l)=>{ const t=r[d]||(r[l]||[]).map(x=>x.name).join(", "); return t ? t[0].toUpperCase()+t.slice(1) : ""; };
  const m={name:c.name, folder:"", size:c.size?.name||"", type:title(c.type?.name||"")+(c.subcategory?` (${c.subcategory})`:""), align:title(c.alignment),
    ac:c.armor_class??"", acNote:c.armor_detail||"", hp:c.hit_points??"", hpDice:String(c.hit_dice||"").replace(/\s*([+-])\s*/g," $1 "), init:c.initiative_bonus??"",
    speed:[`${+(sp.walk||0)} ft.`,...["burrow","climb","fly","swim"].map(k=>ft(title(k),sp[k])+(k=="fly"&&sp[k]&&(sp.hover||c.speed_all?.hover)?" (hover)":""))].filter(Boolean).join(", "),
    ...Object.fromEntries(["strength","dexterity","constitution","intelligence","wisdom","charisma"].map((k,i)=>[ABIL[i],ab[k]??""])),
    saves:low(c.saving_throws).filter(([k,v])=>v!==c.modifiers?.[k]).map(([k,v])=>k.slice(0,3).toUpperCase()+" "+signed(v)).join(", "),
    skills:low(c.skill_bonuses).map(([k,v])=>SKILL(k)+" "+signed(v)).join(", "),
    vuln:names("damage_vulnerabilities_display","damage_vulnerabilities"), resist:names("damage_resistances_display","damage_resistances"), immune:names("damage_immunities_display","damage_immunities"), condImmune:names("condition_immunities_display","condition_immunities"),
    senses:[ft("Blindsight",c.blindsight_range),ft("Darkvision",c.darkvision_range),ft("Tremorsense",c.tremorsense_range),ft("Truesight",c.truesight_range),c.passive_perception!=null?"Passive Perception "+c.passive_perception:""].filter(Boolean).join(", "),
    langs:c.languages?.as_string||"", cr:c.challenge_rating==null ? "" : String(crText(c.challenge_rating)), ...(c.proficiency_bonus && {pb:c.proficiency_bonus}),
    traits:(c.traits||[]).map(t=>({name:t.name, effect:cleanText(t.desc)}))};
  const by={LEGENDARY_ACTION:"legendary",BONUS_ACTION:"bonus",REACTION:"reactions"};
  for(const [k] of SECTIONS) m[k] ||= [];
  [...(c.actions||[])].sort((a,b)=>(a.order_in_statblock??0)-(b.order_in_statblock??0)).forEach(a=>m[by[a.action_type]||"attacks"].push(parseAction(a)));
  return m;
}
const matchFirst = (list, name) => { const low=name.toLowerCase(), later=x=>!x.name.toLowerCase().startsWith(low); return list.sort((a,b)=>later(a)-later(b) || a.name.localeCompare(b.name)); };

// cijeli popis knjige se učita jednom, pa se dalje lista i pretražuje bez novih upita
const lists={}, openCR=new Set();
function loadList(key){
  return lists[key] ??= (async()=>{
    const get=page=>o5e("", {...(key&&{document__key__in:key}), fields:"key,name,challenge_rating,document", limit:1000, page});
    const one=await get(1), pages=Math.ceil(one.count/1000);
    const rest=await Promise.all(Array.from({length:Math.max(0,pages-1)},(_,i)=>get(i+2)));
    return [one,...rest].flatMap(x=>x.results).map(x=>({key:x.key, name:x.name, cr:x.challenge_rating, from:x.document?.display_name||x.document?.name||""})).sort((a,b)=>a.name.localeCompare(b.name));
  })().catch(e=>{ delete lists[key]; throw e; });
}

let lastFind={name:"",y:0}; // za povratak na listu iz pregleda
function searchMonsters(back){
  const box=document.createElement("dialog"); box.className="beasts"; box.setAttribute("aria-label","Monster list");
  box.innerHTML=`<div class="row"><input type="search" placeholder="Search by name" aria-label="Search by name" autocomplete="off" autofocus><select aria-label="Rules">${BOOKS.map(([k,t])=>`<option value="${k}" ${k===book?"selected":""}>${t}</option>`).join("")}</select></div>
   <p class="info" role="status"></p><div class="found"></div>
   <div class="row end"><small>Monsters from <a href="https://open5e.com" target="_blank" rel="noopener">Open5e</a>. SRD content © Wizards of the Coast, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</small><button type="button" value="close">Close</button></div>`;
  const q=box.querySelector("input"), info=box.querySelector(".info"), found=box.querySelector(".found");
  let wait, ctl; if(back===true) q.value=lastFind.name;
  const close=()=>{ clearTimeout(wait); ctl?.abort(); box.close(); box.remove(); };
  const reason=async e=>{
    await new Promise(r=>setTimeout(r,50)); // blokada se javi trenutak kasnije
    return netBlocked ? "This preview blocks internet access; open index.html in your browser to search monsters."
      : navigator.onLine===false ? "You're offline, and monster search needs internet."
      : `Couldn't reach Open5e (${e.message}). Try again, or check whether an ad blocker or firewall blocks api.open5e.com.`;
  };
  const row=x=>`<button type="button" data-key="${esc(x.key)}"><b>${esc(x.name)}</b><small>CR ${esc(crText(x.cr))}${book?"":" · "+esc(x.from)}</small></button>`;
  const groups=list=>{
    const by=new Map(); list.forEach(x=>{ const c=x.cr==null ? -1 : +x.cr; by.has(c) ? by.get(c).push(x) : by.set(c,[x]); });
    return [...by].sort((a,b)=>a[0]-b[0]).map(([c,l])=>`<details class="folder" data-cr="${c}" ${openCR.has(c)?"open":""}><summary>${c<0?"No CR":"CR "+crText(c)} (${l.length})</summary><div class="crlist">${l.map(row).join("")}</div></details>`).join("");
  };
  async function search(){
    clearTimeout(wait); ctl?.abort(); ctl=new AbortController(); const {signal}=ctl;
    found.innerHTML=""; info.textContent="Loading monsters…";
    let all; try{ all=await loadList(book); }
    catch(e){ const why=await reason(e); if(!signal.aborted) info.textContent=why; return; }
    if(signal.aborted) return;
    const name=q.value.trim();
    if(!name){ info.textContent=`${all.length} monsters by challenge rating`; found.innerHTML=groups(all); return; }
    const list=matchFirst(all.filter(x=>x.name.toLowerCase().includes(name.toLowerCase())),name);
    info.textContent = !list.length ? "No monsters found."+(book?" Try the other rules or All books, or add it with New monster.":" You can add it with New monster.") : list.length>100 ? `Showing 100 of ${list.length}. Type more of the name to narrow it down.` : "";
    found.innerHTML=list.slice(0,100).map(row).join("");
  }
  async function choose_(key){
    ctl?.abort(); ctl=new AbortController(); const {signal}=ctl; info.textContent="Loading…";
    try{ const c=await o5e(encodeURIComponent(key)+"/", {}); if(signal.aborted) return; lastFind={name:q.value, y:found.scrollTop}; close(); draft={l:"monsters", view:true, back:true, item:fromO5e(c)}; render(); }
    catch(e){ const why=await reason(e); if(!signal.aborted) info.textContent=why; }
  }
  q.addEventListener("input", ()=>{ clearTimeout(wait); wait=setTimeout(search,120); });
  box.querySelector("select").addEventListener("change", e=>{ book=e.target.value; try{ localStorage.setItem("dmsto-rules",book); }catch{} search(); });
  box.addEventListener("click", e=>{ const b=e.target.closest("button"); if(!b) return; if(b.value=="close") close(); else if(b.dataset.key) choose_(b.dataset.key); });
  box.addEventListener("toggle", e=>{ const c=e.target.dataset?.cr; if(c!==undefined && e.target.isConnected) e.target.open ? openCR.add(+c) : openCR.delete(+c); }, true);
  box.addEventListener("cancel", close);
  box.addEventListener("keydown", e=>{ e.stopPropagation(); if(e.key=="Escape"){ e.preventDefault(); close(); } else if(e.key=="Enter" && e.target===q){ e.preventDefault(); search(); } });
  document.body.append(box); box.showModal(); search().then(()=>{ if(back===true) found.scrollTop=lastFind.y; });
}
