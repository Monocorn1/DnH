// DM vodi više kampanja; svaka ima svoj D, a na nalogu i svoje igrače i invite
let camps=[], camp=null, crowd=[], edits=0; // crowd: ko je u kojoj kampanji, za brojeve na karticama
const NEED_DB = "This server still has the 0.0.3 database. Run supabase/upgrade-0.0.4.sql in Supabase once, then refresh.";
const oldDb = e => /^(PGRST20[25]|42P01|42883)$/.test(e?.code||"");
views.Campaigns = () => campsView();
ICONS.Campaigns = "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15";
const campKey = id => id=="first" ? "dmsto" : "dmsto-"+id; // prva kampanja ostaje na mjestu iz ranijih verzija
storeKey = () => campKey(camp.id);
const readJson = k => { try{ return JSON.parse(localStorage.getItem(k)); }catch{ return null; } };
function localCamps(){ return readJson("dmsto-camps") || (hasStuff(readJson("dmsto")) ? [{id:"first", name:"My campaign"}] : []); }
const keepLocal = () => localStorage.setItem("dmsto-camps", JSON.stringify(camps));
const at = v => { try{ if(v===undefined) return sessionStorage.getItem("dmsto-camp"); v ? sessionStorage.setItem("dmsto-camp",v) : sessionStorage.removeItem("dmsto-camp"); }catch{} return null; };

const readCamp = async id => CLOUD ? okay(await sb.from("campaign_data").select("data").eq("campaign_id",id).maybeSingle())?.data ?? null : readJson(campKey(id));
const writeCamp = async (id,data) => { if(CLOUD) okay(await sb.from("campaign_data").upsert({campaign_id:id, data})); else localStorage.setItem(campKey(id), JSON.stringify(data)); };
cloudRead = () => readCamp(camp.id);
cloudWrite = () => writeCamp(camp.id, pack());
const makeCamp = async name => { if(CLOUD) return okay(await sb.from("campaigns").insert({name}).select("id,name").single());
  const c={id:"c"+Date.now().toString(36)+d(1e6), name}; camps.push(c); keepLocal(); return c; };
async function loadCamps(){
  if(!CLOUD){ camps=localCamps(); return; }
  const n=edits, [a,b]=await Promise.all([sb.from("campaigns").select("id,name").order("created_at"), sb.from("members").select("campaign_id,status")]);
  okay(a); okay(b); if(n!=edits) return; // lista je u međuvremenu mijenjana ovdje
  camps=a.data; crowd=b.data;
}
// prva prijava na prazan nalog: kampanje iz ovog browsera mogu preći na server
async function moveLocal(){
  const list=localCamps().map(c=>({...c, data:readJson(campKey(c.id))})).filter(c=>hasStuff(c.data));
  if(!list.length || camps.length>1 || stash("dmsto-moved") || (camps.length && await readCamp(camps[0].id))) return;
  if(await askMove()) for(const [i,c] of list.entries()){ const to=i==0 && camps[0] || await makeCamp(c.name); const {custom,...data}=c.data; await writeCamp(to.id, data); if(custom?.length) okay(await sb.from("homebrew").insert(custom.map(x=>toRow(x,to.id)))); }
  stash("dmsto-moved","1"); await loadCamps();
}
begin = async u => {
  user=u; mayMove=false;
  try{
    if(CLOUD) okay(await sb.rpc("dm_start"));
    await loadCamps(); if(CLOUD) await moveLocal();
  }catch(e){ say(oldDb(e) ? NEED_DB : "Loading failed: "+e.message+". Refresh the page."); return; }
  const c=camps.find(x=>x.id==at()); // osvježena stranica ostaje u istoj kampanji
  if(c && await openCamp(c)) return;
  showCamps();
};
function showCamps(){
  camp=null; at(null); D=blank(); draft=null; party=people=invites=brew=null; partyNote=addNote=""; tab="Campaigns";
  $("#auth").hidden=true; $("#app").hidden=false; $("#msg").textContent=""; render();
}
async function openCamp(c){
  camp=c; party=people=invites=brew=null; partyNote=addNote=""; draft=null; tab="Sessions";
  if(!await open_(user)){ const why=$("#msg").textContent; showCamps(); say(why); return false; }
  at(c.id); scrollTo(0,0); if(CLOUD){ loadPeople(); loadBrew(); } return true;
}
tabList = () => camp ? ["Campaigns", ...Object.keys(views).filter(t=>!["Campaigns","Users","Options"].includes(t)), ...(isAdmin ? ["Users"] : []), "Options"] : ["Campaigns","Options"];
tabNote = () => camp?.name||"";
beforeRender = () => { if(!camp && tab!="Options") tab="Campaigns"; $("#camp").textContent=camp?.name||""; };

