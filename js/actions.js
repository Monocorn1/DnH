// najveća inicijativa prva, kod istog broja veći bonus; onaj ko je na potezu ostaje na potezu
const iniOf = c => c.ini==="" || c.ini==null || isNaN(c.ini) ? -999 : +c.ini;
const byIni = (a,b) => iniOf(b)-iniOf(a) || (+b.bonus||0)-(+a.bonus||0);
function sortEnc(){ const cur=D.enc[D.turn]; D.enc.sort(byIni); D.turn=Math.max(0,D.enc.indexOf(cur)); }
function askEnd(){
  const box=document.createElement("dialog"); box.className="ask"; box.setAttribute("aria-label","End battle");
  box.innerHTML=`<p><b>End battle?</b><br>This will clear the screen!</p><div class="row end"><button type="button" class="p" value="yes">End battle</button><button type="button" autofocus>Cancel</button></div>`;
  const shut=()=>{ box.close(); box.remove(); };
  box.addEventListener("click", e=>{ const b=e.target.closest("button"); if(!b) return; shut(); if(b.value=="yes"){ acts.clear(); save(); render(); } });
  box.addEventListener("keydown", e=>{ e.stopPropagation(); if(e.key=="Escape"){ e.preventDefault(); shut(); } });
  document.body.append(box); box.showModal();
}
function closeDraft(){ const back=draft?.back; draft=null; render(); if(back) searchMonsters(true); }
// Esc usred pisanja monstera prvo pita
function escDraft(){
  if(!(draft?.l=="monsters" && !draft.view && draft.dirty)){ closeDraft(); return; }
  if(document.querySelector("dialog.ask")) return;
  const box=document.createElement("dialog"); box.className="ask"; box.setAttribute("aria-label","Discard changes");
  box.innerHTML=`<p>Discard your changes to this monster?</p><div class="row end"><button type="button" class="p" value="yes">Discard</button><button type="button" autofocus>Keep editing</button></div>`;
  const shut=()=>{ box.close(); box.remove(); };
  box.addEventListener("click", e=>{ const b=e.target.closest("button"); if(!b) return; shut(); if(b.value=="yes") closeDraft(); });
  box.addEventListener("keydown", e=>{ e.stopPropagation(); if(e.key=="Escape"){ e.preventDefault(); shut(); } });
  document.body.append(box); box.showModal();
}
const acts = {
  newS: () => { draft={l:"sessions", item:{name:"Session "+(D.sessions.length+1), date:new Date().toISOString().slice(0,10)}}; },
  newM: n => { draft={l:"monsters", item:{folder:D.folders[n]?.id||"", attacks:[]}}; },
  newF: () => { draft={l:"folders", item:{id:Date.now().toString(36)+d(1e6)}}; },
  newN: n => { draft={l:"npcs", item:{folder:D.npcFolders[n]?.id||""}}; },
  newNF: () => { draft={l:"npcFolders", item:{id:Date.now().toString(36)+d(1e6)}}; },
  newNoteF: () => { draft={l:"noteFolders", item:{id:Date.now().toString(36)+d(1e6)}}; },
  newNote: () => { draft={l:"notes", item:{}}; },
  newBoss: () => { draft={l:"npcs", item:{folder:"bb-boss"}}; },
  addPCs: () => { addNote=addParty(); },
  addM: i => { const m=D.monsters[i], name=m.name||"Monster"; let no=1; while(D.enc.some(c=>c.name==name+" "+no)) no++; add(name+" "+no, +m.ac||10, +m.hp||1, initOf(m)); D.enc.at(-1).sb=structuredClone(m); draft=null; },
  startB: () => { D.fight=true; D.round=1; D.turn=0; sortEnc(); D.turn=0; },
  next: () => { if(!D.enc.length) return; if(++D.turn>=D.enc.length){D.turn=0;D.round++;} },
  clear: () => { D.enc=[];D.turn=0;D.round=1;D.fight=false; },
  dmg: () => { const c=draft.item; c.hp=Math.max(0,c.hp-Math.abs(+$("#vnew").value||0)); },
  heal: () => { const c=draft.item; c.hp=Math.min(c.max,c.hp+Math.abs(+$("#vnew").value||0)); },
  del: (i,l) => { D[l].splice(i,1); if(l=="enc"){ if(i<D.turn) D.turn--; if(D.turn>=D.enc.length) D.turn=0; if(!D.enc.length) D.fight=false; } }
};
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if(!b) return;
  if(b.dataset.t){ const same=tab==b.dataset.t; tab=b.dataset.t; draft=null; render(); if(!same) scrollTo(0,0); return; } // novi tab počinje od vrha
  const a=b.dataset.a, i=+b.dataset.i; if(!a) return;
  if(a=="roll"){
    const n=Math.max(1,Math.min(+$("#n").value||1,20)), m=+$("#mod").value||0, r=Array.from({length:n},()=>d(i)), sum=r.reduce((x,y)=>x+y,m);
    if($("#res")) $("#res").textContent="…";
    throwDice(r.map(value=>({sides:i, value})), ()=>{
      if(!$("#res")) return;
      $("#res").textContent=sum;
      $("#log").insertAdjacentHTML("afterbegin",`<div>${n}d${i}${m?(m>0?"+":"")+m:""}: ${r.join(", ")} = <b>${sum}</b></div>`);
      while($("#log").children.length>5) $("#log").lastElementChild.remove();
    });
    return;
  }
  if((a=="del"||a=="clear") && !b.dataset.ok){
    const old=b.textContent; b.dataset.ok=1; b.textContent="Sure?";
    setTimeout(()=>{ delete b.dataset.ok; b.textContent=old; },3000); return;
  }
  if(a=="openP"){ const l={Sessions:"sessions",Notes:"notes",NPCs:"npcs",Encounters:"enc"}[tab]; draft={l, idx:i, item:{...D[l][i]}}; render(); return; }
  if(a=="openFolder"){ const l={NPCs:"npcFolders",Notes:"noteFolders"}[tab]||"folders"; draft={l, idx:i, item:{...D[l][i]}}; render(); return; }
  if(a=="openM"){ draft={l:"monsters", idx:i, view:true, item:structuredClone(D.monsters[i])}; render(); return; }
  if(a=="editM"){ draft.view=false; draft.back=false; render(); return; }
  if(a=="addAtk" || a=="delAtk"){ // dugačak prozor ostaje na istom mjestu
    const k=b.dataset.list, l=(draft.item[k] ||= []), y=$("dialog.sheet").scrollTop; draft.dirty=true;
    a=="addAtk" ? l.push(k=="traits" ? {} : {atk:k=="attacks"?ATK[0]:"none"}) : l.splice(i,1);
    render(); $("dialog.sheet").scrollTop=y; if(a=="addAtk") $(`dialog [data-list="${k}"][data-atk="${l.length-1}"]`).focus(); return;
  }
  if(a=="saveNote" || a=="dropNote"){ const n=D[b.dataset.l][i]; if(a=="saveNote" && pend.has(n)){ n.notes=pend.get(n); save(); } pend.delete(n); render(); return; }
  if(a=="findM"){ searchMonsters(); return; }
  if(a=="startB" && !b.dataset.sure){ // prvo provjeri da li je inicijativa svih igrača upisana
    const miss=D.enc.filter(c=>iniOf(c)==-999);
    if(miss.length){ const p=$("#need"); p.hidden=false; p.textContent=`No initiative yet: ${miss.map(c=>c.name).join(", ")}. Without it they go last.`; b.dataset.sure=1; b.textContent="Start anyway"; return; }
  }
  if(a=="endB"){ askEnd(); return; }
  if(a=="closeP"){ closeDraft(); return; }
  if(a=="dmg" || a=="heal"){ acts[a](); render(); return; }
  if(a=="del") draft = null;
  if(a=="newS" || a=="newN" || a=="newM" || a=="newNote" || a=="newNoteF" || a=="newF" || a=="newNF" || a=="newBoss"){ acts[a](i); render(); return; }
  if(a=="addDraft"){ if(draft.l=="monsters") tidyMonster(draft.item); if(draft.l=="npcs" && draft.idx!==undefined){ const was=(D.npcs[draft.idx].name||"").trim(), now=(draft.item.name||"").trim(); if(was && now && was!==now) renameMentions(draft.idx, now); } if(draft.idx===undefined) D[draft.l][draft.l=="sessions"?"unshift":"push"](draft.item); else if(draft.l=="notes" || draft.l=="sessions"){ const {name,date,folder}=draft.item; Object.assign(D[draft.l][draft.idx], draft.l=="notes"?{name,folder:folder||""}:{name,date}); }
    else D[draft.l][draft.idx]=draft.item;
    if(draft.l=="notes") openF.add(D.noteFolders.some(f=>f.id===draft.item.folder) ? draft.item.folder : "note-unassigned"); if(draft.l=="noteFolders") openF.add(draft.item.id);
    if(draft.l=="npcs") oneBoss(draft.item); if(draft.l=="monsters") openF.add(D.folders.some(f=>f.id===draft.item.folder) ? draft.item.folder : "unassigned"); if(draft.l=="npcs") openF.add(isBB(draft.item) ? "bigbad" : D.npcFolders.some(f=>f.id===draft.item.folder) ? draft.item.folder : "npc-unassigned"); if(draft.l=="enc" && D.fight) sortEnc(); draft=null; save(); render(); return; }
  addNote=""; acts[a](i,b.dataset.l); if(D.fight && (a=="addM"||a=="addPCs")) sortEnc(); save(); render(); if(a=="addPCs") $(".ini")?.focus();
});
document.addEventListener("cancel", e => { if(e.target.tagName=="DIALOG" && !e.target.matches(".wbox,.ask,.party")){ e.preventDefault(); escDraft(); } }, true);
document.addEventListener("toggle", e => { if(draft && e.target.classList.contains("bs")) draft[e.target.classList.contains("nt")?"openN":"open"]=e.target.open; }, true);
document.addEventListener("toggle", e => { const n=D[e.target.dataset?.l]?.[e.target.dataset?.n]; if(n) e.target.open ? opened.add(n) : opened.delete(n); }, true);
// Enter = save, Shift+Enter = new line, Esc = discard; na telefonu i tabletu Enter u velikom polju uvijek ide u novi red
const TOUCH = matchMedia("(pointer:coarse)");
document.addEventListener("keydown", e => {
  const el=e.target, dlg=el.closest?.("dialog"), note=el.dataset?.note;
  if(e.isComposing || (!dlg && note===undefined)) return;
  if(e.key=="Escape"){
    e.preventDefault();
    if(dlg) escDraft();
    else { pend.delete(D[el.dataset.l][note]); render(); $(`[data-note="${note}"]`).focus(); }
  } else if(e.key=="Enter" && !e.shiftKey && el.matches("textarea, input:not([type=file])") && el.id!="vnew" && !el.matches(".edit textarea, .npcf textarea") && !(TOUCH.matches && el.matches("textarea"))){
    e.preventDefault();
    if(dlg) dlg.querySelector('[data-a="addDraft"]').click();
    else { $(`[data-a="saveNote"][data-i="${note}"]`).click(); $(`[data-note="${note}"]`).focus(); }
  }
});
document.addEventListener("toggle", e => { const f=e.target.dataset?.f; if(f) e.target.open ? openF.add(f) : openF.delete(f); }, true);
// Enter ide na sljedećeg igrača, a poslije zadnjeg na Start battle
document.addEventListener("keydown", e => { if(e.key!="Enter" || !e.target.matches?.(".ini")) return; e.preventDefault();
  const l=[...document.querySelectorAll(".ini")]; (l[l.indexOf(e.target)+1] || $('[data-a="startB"]'))?.focus(); });
document.addEventListener("input", e => { if(!e.target.matches?.(".ini")) return; // kartice se redaju dok upisuješ
  D.enc[e.target.dataset.i].ini=e.target.value; // ovaj slušalac radi prije općeg upisa polja
  $("#groups").innerHTML=groupsView(); trashes("#groups");
  const b=$('[data-a="startB"]'); if(b?.dataset.sure){ delete b.dataset.sure; b.textContent="Start battle"; $("#need").hidden=true; } });
