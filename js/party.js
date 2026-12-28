// DM vidi likove svojih igrača, samo za čitanje; baza ne dozvoljava ni jednu izmjenu
let party=null, partyNote="", partyBusy=null;
const partyOpen=new Set(["p-spells","p-weapons"]); // otvoreni dijelovi u pregledu lika
const pid = c => c.owner_id+"/"+c.id;
// bez naloga DM sam vodi listu: iz fajla koji mu igrač pošalje, ili ručno
const group = () => CLOUD ? party||[] : (D.localParty ??= []);
// prvo samo vremena izmjene, pa se preuzima ono što je novo
async function loadParty(){
  const here=camp; if(!CLOUD || !isAdmin || !here || partyBusy===here) return; partyBusy=here;
  try{
    const now=okay(await sb.from("characters").select("owner_id,id,updated_at").eq("campaign_id",here.id).order("created_at").order("id")).filter(r=>r.owner_id!=user.id), old=new Map((party||[]).map(c=>[pid(c),c]));
    const need=now.filter(r=>old.get(pid(r))?.updated_at!==r.updated_at), fresh=new Map();
    if(need.length) okay(await sb.from("characters").select("owner_id,id,sheet,updated_at").in("id",[...new Set(need.map(r=>r.id))])).forEach(c=>fresh.set(pid(c),c));
    if(camp!==here) return; // u međuvremenu otvorena druga kampanja
    const changed=!party || need.length || now.length!=party.length || partyNote;
    party=now.map(r=>fresh.get(pid(r))||old.get(pid(r))).filter(Boolean); partyNote="";
    if(changed) drawParty(); syncBattle();
  }catch(e){ if(camp!==here) return; partyNote="Couldn't load your players' characters: "+e.message; party ??= []; drawParty(); }
  finally{ if(partyBusy===here) partyBusy=null; }
}
// dok je tab ili pregled otvoren, stanje se samo osvježava
setInterval(() => { if(!document.hidden && isAdmin && (tab=="Players" || $("dialog.party") || (tab=="Encounters" && D.enc.some(x=>x.pid)))) loadParty(); }, 10000);
document.addEventListener("visibilitychange", () => { if(!document.hidden && party && (tab=="Players" || tab=="Encounters")) loadParty(); });
document.addEventListener("click", e => { if(e.target.closest('[data-t="Players"],[data-t="Encounters"]') && party) loadParty(); });

const hpBar = (hp,max) => max ? `<progress max="${max}" value="${Math.max(0,Math.min(max,hp))}" aria-label="HP"></progress>` : "";
const lineOf = s => [`Level ${levelOf()}`, s.race, s.cls].filter(Boolean).map(esc).join(" ");
const hpOf = s => { const max=numOf(s.hpMax), hp=numOf(s.hp) ?? max, t=numOf(s.hpTemp); return {max,hp, text:max===null&&hp===null ? "–" : `${hp??"–"}/${max??"–"}${t>0?` +${t} temp`:""}`}; };
// jedan neispravan zapis ne smije srušiti ostale
const safely = (c,fn) => { try{ return peek({sheet:c.sheet||{}},fn); }catch(e){ return `<p>This character can't be shown.</p>`; } };
const partyCard = c => safely(c, s => { const h=hpOf(s);
  const id=esc(pid(c)), on=inParty(c), here=D.enc.some(x=>x.pid==pid(c));
  return `<div class="pwrap"><button type="button" class="pcard ${h.hp===0?"down":""}" data-party="${id}"><span class="pface" aria-hidden="true">${esc((String(s.name||"?")).trim().slice(0,1).toUpperCase())}</span><span class="ptext"><b>${esc(s.name||"Unnamed character")}</b><span>${lineOf(s)}</span><span class="pnum">AC ${val("ac")} · HP ${h.text}</span>${hpBar(h.hp,h.max)}</span></button><div class="pacts"><button type="button" data-pin="${id}" aria-pressed="${on}">${on?"In the party":"Not in the party"}</button><button type="button" data-pfight="${id}" ${here?"disabled":""}>${here?"In battle":"To battle"}</button></div>${CLOUD?"":`<button type="button" class="trash" data-pdel="${id}" title="Delete" aria-label="Delete ${esc(s.name||"character")}">${BIN}</button>`}</div>`; });