// izlaz iz kampanje tek kad je sve sačuvano; tekst bilješke koji nije sačuvan prvo pita
const unsaved = () => [["notes",D.notes],["sessions",D.sessions]].flatMap(([,l])=>l.filter(n=>pend.has(n) && pend.get(n)!==(n.notes??"")));
async function leaveCamp(){
  const left=unsaved();
  if(left.length){ const go=await askChoice(`<b>Save before you leave?</b><br>${left.map(n=>esc(n.name||"Untitled")).join(", ")} ${left.length>1?"have":"has"} text that isn't saved.`, [["save","Save"],["drop","Discard"],["","Cancel"]]);
    if(!go) return; if(go=="save"){ left.forEach(n=>{ n.notes=pend.get(n); }); save(); } left.forEach(n=>pend.delete(n)); }
  if(!await (timer ? write() : writing) && !await write()){ say("Your last change isn't saved yet, so the campaign stays open. Check your internet and try again."); return; }
  showCamps(); scrollTo(0,0);
  if(CLOUD) try{ await loadCamps(); if(!camp) render(); }catch{} // novi zahtjevi igrača
}
const askChoice = (html,btns) => new Promise(done => {
  const box=document.createElement("dialog"); box.className="ask"; box.setAttribute("aria-label","Confirm");
  box.innerHTML=`<p>${html}</p><div class="row end">${btns.map(([v,t],i)=>`<button type="button" class="${i?"":"p"}" value="${v}">${t}</button>`).join("")}</div>`;
  const end=v=>{ box.close(); box.remove(); done(v); };
  box.addEventListener("click", e=>{ const b=e.target.closest("button"); if(b) end(b.value); });
  box.addEventListener("cancel", e=>{ e.preventDefault(); end(""); }); box.addEventListener("keydown", e=>e.stopPropagation());
  document.body.append(box); box.showModal();
});

const campNote = c => { const l=crowd.filter(m=>m.campaign_id==c.id), n=l.filter(m=>m.status=="approved").length, w=l.filter(m=>m.status=="waiting").length;
  return CLOUD ? `<span>${n==1?"1 player":n+" players"}${w?` · <b class="wait">${w} waiting for approval</b>`:""}</span>` : ""; };
