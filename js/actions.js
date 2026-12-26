const acts = {
  newS: () => { draft={l:"sessions", item:{name:"Session "+(D.sessions.length+1), date:new Date().toISOString().slice(0,10)}}; },
  newP: () => { draft={l:"pcs", item:{}}; },
  newM: n => { draft={l:"monsters", item:{folder:D.folders[n]?.id||""}}; },
  newF: () => { draft={l:"folders", item:{id:Date.now().toString(36)+d(1e6)}}; },
  newN: n => { draft={l:"npcs", item:{folder:D.npcFolders[n]?.id||""}}; },
  newNF: () => { draft={l:"npcFolders", item:{id:Date.now().toString(36)+d(1e6)}}; },
  newNote: () => { draft={l:"notes", item:{}}; },
  newBoss: () => { draft={l:"npcs", item:{folder:"bb-boss"}}; },
  newMinion: () => { draft={l:"npcs", item:{folder:"bb-minion"}}; },
  addPCs: () => D.pcs.forEach(p => { const n=p.name||"PC"; if(!D.enc.some(c=>c.name==n)) add(n, +p.ac||10, +p.hp||1, +p.init||0, true); }),
  addM: i => { const m=D.monsters[i], name=m.name||"Monster"; let no=1; while(D.enc.some(c=>c.name==name+" "+no)) no++; add(name+" "+no, +m.ac||10, +m.hp||1, +m.init||0); D.enc.at(-1).atk=structuredClone(m.attacks||[]); },
  sort: () => { D.enc.sort((a,b)=>(+b.ini||0)-(+a.ini||0)); D.turn=0; },
  next: () => { if(!D.enc.length) return; if(++D.turn>=D.enc.length){D.turn=0;D.round++;} },
  clear: () => { D.enc=[];D.turn=0;D.round=1; },
  dmg: () => { const c=draft.item; c.hp=Math.max(0,c.hp-Math.abs(+$("#vnew").value||0)); },
  heal: () => { const c=draft.item; c.hp=Math.min(c.max,c.hp+Math.abs(+$("#vnew").value||0)); },
  del: (i,l) => { D[l].splice(i,1); if(l=="enc"){ if(i<D.turn) D.turn--; if(D.turn>=D.enc.length) D.turn=0; } }
};
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if(!b) return;
  if(b.dataset.t){ tab=b.dataset.t; draft=null; render(); return; }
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
  if(a=="openP"){ const l={Sessions:"sessions",Notes:"notes",Players:"pcs",NPCs:"npcs",Encounters:"enc"}[tab]; draft={l, idx:i, item:{...D[l][i]}}; render(); return; }
  if(a=="openFolder"){ const l=tab=="NPCs"?"npcFolders":"folders"; draft={l, idx:i, item:{...D[l][i]}}; render(); return; }
  if(a=="openM"){ draft={l:"monsters", idx:i, item:structuredClone(D.monsters[i])}; render(); return; }
  if(a=="addAtk"){ (draft.item.attacks ||= []).push({}); render(); $(`dialog [data-atk="${draft.item.attacks.length-1}"]`).focus(); return; }
  if(a=="delAtk"){ draft.item.attacks.splice(i,1); render(); return; }
  if(a=="saveNote" || a=="dropNote"){ const n=D[b.dataset.l][i]; if(a=="saveNote" && pend.has(n)){ n.notes=pend.get(n); save(); } pend.delete(n); render(); return; }
  if(a=="atkRoll"){ const r=rollDmg(draft.item.atk[i].dmg); const out=b.nextElementSibling; out.innerHTML="…"; throwDice(r.dice, ()=>{ out.innerHTML=`<b class="total">${r.total}</b> <small>${esc(r.parts)}</small>`; }); return; }
  if(a=="closeP"){ draft=null; render(); return; }
  if(a=="dmg" || a=="heal"){ acts[a](); render(); return; }
  if(a=="del") draft = null;
  if(a=="newS" || a=="newP" || a=="newN" || a=="newM" || a=="newNote" || a=="newF" || a=="newNF" || a=="newBoss" || a=="newMinion"){ acts[a](i); render(); return; }
  if(a=="addDraft"){ if(draft.l=="npcs" && draft.idx!==undefined){ const was=(D.npcs[draft.idx].name||"").trim(), now=(draft.item.name||"").trim(); if(was && now && was!==now) renameMentions(draft.idx, now); } if(draft.idx===undefined) D[draft.l][draft.l=="sessions"?"unshift":"push"](draft.item); else if(draft.l=="notes" || draft.l=="sessions"){ const {name,date}=draft.item; Object.assign(D[draft.l][draft.idx], draft.l=="notes"?{name}:{name,date}); }
    else D[draft.l][draft.idx]=draft.item;
    if(draft.l=="npcs") oneBoss(draft.item); if(draft.l=="monsters") openF.add(D.folders.some(f=>f.id===draft.item.folder) ? draft.item.folder : "unassigned"); if(draft.l=="npcs") openF.add(isBB(draft.item) ? "bigbad" : D.npcFolders.some(f=>f.id===draft.item.folder) ? draft.item.folder : "npc-unassigned"); draft=null; save(); render(); return; }
  acts[a](i,b.dataset.l); save(); render();
});
document.addEventListener("change", async e => {
  const i=e.target.dataset.img, f=e.target.files?.[0]; if(i===undefined || !f) return;
  const pc=get("pcs",i);
  try{
    const bmp=await createImageBitmap(f), c=document.createElement("canvas"); c.width=320; c.height=400;
    const k=Math.max(320/bmp.width,400/bmp.height), w=bmp.width*k, h=bmp.height*k;
    c.getContext("2d").drawImage(bmp,(320-w)/2,(400-h)/2,w,h);
    pc.img=c.toDataURL("image/jpeg",.8); if(i!=="new") save(); render();
  }catch{ $("#st").textContent="This image can't be loaded. Try a JPG or PNG."; }
});
document.addEventListener("cancel", e => { if(e.target.tagName=="DIALOG"){ e.preventDefault(); draft=null; render(); } }, true);
document.addEventListener("toggle", e => { if(draft && e.target.classList.contains("bs")) draft[e.target.classList.contains("nt")?"openN":"open"]=e.target.open; }, true);
document.addEventListener("toggle", e => { const n=D[e.target.dataset?.l]?.[e.target.dataset?.n]; if(n) e.target.open ? opened.add(n) : opened.delete(n); }, true);
// Enter = save, Shift+Enter = new line, Esc = discard
document.addEventListener("keydown", e => {
  const el=e.target, dlg=el.closest?.("dialog"), note=el.dataset?.note;
  if(e.isComposing || (!dlg && note===undefined)) return;
  if(e.key=="Escape"){
    e.preventDefault();
    if(dlg){ draft=null; render(); }
    else { pend.delete(D[el.dataset.l][note]); render(); $(`[data-note="${note}"]`).focus(); }
  } else if(e.key=="Enter" && !e.shiftKey && el.matches("textarea, input:not([type=file])") && el.id!="vnew"){
    e.preventDefault();
    if(dlg) dlg.querySelector('[data-a="addDraft"]').click();
    else { $(`[data-a="saveNote"][data-i="${note}"]`).click(); $(`[data-note="${note}"]`).focus(); }
  }
});
document.addEventListener("toggle", e => { const f=e.target.dataset?.f; if(f) e.target.open ? openF.add(f) : openF.delete(f); }, true);