function partyList(){
  if(!CLOUD) return group().length ? `<div class="plist">${group().map(partyCard).join("")}</div>` : `<p>No players yet. Ask your players to export their characters on the player page and send you the file, then import it here.</p>`;
  if(partyNote) return `<p>${esc(partyNote)}</p>`;
  if(!party) return `<p>Loading…</p>`;
  const who=(people||[]).filter(p=>p.approved); if(!who.length) return `<p>No approved players yet. Approve them on the Users tab.</p>`;
  return who.map(p=>{ const l=party.filter(c=>c.owner_id==p.id); return `<h3>${esc(p.name||p.email)}</h3>${l.length ? `<div class="plist">${l.map(partyCard).join("")}</div>` : `<p class="pnone">No character in this campaign yet.</p>`}`; }).join("");
}
heroes = () => group().map(c=>({name:String(c.sheet?.name||""), attr:`href="#" data-party="${esc(pid(c))}"`}));
function drawParty(){ repaint(); const el=$("#party"); if(el) el.innerHTML=partyList(); const box=$("dialog.party"); if(box) fillParty(box); }
// u družini je po pravilu prvi lik svakog odobrenog igrača; DM to može promijeniti
const allowed = c => !CLOUD || (people||[]).some(p=>p.id==c.owner_id && p.approved);
const inParty = c => (D.inParty||{})[pid(c)] ?? (!CLOUD || party.find(x=>x.owner_id==c.owner_id)===c);
const partyFind = id => group().find(c=>pid(c)==id);
const live = c => peek({sheet:c.sheet||{}}, s => { const max=numOf(s.hpMax), hp=numOf(s.hp); return {name:String(s.name||"Unnamed"), ac:val("ac"), hp:hp??max??0, max:Math.max(1,max??hp??1), temp:Math.max(0,numOf(s.hpTemp)??0), bonus:val("init")}; });
function addToBattle(c){ if(D.enc.some(x=>x.pid==pid(c))) return false; const v=live(c); D.enc.push({...v, ini:"", cond:"", pc:true, pid:pid(c)}); return true; }
// vraća objašnjenje kad nema koga dodati
function addParty(){
  if(CLOUD && (!party || !people)) return "Your players are still loading. Try again in a moment.";
  const l=group().filter(c=>allowed(c) && inParty(c)); l.forEach(addToBattle);
  return l.length ? "" : "No characters in the party yet. Choose them on the Players tab.";
}
// HP i AC u borbi prate igračev sheet
function syncBattle(){
  let changed=false;
  D.enc.forEach(x => { const c=x.pid && partyFind(x.pid); if(!c) return; let v; try{ v=live(c); }catch{ return; } for(const k in v) if(x[k]!==v[k]){ x[k]=v[k]; changed=true; } });
  if(!changed) return; save();
  if(tab=="Encounters" && !draft && $("#groups")){ $("#groups").innerHTML=groupsView(); trashes("#groups"); }
}
const partyTab = () => `<div class="phead"><h2>Your players</h2><button type="button" class="p" data-pall>Add party to battle</button></div>${CLOUD ? "" : `<div class="phead poff"><button type="button" data-pimp>Import character</button></div>`}<p id="pmsg" role="status"></p><div id="party">${partyList()}</div>`;
// kartice iz verzije 0.0.2 prelaze u novu listu
if(!CLOUD) onLoad = () => { if(!D.localParty && D.pcs?.length){ D.localParty=D.pcs.map((p,i)=>({owner_id:"local", id:"old"+i, sheet:{name:p.name||"", cls:String(p.cls||"").replace(/\s*(level|lvl)?\s*\d+/i,"").trim(), level:String(p.cls||"").match(/\d+/)?.[0]||"1", ac:p.ac||"", hpMax:p.hp||"", init:p.init||"", feats:[p.notes,p.story].filter(Boolean).join("\n\n")}})); save(); } };
document.addEventListener("click", e => {
  const t=e.target.closest("[data-pin]"), f=e.target.closest("[data-pfight]");
  if(t){ const c=partyFind(t.dataset.pin); (D.inParty ??= {})[pid(c)]=!inParty(c); save(); drawParty(); $(`[data-pin="${CSS.escape(t.dataset.pin)}"]`)?.focus({preventScroll:true}); }
  else if(f){ if(addToBattle(partyFind(f.dataset.pfight)) && D.fight) sortEnc(); save(); drawParty(); }
  else if(e.target.closest("[data-pdel]")){ const c=partyFind(e.target.closest("[data-pdel]").dataset.pdel); askDelete("localParty", group().indexOf(c), c.sheet.name||"this character"); }
  else if(e.target.closest("[data-pimp]")) pickCharFile((c,err) => { if(err){ $("#pmsg").textContent=err; return; }
    const l=group(), k=l.findIndex(x=>x.id==c.id), n={owner_id:"local",...c}; k<0 ? l.push(n) : l[k]=n; save(); drawParty(); $("#pmsg").textContent=`${c.sheet.name} ${k<0?"added":"updated"}.`; });
  else if(e.target.closest("[data-pall]")){ const why=addParty(); if(why){ $("#pmsg").textContent=why; return; } if(D.fight) sortEnc(); addNote=""; save(); tab="Encounters"; render(); scrollTo(0,0); $(".ini")?.focus(); }
});