const PEN = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/></svg>`;
const DOWN = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>`;
const campsView = () => `<div class="camps"><h2>Your campaigns</h2>${camps.length ? `<div class="plist">${camps.map((c,i)=>`<div class="camp"><button type="button" class="pcard" data-camp="${i}" aria-label="Open ${esc(c.name)}"><span class="pface" aria-hidden="true">${esc(c.name.trim().slice(0,1).toUpperCase())}</span><span class="ptext"><b>${esc(c.name)}</b>${campNote(c)}</span></button>
  <button type="button" class="trash save" data-cexp="${i}" title="Export" aria-label="Export ${esc(c.name)}">${DOWN}</button><button type="button" class="trash pen" data-cren="${i}" title="Rename" aria-label="Rename ${esc(c.name)}">${PEN}</button><button type="button" class="trash" data-cdel="${i}" title="Delete" aria-label="Delete ${esc(c.name)}">${BIN}</button></div>`).join("")}</div>` : `<p>You don't have a campaign yet. Create your first one to start.</p>`}
  <div class="cnew"><button type="button" class="p" data-cnew>New campaign</button><button type="button" data-cimp>Import campaign</button></div><p id="cmsg" role="status"></p></div>`;

// jedan prozor za ime: nova, preimenovanje i potvrda brisanja; go vraća grešku ili ništa
function campBox({title,label,value="",text="",btn,go}){
  const box=document.createElement("dialog"); box.className="wbox"; box.setAttribute("aria-label",title);
  box.innerHTML=`<form><h2>${esc(title)}</h2>${text}<label class="fl"><input name="n" maxlength="60" autocomplete="off" value="${esc(value)}"><span>${esc(label)}</span></label><p role="status"></p><div class="wend"><button type="button">Cancel</button><button class="p">${btn}</button></div></form>`;
  const close=()=>{ box.close(); box.remove(); }, out=box.querySelector("[role=status]");
  box.addEventListener("submit", async e=>{ e.preventDefault(); const b=box.querySelector("button.p"), name=box.querySelector("input").value.trim(); if(!name){ out.textContent="Type a name first."; return; }
    b.disabled=true; let why; try{ why=await go(name); }catch(err){ why=await netWords(err.message); } b.disabled=false; if(why) out.textContent=why; else close(); });
  box.addEventListener("click", e=>{ if(e.target.closest("button[type=button]")) close(); }); box.addEventListener("cancel", e=>{ e.preventDefault(); close(); }); box.addEventListener("keydown", e=>e.stopPropagation());
  document.body.append(box); box.showModal(); box.querySelector("input").select();
}
const renameCamp = c => campBox({title:"Rename campaign", label:"Campaign name", value:c.name, btn:"Save", go:async name => {
  if(CLOUD) okay(await sb.from("campaigns").update({name}).eq("id",c.id)); edits++; const now=camps.find(x=>x.id==c.id); if(now) now.name=name; if(!CLOUD) keepLocal(); render(); }});
const deleteCamp = c => campBox({title:"Delete campaign", label:"Type the campaign name to confirm", btn:"Delete forever",
  text:`<p>This deletes <b>${esc(c.name)}</b> with all its sessions, notes, NPCs, monsters, battle, and custom items and spells. It can't be undone.${CLOUD?" Players keep their accounts and characters.":""}</p>`, go:async name => {
  if(name.toLowerCase()!=c.name.trim().toLowerCase()) return "That isn't the campaign's name.";
  if(CLOUD) okay(await sb.from("campaigns").delete().eq("id",c.id)); else localStorage.removeItem(campKey(c.id));
  edits++; camps=camps.filter(x=>x.id!=c.id); if(!CLOUD) keepLocal(); render(); }});
document.addEventListener("click", e => {
  const o=e.target.closest("[data-camp]"), r=e.target.closest("[data-cren]"), x=e.target.closest("[data-cdel]");
  if(o){ if(o.disabled) return; document.querySelectorAll("[data-camp]").forEach(b=>b.disabled=true); say("Loading…"); openCamp(camps[o.dataset.camp]); }
  else if(r) renameCamp(camps[r.dataset.cren]);
  else if(x) deleteCamp(camps[x.dataset.cdel]);
  else if(e.target.closest("[data-cexp]")) exportCamp(camps[e.target.closest("[data-cexp]").dataset.cexp], e.target.closest("[data-cexp]"));
  else if(e.target.closest("[data-cimp]")) pickFile(readCampFile,20e6,(f,err) => { if(err) $("#cmsg").textContent=err; else importCamp(f); });
  else if(e.target.closest("[data-cnew]")) campBox({title:"New campaign", label:"Campaign name", btn:"Create", go:async name => { const c=await makeCamp(name); if(CLOUD){ edits++; camps.push(c); } await openCamp(c); }});
  else if(e.target.closest("[data-copyto]")) copyTo(draft.l, structuredClone(draft.item));
});
// tab Campaigns izlazi iz kampanje, pa prvo čuva
document.addEventListener("click", e => { if(!camp || !e.target.closest('nav [data-t="Campaigns"]')) return; e.stopPropagation(); menu(false); leaveCamp(); }, true);

