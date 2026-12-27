// Compendium (DM): pretraga čarolija, predmeta i stanja; samo za čitanje, ništa se ne upisuje u kampanju
const CX_KINDS = [["all","All"],["spells","Spells"],["items","Items"],["effects","Effects"],["custom","Custom"]];
const CX_CLASSES = ["bard","cleric","druid","paladin","ranger","sorcerer","warlock","wizard"];
const cx = {kind:"all", q:"", cls:"", set:"", open:new Set(["custom:Custom items","custom:Custom spells"]), turn:0};
const cxCap = t => t[0].toUpperCase()+t.slice(1);
const cxLoad = {
  spells: async () => (await getJson(SRD+(cx.kind=="spells" && cx.cls ? `classes/${cx.cls}/spells` : "spells"),true)).results.map(x=>({id:"spells/"+x.index, name:x.name, n:x.level, group:LEVELS[x.level], sub:LEVELS[x.level].replace("Cantrips","Cantrip")})).sort((a,b)=>a.n-b.n || a.name.localeCompare(b.name)),
  items: async () => (await itemLists(cx.kind=="items" && cx.set ? [cx.set] : ["items","magicitems"])).map(x=>({id:x.key, name:x.name, group:x.group, sub:x.sub})),
  effects: async () => (await getJson(SRD+"conditions",true)).results.map(x=>({id:"conditions/"+x.index, name:x.name, group:"Conditions", sub:"Condition"})).sort((a,b)=>a.name.localeCompare(b.name))
};
const cxSite = k => k=="items" ? "Open5e" : "the D&D 5e API";
const cxRow = (x,tag) => `<details class="cxr" data-cx="${esc(x.id)}"><summary><b>${esc(x.name)}</b><small>${esc(tag ? [tag,x.sub].filter(Boolean).join(" · ") : x.sub||"")}</small></summary><div class="cxb"></div></details>`;
views.Compendium = () => { queueMicrotask(cxDraw);
  const opt=(l,now)=>l.map(([v,t])=>`<option value="${v}" ${v==now?"selected":""}>${t}</option>`).join("");
  return `<div class="cx"><div class="cxkinds" role="group" aria-label="What to search">${CX_KINDS.map(([k,t])=>`<button type="button" data-cxk="${k}" aria-pressed="${k==cx.kind}">${t}</button>`).join("")}</div>
  ${cx.kind=="custom" ? brewTop() : ""}<div class="cxfind"><input type="search" id="cxq" placeholder="Search by name" aria-label="Search by name" autocomplete="off" value="${esc(cx.q)}">${cx.kind=="spells" ? `<select data-cxf="cls" aria-label="Class">${opt([["","All classes"],...CX_CLASSES.map(c=>[c,cxCap(c)])],cx.cls)}</select>` : cx.kind=="items" ? `<select data-cxf="set" aria-label="Kind of item">${opt([["","All items"],["items","Equipment"],["magicitems","Magic items"]],cx.set)}</select>` : ""}</div>
  <p class="cxinfo" role="status"></p><div id="cxl"></div>
  <small class="cxsrc">2014 rules. Spells and conditions from the <a href="https://www.dnd5eapi.co" target="_blank" rel="noopener">D&D 5e API</a>, items from <a href="https://open5e.com" target="_blank" rel="noopener">Open5e</a>. SRD 5.1 content © Wizards of the Coast, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</small></div>`; };