const pBox = (v,label) => `<div><b>${esc(v)}</b><span>${label}</span></div>`;
const pSec = (id,title,inner) => inner ? `<details data-psec="${id}" ${partyOpen.has(id)?"open":""}><summary>${title}</summary>${inner}</details>` : "";
const pText = t => t?.trim?.() ? `<p class="ptx">${esc(t)}</p>` : "";
const partySheet = c => safely(c, s => {
  const h=hpOf(s), dc=autoText("dc"), wp=allWeapons(), sp=listOf(s.spells), it=listOf(s.items), pro=k=>["","prof","expert"][s["p-"+k]]||"";
  const slots=ORD.map((o,i)=>slotMax(i+1) ? `<span>${o} <b>${slotLeft(i+1)}/${slotMax(i+1)}</b></span>` : "").join("");
  const byLevel=[0,...ORD.map((_,i)=>i+1)].map(n=>{ const l=sp.filter(x=>+x.level==n).sort((a,b)=>String(a.name).localeCompare(String(b.name))); return l.length ? `<p><i>${n?ORD[n-1]:"Cantrips"}:</i> ${l.map(x=>`<span class="${ready(x)?"":"pdim"}">${esc(x.name)}</span>`).join(", ")}</p>` : ""; }).join("");
  const coins=["pp","gp","ep","sp","cp"].filter(k=>numOf(s[k])).map(k=>`${numOf(s[k])} ${k.toUpperCase()}`).join(" · ");
  return `<h2>${esc(s.name||"Unnamed character")}</h2><p class="psub">${lineOf(s)}${s.subcls?" · "+esc(s.subcls):""}${s.background?" · "+esc(s.background):""}${s.insp?" · Heroic Inspiration":""}</p>
  <div class="php"><b>HP ${h.text}</b>${hpBar(h.hp,h.max)}${s.dOk||s.dBad ? `<span>Death saves: ${+s.dOk||0} successes, ${+s.dBad||0} failures</span>` : ""}</div>
  <div class="pgrid">${pBox(val("ac"),"AC")}${pBox(sgn(val("init")),"Initiative")}${pBox(s.speed||"–","Speed")}${pBox(val("passive"),"Passive perception")}${pBox(sgn(val("prof")),"Proficiency")}${pBox(numOf(s.dc)??dc,"Spell save DC")}</div>
  <div class="pgrid">${ABI.map(([a,n])=>pBox(sgn(abiMod(a)),`${n.slice(0,3)} ${numOf(s[a])??10}`)).join("")}</div>
  ${pSec("p-weapons","Weapons",wp.map(w=>`<div class="prow"><b>${esc(w.name||"Weapon")}</b> <span>${[w.atk&&flat(w.atk),w.dmg,w.type,w.range,w.mastery].filter(Boolean).map(esc).join(" · ")}</span>${pText(w.fx)}</div>`).join(""))}
  ${pSec("p-spells","Spells and slots",(slots?`<p class="pslots">${slots}</p>`:"")+byLevel)}
  ${pSec("p-saves","Saving throws and skills",`<div class="pcols">${ABI.map(([a,n])=>`<span class="${pro("sv-"+a)}">${n} save <b>${sgn(val("sv-"+a))}</b></span>`).join("")}</div><div class="pcols">${SKILLS.map(([n])=>`<span class="${pro("sk-"+n)}">${n} <b>${sgn(val("sk-"+n))}</b></span>`).join("")}</div>`)}
  ${pSec("p-items","Items and currency",(coins?`<p>${coins}</p>`:"")+it.map(x=>`<div class="prow"><b>${esc(x.name||"Item")}</b>${qtyOf(x)!=1?" × "+qtyOf(x):""} <span>${[x.eq&&"Equipped",x.on&&"Attuned"].filter(Boolean).join(" · ")}</span>${pText(x.desc)}</div>`).join(""))}
  ${pSec("p-featlist","Feats",listOf(s.featList).map(f=>`<div class="prow"><b>${esc(f.name||"Feat")}</b> <span>${esc(featInfo(f))}</span>${pText(f.desc)}</div>`).join(""))}
  ${pSec("p-feats","Features and proficiencies",listOf(s.classFeats).map(f=>`<div class="prow"><b>${esc(f.name||"Feature")}</b> <span>Level ${esc(f.level)}</span></div>`).join("")+pText(s.feats)+pText(s.profs)+pText(s.langs))}`; });
function fillParty(box){
  const c=partyFind(box.dataset.pid), body=box.firstElementChild, y=box.scrollTop;
  body.innerHTML=c ? partySheet(c) : `<p>This character was deleted.</p>`; box.scrollTop=y;
}
document.addEventListener("click", e => {
  const b=e.target.closest("[data-party]"); if(!b) return;
  const box=document.createElement("dialog"); box.className="party"; box.dataset.pid=b.dataset.party; box.setAttribute("aria-label","Character sheet, read only");
  box.innerHTML=`<div></div><div class="pend"><small>${CLOUD?"Read only. Updates by itself.":"Read only. Import a newer file to update it."}</small><button type="button" class="p">Close</button></div>`; fillParty(box);
  const close=()=>{ box.close(); box.remove(); };
  box.addEventListener("click", x=>{ if(x.target.closest(".pend button")) close(); });
  box.addEventListener("cancel", x=>{ x.preventDefault(); close(); });
  box.addEventListener("keydown", x=>{ x.stopPropagation(); if(x.key=="Escape"){ x.preventDefault(); close(); } });
  document.body.append(box); box.showModal(); box.querySelector(".pend button").focus({preventScroll:true}); box.scrollTop=0;
});
document.addEventListener("toggle", e => { const p=e.target.dataset?.psec; if(p && e.target.isConnected) e.target.open ? partyOpen.add(p) : partyOpen.delete(p); }, true);