// NPC, monster ili custom zapis u drugu kampanju: odvojena kopija, bez foldera
const copyBtn = () => camps.length>1 && draft?.idx!==undefined ? `<button type="button" data-copyto>Copy to campaign</button>` : "";
function copyTo(l,item){
  const others=camps.filter(c=>c.id!=camp.id), name=item.name||"This card"; if(l!="custom") item.folder="";
  if(l=="monsters") tidyMonster(item);
  const box=document.createElement("dialog"); box.className="wbox"; box.setAttribute("aria-label","Copy to campaign");
  box.innerHTML=`<h2>Copy ${esc(name)} to…</h2><div class="copyl">${others.map((c,i)=>`<button type="button" data-i="${i}">${esc(c.name)}</button>`).join("")}</div><p role="status">The copy is separate; later changes here don't affect it.</p><div class="wend"><button type="button" value="close">Done</button></div>`;
  const close=()=>{ box.close(); box.remove(); }, out=box.querySelector("[role=status]");
  box.addEventListener("click", async e=>{ e.stopPropagation(); const b=e.target.closest("button"); if(!b) return; if(b.value=="close"){ close(); return; }
    const to=others[b.dataset.i]; b.disabled=true; out.textContent="Copying…";
    try{ if(l=="custom" && CLOUD) okay(await sb.from("homebrew").insert(toRow(item,to.id)));
      else { const data={custom:[], ...blank(), ...await readCamp(to.id)}; data[l].push({...structuredClone(item), ...(l=="custom" && {id:"c"+Date.now().toString(36)+d(1e6)})}); await writeCamp(to.id,data); }
      b.textContent=to.name+" · copied"; out.textContent=`${name} is now in ${to.name}${l=="custom" ? "" : ", under Unassigned"}.`; }
    catch(err){ b.disabled=false; out.textContent="Couldn't copy: "+await netWords(err.message); } });
  box.addEventListener("cancel", e=>{ e.preventDefault(); e.stopPropagation(); close(); }); box.addEventListener("keydown", e=>e.stopPropagation());
  document.body.append(box); box.showModal();
}

