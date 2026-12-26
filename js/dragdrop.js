// drag cards: onto a folder, onto another card (to go before it), or out of a folder
let dragM = null;
const dragList = () => D[{NPCs:"npcs",Notes:"notes"}[tab] || "monsters"];
const dragAt = el => el.dataset.m ?? (el.matches(".note") ? el.dataset.n : undefined);
const dropZone = e => dragM && e.target.closest?.(".mcard, .note, .folder, .mbox");
const unmark = () => document.querySelectorAll(".over").forEach(x => x.classList.remove("over"));
document.addEventListener("dragstart", e => { const c=e.target.closest?.(".mcard") || e.target.closest?.(".note>summary[draggable]")?.parentNode; if(!c) return; dragM=dragList()[dragAt(c)]; e.dataTransfer.setData("text/plain", dragM.name||""); e.dataTransfer.effectAllowed="move"; });
document.addEventListener("dragend", () => { dragM=null; unmark(); });
document.addEventListener("dragover", e => { const z=dropZone(e); unmark(); if(z){ e.preventDefault(); z.classList.add("over"); } });
document.addEventListener("drop", e => {
  const z=dropZone(e); if(!z) return; e.preventDefault();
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
});
document.addEventListener("input", e => { if(e.target.dataset.note!==undefined){ pend.set(D[e.target.dataset.l][e.target.dataset.note], e.target.value); return; }
  const {l,i,k,atk,list}=e.target.dataset; if(atk!==undefined){ draft.item[list][atk][k]=e.target.value; return; } if(l){ get(l,i)[k]=e.target.value; if(i!=="new") save(); } });

// prevlačenje igrača: mišem odmah, prstom nakon kratkog držanja (da listanje i dalje radi)
let pl=null, dragged=false;
function startPl(){ pl.on=true; pl.el.parentNode.classList.add("dragging"); navigator.vibrate?.(20); }
function endPl(){ if(!pl) return; clearTimeout(pl.wait); pl.el.parentNode.classList.remove("dragging"); pl.el.parentNode.style.transform=""; pl.over?.classList.remove("over"); pl=null; }
document.addEventListener("pointerdown", e => {
  const el=e.target.closest(".card.pl"); endPl(); if(!el || e.button) return;
  pl={el, x:e.clientX, y:e.clientY+scrollY, id:e.pointerId, touch:e.pointerType!="mouse"};
  if(pl.touch) pl.wait=setTimeout(startPl, 350);
});
document.addEventListener("pointermove", e => {
  if(!pl || e.pointerId!=pl.id) return;
  const dx=e.clientX-pl.x, dy=e.clientY+scrollY-pl.y;
  if(!pl.on){
    if(Math.hypot(dx,dy)<8) return;
    if(pl.touch){ endPl(); return; }
    startPl();
  }
  pl.el.parentNode.style.transform=`translate(${dx}px,${dy}px)`;
  const over=document.elementsFromPoint(e.clientX,e.clientY).map(x=>x.closest(".card.pl")).find(x=>x && x!==pl.el);
  if(over!==pl.over){ pl.over?.classList.remove("over"); over?.classList.add("over"); pl.over=over; }
});
document.addEventListener("pointerup", e => {
  if(!pl || e.pointerId!=pl.id) return;
  const {on, el, over}=pl; endPl(); if(!on) return;
  dragged=true; setTimeout(()=>dragged=false, 50); // puštanje ne smije otvoriti karticu
  if(!over) return;
  const [p]=D.pcs.splice(+el.dataset.i,1);
  D.pcs.splice(over.dataset.i===undefined ? D.pcs.length : +over.dataset.i, 0, p);
  save(); render();
});
document.addEventListener("pointercancel", endPl);
document.addEventListener("touchmove", e => { if(pl?.on) e.preventDefault(); }, {passive:false});
addEventListener("click", e => { if(dragged){ dragged=false; e.stopPropagation(); e.preventDefault(); } }, true);
for(const type of ["contextmenu","dragstart"]) document.addEventListener(type, e => { if(e.target.closest?.(".card.pl")) e.preventDefault(); });

