// drag cards: onto a folder, onto another card (to go before it), or out of a folder
let dragM = null;
const dragList = () => D[{NPCs:"npcs",Notes:"notes"}[tab] || "monsters"];
const dragAt = el => el.dataset.m ?? (el.matches(".note") ? el.dataset.n : undefined);
const dropZone = e => dragM && e.target.closest?.(".mcard, .note, .folder, .mbox");
const unmark = () => document.querySelectorAll(".over").forEach(x => x.classList.remove("over"));
document.addEventListener("dragstart", e => { const c=e.target.closest?.(".mcard") || e.target.closest?.(".note>summary[draggable]")?.parentNode; if(!c) return; if(fd){ e.preventDefault(); return; } dragM=dragList()[dragAt(c)]; e.dataTransfer.setData("text/plain", dragM.name||""); e.dataTransfer.effectAllowed="move"; });
document.addEventListener("dragend", () => { dragM=null; unmark(); });
document.addEventListener("dragover", e => { const z=dropZone(e); unmark(); if(z){ e.preventDefault(); z.classList.add("over"); } });
document.addEventListener("drop", e => { const z=dropZone(e); if(!z) return; e.preventDefault(); dropOn(z); });
function dropOn(z){
  const m=dragM, at=dragAt(z), to=at!==undefined ? dragList()[at] : null; dragM=null;
  if(to!==m){
    const f = to ? to.folder||"" : z.dataset.f||"";
    m.folder = f==="bigbad" ? (isBB(m) ? m.folder : "bb-minion") : f.endsWith("unassigned") ? "" : f;
    oneBoss(m);
    dragList().splice(dragList().indexOf(m),1);
    dragList().splice(to ? dragList().indexOf(to) : dragList().length, 0, m);
    save();
  }
  render();
}

// isto to prstom: drži karticu ili naslov bilješke pa vuci; uz rub ekrana stranica se sama lista
let fd=null;
function startFd(){
  const r=fd.el.getBoundingClientRect(), g=fd.ghost=fd.el.cloneNode(true);
  g.removeAttribute("open"); g.classList.add("ghost"); g.style.width=r.width+"px"; g.style.left=r.left+"px"; g.style.top=r.top+"px";
  fd.el.parentNode.append(g); fd.el.classList.add("lifted"); fd.on=true; dragM=dragList()[dragAt(fd.el)];
  navigator.vibrate?.(20); fd.raf=requestAnimationFrame(edgeFd);
}
function overFd(){
  const z=document.elementFromPoint(fd.x,fd.y)?.closest(".mcard, .note, .folder, .mbox");
  if(z===fd.over) return; unmark(); fd.over=z; if(z!==fd.el) z?.classList.add("over");
}
function edgeFd(){
  const edge=80, up=edge-fd.y, down=fd.y-(innerHeight-edge), by=up>0 ? -up : down>0 ? down : 0;
  if(by){ scrollBy(0, Math.max(-14,Math.min(14,by/5))); overFd(); }
  fd.raf=requestAnimationFrame(edgeFd);
}
function endFd(){
  if(!fd) return; clearTimeout(fd.wait); cancelAnimationFrame(fd.raf);
  fd.grip.draggable=true; fd.ghost?.remove(); fd.el.classList.remove("lifted"); if(fd.on){ unmark(); dragM=null; } fd=null;
}
document.addEventListener("pointerdown", e => {
  if(e.pointerType=="mouse" || !e.isPrimary) return; endFd();
  const grip=e.target.closest(".mcard, .note>summary[draggable]"); if(!grip || e.target.closest(".trash, summary button")) return;
  grip.draggable=false; // inače telefon na dugi pritisak pokrene svoje prevlačenje
  fd={grip, el:grip.closest(".mcard, .note"), id:e.pointerId, x0:e.clientX, y0:e.clientY, x:e.clientX, y:e.clientY, wait:setTimeout(startFd, 350)};
});
document.addEventListener("pointermove", e => {
  if(!fd || e.pointerId!=fd.id) return;
  fd.x=e.clientX; fd.y=e.clientY; const dx=fd.x-fd.x0, dy=fd.y-fd.y0;
  if(!fd.on){ if(Math.hypot(dx,dy)>=8) endFd(); return; } // to je listanje, ne prevlačenje
  fd.ghost.style.transform=`translate(${dx}px,${dy}px)`; overFd();
});
document.addEventListener("pointerup", e => {
  if(!fd || e.pointerId!=fd.id) return;
  const {on,over}=fd, m=dragM; endFd(); if(!on) return;
  dragged=true; setTimeout(()=>dragged=false, 50);
  if(over){ dragM=m; dropOn(over); }
});
document.addEventListener("pointercancel", endFd);
document.addEventListener("contextmenu", e => { if(fd) e.preventDefault(); });
document.addEventListener("input", e => { if(e.target.dataset.note!==undefined){ pend.set(D[e.target.dataset.l][e.target.dataset.note], e.target.value); return; }
  const {l,i,k,atk,list}=e.target.dataset; if(atk!==undefined){ draft.item[list][atk][k]=e.target.value; return; } if(l){ get(l,i)[k]=e.target.value; if(i!=="new") save(); } });

let dragged=false; // puštanje kartice ne smije je otvoriti
document.addEventListener("touchmove", e => { if(fd?.on) e.preventDefault(); }, {passive:false});
addEventListener("click", e => { if(dragged){ dragged=false; e.stopPropagation(); e.preventDefault(); } }, true);