// kampanja kao fajl: sve što DM čuva u njoj i custom predmeti i čarolije; bez igračevih naloga, invitea i adrese servera
async function exportCamp(c,b){
  b.disabled=true; $("#cmsg").textContent="Preparing the file…"; let why="";
  try{ const {custom,...data}={...blank(), ...await readCamp(c.id)};
    const own=CLOUD ? okay(await sb.from("homebrew").select("id,kind,data").eq("campaign_id",c.id).order("created_at")).map(fromRow) : custom||[];
    const now=new Date(), day=[now.getFullYear(),now.getMonth()+1,now.getDate()].map(n=>String(n).padStart(2,"0")).join("-");
    saveFile({format:"dnh-campaign", v:1, name:c.name, saved:now.toISOString(), data:{...data, custom:own}}, c.name, " campaign "+day);
    why=`${c.name} exported. Keep the file somewhere safe.`; }
  catch(e){ why="Couldn't export: "+await netWords(e.message); }
  b.disabled=false; if($("#cmsg")) $("#cmsg").textContent=why;
}
// iz fajla prolazi samo oblik koji aplikacija poznaje; brojevi u borbi moraju biti brojevi
const plainText = v => v===null || v===undefined || typeof v=="object" ? "" : String(v);
const flatten = o => Object.fromEntries(Object.entries(o).filter(([k,v])=>k!="__proto__" && (v===null || typeof v!="object")));
const named = (l,more=()=>({})) => listOf(l).map(x=>({...flatten(x), name:plainText(x.name), ...("notes" in x && {notes:plainText(x.notes)}), ...("folder" in x && {folder:plainText(x.folder)}), ...more(x)}));
const cleanEntries = l => listOf(l).map(a=>Object.fromEntries(Object.entries(flatten(a)).map(([k,v])=>[k,plainText(v)])));
const cleanMonster = m => ({...flatten(m), name:plainText(m.name), folder:plainText(m.folder), ...Object.fromEntries(SECTIONS.filter(([k])=>k in m).map(([k])=>[k,cleanEntries(m[k])]))});
function readCampFile(text){
  let f; try{ f=JSON.parse(text); }catch{ f=null; }
  if(f?.format=="dnh-character") throw new Error("That's a character file. Import it on the Players tab, inside a campaign.");
  if(f?.format!="dnh-campaign" || !f.data || typeof f.data!="object") throw new Error("That isn't a campaign file from this app.");
  if(+f.v>1) throw new Error("This file is from a newer version of the app. Update the app first.");
  const x=f.data, num=(v,low=0)=>Math.max(low,Math.round(+v)||0), folders=l=>named(l).filter(o=>plainText(o.id)).map(o=>({id:String(o.id), name:o.name}));
  const data={...blank(), npcFolders:folders(x.npcFolders), noteFolders:folders(x.noteFolders), folders:folders(x.folders), notes:named(x.notes), npcs:named(x.npcs), monsters:listOf(x.monsters).map(cleanMonster),
    sessions:named(x.sessions, o=>({date:plainText(o.date)}))};
  data.localParty=listOf(x.localParty).flatMap(c=>{ try{ return [{owner_id:"local", ...readChar(JSON.stringify({format:"dnh-character", id:c.id, sheet:c.sheet}))}]; }catch{ return []; } });
  const here=new Set(CLOUD ? [] : data.localParty.map(pid)); // borac ostaje vezan samo za lika koji je zaista tu
  data.enc=named(x.enc, o=>({ac:num(o.ac), hp:num(o.hp), max:num(o.max,1), ini:o.ini==="" || isNaN(o.ini) ? "" : +o.ini, bonus:Math.round(+o.bonus)||0, cond:plainText(o.cond), pc:!!o.pc, ...("temp" in o && {temp:num(o.temp)}), ...(o.sb && typeof o.sb=="object" && {sb:cleanMonster(o.sb)}), ...(Array.isArray(o.atk) && {atk:cleanEntries(o.atk)}), pid:here.has(o.pid) ? o.pid : undefined}));
  data.fight=!!x.fight && data.enc.length>0; data.turn=Math.min(num(x.turn),Math.max(0,data.enc.length-1)); data.round=num(x.round,1);
  if(!CLOUD) data.inParty=Object.fromEntries(Object.entries(x.inParty && typeof x.inParty=="object" ? x.inParty : {}).filter(([k,v])=>here.has(k) && typeof v=="boolean"));
  const ids=new Set();
  const custom=listOf(x.custom).filter(o=>["item","spell"].includes(o.kind) && plainText(o.name)).map(o=>{ let id=plainText(o.id); if(!/^[\w-]{1,60}$/.test(id) || ids.has(id)) id="c"+Date.now().toString(36)+d(1e9); ids.add(id);
    const obj=v=>v && typeof v=="object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(flatten(v)).map(([k,t])=>[k,plainText(t)])) : null, dice=obj(o.dice), dice2=obj(o.dice2);
    return {...flatten(o), id, name:plainText(o.name), ...(o.kind=="spell" && {level:Math.min(9,num(o.level))}), ...(Array.isArray(o.cls) && {cls:o.cls.filter(c=>CASTERS.includes(c))}), ...(dice && {dice}), ...(dice2 && {dice2})}; });
  return {name:plainText(f.name).trim().slice(0,60)||"Imported campaign", data, custom};
}
// uvijek nova kampanja, nikad preko postojeće
function importCamp(f){
  const n=(l,one,many)=>l.length ? `${l.length} ${l.length==1?one:many||one+"s"}` : "", taken=new Set(camps.map(c=>c.name.trim().toLowerCase()));
  let name=f.name, i=2; while(taken.has(name.toLowerCase())) name=`${f.name.slice(0,54)} (${i++})`;
  const what=[n(f.data.sessions,"session"),n(f.data.notes,"note"),n(f.data.npcs,"NPC"),n(f.data.monsters,"monster"),n(f.custom,"custom item or spell","custom items and spells"),CLOUD?"":n(f.data.localParty,"player character")].filter(Boolean).join(", ");
  campBox({title:"Import campaign", label:"Campaign name", value:name, btn:"Import", text:`<p>${what ? "In this file: "+esc(what)+"." : "This campaign file is empty."}</p><p>It's added as a new campaign. Your other campaigns stay as they are.${CLOUD?" Invite your players to it again; they bring their own characters.":""}</p>`,
    go:async name => { let c;
      try{ c=await makeCamp(name); await writeCamp(c.id, CLOUD ? f.data : {...f.data, custom:f.custom}); if(CLOUD && f.custom.length) okay(await sb.from("homebrew").insert(f.custom.map(x=>toRow(x,c.id)))); }
      catch(e){ if(c){ try{ if(CLOUD) await sb.from("campaigns").delete().eq("id",c.id); else { localStorage.removeItem(campKey(c.id)); camps=camps.filter(x=>x.id!=c.id); keepLocal(); } }catch{} }
        return e?.name=="QuotaExceededError" ? "There isn't enough space in this browser for this campaign." : "Couldn't import: "+await netWords(e.message); }
      if(CLOUD){ edits++; camps.push(c); } await openCamp(c); }});
}