async function cxDraw(){
  const t=++cx.turn, info=$(".cxinfo"), out=$("#cxl"); if(!out) return;
  const kinds=cx.kind=="custom" ? [] : cx.kind=="all" ? ["spells","items","effects"] : [cx.kind], wait=setTimeout(()=>{ if(t==cx.turn) info.textContent="Loading…"; },150);
  const got=await Promise.allSettled(kinds.map(k=>cxLoad[k]())); clearTimeout(wait); if(t!=cx.turn || !out.isConnected) return;
  const bad=await Promise.all(got.map((r,i)=>r.status=="rejected" ? netError(r.reason,cxSite(kinds[i])) : null)); if(t!=cx.turn || !out.isConnected) return;
  const q=cx.q.trim().toLowerCase(), all=[...brewRows(cx.kind=="all"||cx.kind=="custom" ? ["items","spells"] : [cx.kind]), ...got.flatMap((r,i)=>r.status=="fulfilled" ? r.value.map(x=>({...x, kind:kinds[i]})) : [])], notes=[...new Set(bad.filter(Boolean))], tag=x=>x.custom ? cx.kind=="custom" ? {spells:"Spell",items:"Item"}[x.kind] : "Custom" : cx.kind=="all" ? {spells:"Spell",items:"Item",effects:"Effect"}[x.kind] : "";
  if(q){ const l=all.filter(x=>x.name.toLowerCase().includes(q)).sort((a,b)=>!a.name.toLowerCase().startsWith(q)-!b.name.toLowerCase().startsWith(q) || a.name.localeCompare(b.name));
    if(!l.length && all.length) notes.push("Nothing found."); else if(l.length>100) notes.push(`Showing 100 of ${l.length}. Type more of the name.`);
    out.innerHTML=l.slice(0,100).map(x=>cxRow(x,x.kind=="effects" ? "" : tag(x))).join("");
  } else if(cx.kind=="effects") out.innerHTML=all.map(x=>cxRow({...x,sub:""})).join("");
  else { const by=new Map(); all.forEach(x=>{ const g=cx.kind=="all" && !x.custom ? cxCap(x.kind) : x.group; by.has(g)?by.get(g).push(x):by.set(g,[x]); });
    out.innerHTML=[...by].map(([g,l])=>`<details class="folder" data-cxg="${esc(cx.kind+":"+g)}" ${cx.open.has(cx.kind+":"+g)?"open":""}><summary>${esc(g)} (${l.length})</summary>${l.map(x=>cxRow(x)).join("")}</details>`).join(""); }
  if(cx.kind=="custom" && !all.length) notes.push(CLOUD && !brew ? "Loading…" : "Nothing here yet."); info.textContent=notes.join(" ");
}
const cxFacts = l => `<dl>${l.filter(([,v])=>v).map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
async function cxDetail(id){
  if(id.startsWith("custom/")) return brewDetail(id.slice(7));
  if(id.startsWith("spells/")){ const r=await getJson(SRD+id,true), s=fromSrd(r);
    return cxFacts([["Level",s.level ? `${LEVELS[s.level]} ${s.school.toLowerCase()}` : `${s.school} cantrip`],["Casting time",s.time+(s.ritual?" (ritual)":"")],["Range",s.range],["Components",s.comp],["Duration",s.dur+(s.conc && !/concentration/i.test(s.dur)?" (concentration)":"")],["Saving throw",s.save],["Attack",s.hit?"Spell attack roll":""],[s.dtype=="healing"?"Healing":"Damage",s.dmg && [s.dmg.replace("MOD","spellcasting modifier"),s.dtype=="healing"?"":s.dtype].filter(Boolean).join(" ")],["Classes",(r.classes||[]).map(c=>c.name).join(", ")]])
      +`<p>${esc(s.desc)}</p>`+(s.higher?`<p><b>At higher levels.</b> ${esc(s.higher)}</p>`:""); }
  if(id.startsWith("conditions/")) return `<p>${esc(plain([].concat((await getJson(SRD+id,true)).desc||[]).join("\n")))}</p>`;
  const x=await getJson(OPEN5E+id+"/",true), w=x.weapon, a=x.armor, desc=plain(x.desc);
  return cxFacts([["Kind",[x.category?.name,x.rarity?.name].filter(Boolean).join(", ")],["Attunement",x.requires_attunement ? x.attunement_detail||"Required" : ""],["Damage",w && [w.damage_dice,w.damage_type?.name.toLowerCase()].filter(Boolean).join(" ")],["Properties",w && (w.properties||[]).filter(p=>p.property).map(p=>p.property.name+(p.detail?` (${p.detail})`:"")).join(", ")],
    ["AC",a && a.ac_display],["Strength needed",a && a.strength_score_required ? String(a.strength_score_required) : ""],["Stealth",a && a.grants_stealth_disadvantage ? "Disadvantage" : ""],["Weight",+x.weight ? +x.weight+" lb" : ""],["Cost",+x.cost ? +x.cost+" gp" : ""]])+(desc?`<p>${esc(desc)}</p>`:"");
}
document.addEventListener("toggle", async e => { const el=e.target, {cx:id,cxg}=el.dataset||{};
  if(cxg!==undefined && el.isConnected){ el.open ? cx.open.add(cxg) : cx.open.delete(cxg); return; }
  if(!id || !el.open) return; const b=el.querySelector(".cxb"); if(b.dataset.ok) return;
  b.textContent="Loading…"; try{ b.innerHTML=await cxDetail(id); b.dataset.ok=1; } catch(err){ b.textContent=await netError(err, cxSite(/items\//.test(id)?"items":"")); } }, true);
document.addEventListener("input", e => { if(e.target.id=="cxq"){ cx.q=e.target.value; clearTimeout(cx.wait); cx.wait=setTimeout(cxDraw,120); } });
document.addEventListener("change", e => { const f=e.target.dataset.cxf; if(f){ cx[f]=e.target.value; cxDraw(); } });
document.addEventListener("click", e => { const b=e.target.closest("[data-cxk]"); if(b){ cx.kind=b.dataset.cxk; render(); $(`[data-cxk="${cx.kind}"]`).focus({preventScroll:true}); } });
ICONS.Compendium="M12 6c-2-1.700-5-2-9-2v14c4 0 7 .3 9 2 2-1.700 5-2 9-2V4c-4 0-7 .3-9 2zM12 6v14";
