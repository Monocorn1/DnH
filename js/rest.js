// short rest po pravilima 2024: najmanje 1 HP, hit dice jedan po jedan, i ono što klasa vraća
// Arcane Recovery i Natural Recovery: jednom do long resta, slotovi ukupno do pola levela, najviše 5. nivo
const slotRecovery = () => { const c=casterClass(), s=sheet(); return c=="wizard" ? "Arcane Recovery" : c=="druid" && /circle of the land/i.test(s.subcls||"") && levelOf()>=6 ? "Natural Recovery" : ""; };
// osobine i featovi čiji opis kaže da se vraćaju na short rest; aplikacija im ne broji upotrebe
const restFeatures = () => [...new Set([...listOf(sheet().classFeats),...listOf(sheet().featList)].filter(f=>/\bShort (?:Rest|or Long Rest)|\bShort or a Long Rest/i.test(f.desc||"")).map(f=>f.name))].filter(n=>!/^(Arcane|Natural) Recovery$/.test(n));
function shortRest(){
  const s=sheet(), die=HIT_DIE[s.cls], out=$(".rested"), pact=casterClass()=="warlock", way=slotRecovery();
  const max=numOf(s.hpMax), hpNow=()=>numOf(s.hp)??max;
  if(!die){ out.textContent="Choose a class first."; $('[data-s="cls"]').focus(); return; }
  if(hpNow()!==null && hpNow()<1){ out.textContent="You need at least 1 HP to start a short rest."; return; }
  const box=document.createElement("dialog"); box.className="wbox srest"; box.setAttribute("aria-label","Short rest");
  let log=[], healed=0, spent=0, busy=false; const pick={}, budget=Math.ceil(levelOf()/2), con=abiMod("con");
  const picked=()=>Object.entries(pick).reduce((n,[l,k])=>n+l*k,0), used=n=>Math.min(slotMax(n), sheet().used?.[n]||0);
  const full=()=>max!==null && hpNow()>=max;
  function draw(){
    const left=val("hd"), feats=restFeatures(), can=left>0 && !full() && !busy;
    box.innerHTML=`<h2>Short rest</h2><p class="hint">Takes 1 hour. Spend hit dice one at a time and stop whenever you like.</p>
     <p class="srhp">HP <b>${hpNow()??"–"} / ${max??"–"}</b><span>Hit dice <b>${left} / ${val("hdMax")}</b></span></p>
     <button type="button" class="p" data-sr="roll" ${can?"":"disabled"}>${left<1?"No hit dice left":full()?"HP is full":`Spend a hit die: d${die} ${con<0?"−":"+"} ${Math.abs(con)}`}</button>
     <div role="status">${log.map(x=>`<p>${x}</p>`).join("")}</div>
     ${pact && ORD.some((_,i)=>used(i+1)) ? `<p>Your Pact Magic slots come back when you finish.</p>` : ""}
     ${way ? s.recovered ? `<p class="hint">${way} is already used. It comes back after a long rest.</p>` : ORD.slice(0,5).some((_,i)=>used(i+1)) ? `<h3>${way}</h3><p>Get back spent slots, up to ${budget} level${budget>1?"s":""} in total. ${budget-picked()} left.</p><div class="srslots">${ORD.slice(0,5).map((o,i)=>{ const n=i+1; return used(n) ? `<button type="button" data-sr="slot" data-n="${n}" ${n>budget-picked() || (pick[n]||0)>=used(n)?"disabled":""}>${o}${pick[n]?` <b>+${pick[n]}</b>`:""}</button>` : ""; }).join("")}${picked()?`<button type="button" data-sr="clear">Clear</button>`:""}</div>` : "" : ""}
     ${feats.length?`<p class="hint">These mention a short rest, so check whether they come back: <b>${feats.map(esc).join(", ")}</b></p>`:""}
     <div class="wend">${spent?"":`<button type="button" data-sr="cancel">Cancel</button>`}<button type="button" class="p" data-sr="done" ${busy?"disabled":""}>Finish rest</button></div>`;
  }
  const close=()=>{ box.close(); box.remove(); const y=scrollY; render(); scrollTo(0,y); $('[data-c="short"]')?.focus({preventScroll:true}); };
  function finish(){
    const back=[]; if(pact && ORD.some((_,i)=>used(i+1))){ s.used={}; back.push("Pact Magic slots restored"); }
    if(picked()){ for(const n in pick) s.used[n]=Math.max(0,used(+n)-pick[n]); s.recovered=true; back.push(`${way}: ${Object.entries(pick).map(([n,k])=>`${k} × ${ORD[n-1]}`).join(", ")}`); }
    save(); close(); $(".rested").textContent=["Short rest done",spent?`${healed} HP back for ${spent} hit di${spent>1?"ce":"e"}`:"",...back].filter(Boolean).join(". ")+"."; }
  box.addEventListener("click", e => { const b=e.target.closest("[data-sr]"); if(!b || b.disabled) return; e.stopPropagation(); const k=b.dataset.sr;
    if(k=="cancel"){ close(); return; } if(k=="done"){ finish(); return; }
    if(k=="slot"){ pick[b.dataset.n]=(pick[b.dataset.n]||0)+1; draw(); return; } if(k=="clear"){ for(const n in pick) delete pick[n]; draw(); return; }
    // kocka je potrošena čim se baci, pa zatvaranje prozora ne vraća bacanje
    const v=d(die), gain=Math.max(1,v+con), before=hpNow()??0; s.hd=String(val("hd")-1); changeHp(gain); const got=(numOf(s.hp)??0)-before; healed+=got; spent++; busy=true; save(); b.disabled=true; box.querySelector('[data-sr="done"]').disabled=true;
    throwDice([{sides:die,value:v}],()=>{ busy=false; log.push(`Rolled ${v} ${con<0?"−":"+"} ${Math.abs(con)} Con: <b>+${gain} HP</b>${got<gain?` (${got} until full)`:""}`); if(box.isConnected) draw(); }); });
  const leave=()=>{ if(!busy) spent ? finish() : close(); };
  box.addEventListener("cancel", e => { e.preventDefault(); leave(); }); box.addEventListener("keydown", e => { e.stopPropagation(); if(e.key=="Escape"){ e.preventDefault(); leave(); } });
  document.body.append(box); draw(); box.showModal();
}
document.addEventListener("click", e => { if(e.target.closest('[data-c="short"]')) shortRest(); });
