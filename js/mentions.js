// @ime NPC-a ili igračevog lika u sesijama, bilješkama i opisima NPC-eva: prijedlozi dok kucaš i link na karticu
let heroes = () => []; // likovi igrača: [{name, attr}], svaka stranica daje svoje (party.js, mates.js)
const LINKED = "#view textarea:is([data-note],[data-l=npcs],[data-l=notes])";
// NPC-evi su uvijek prvi, pa im indeks ostaje isti kao u D.npcs; u prozoru NPC-a nude se samo likovi igrača
const targets = area => [...(area.dataset.l=="npcs" ? [] : D.npcs.map((x,i)=>({name:x.name, attr:area.closest("dialog") ? "" : `href="#" data-npc="${i}"`}))), ...heroes()]; // iz otvorenog prozora se ne ide na NPC-a, da se upisano ne izgubi
const repaint = () => document.querySelectorAll(LINKED).forEach(a => a.parentNode.matches(".ta") && paintLinks(a));
const isWord = c => /[\p{L}\p{N}]/u.test(c||"");
function findMentions(text, npcs){
  const names=npcs.map((x,i)=>({i, name:(x.name||"").trim()})).filter(x=>x.name).sort((a,b)=>b.name.length-a.name.length), out=[];
  for(let at=text.indexOf("@"); at>-1; at=text.indexOf("@",at+1)){
    if(isWord(text[at-1])) continue; // npr. email adresa
    const hit=names.find(x=>text.slice(at+1, at+1+x.name.length).toLowerCase()==x.name.toLowerCase() && !isWord(text[at+1+x.name.length]));
    if(hit) out.push({start:at, end:at+1+hit.name.length, i:hit.i});
  }
  return out;
}
// kad se NPC preimenuje, linkovi u tekstu prate novo ime
function renameMentions(index, name){
  const swap = text => findMentions(text, D.npcs).filter(m=>m.i==index).reverse().reduce((t,m)=>t.slice(0,m.start+1)+name+t.slice(m.end), text);
  [...D.sessions, ...D.notes].forEach(n => { if(n.notes) n.notes=swap(n.notes); if(pend.has(n)) pend.set(n, swap(pend.get(n))); });
}
// prozirni sloj preko polja: isti font i prelom, vide se i klikaju samo linkovi
function paintLinks(area){
  const layer=area.parentNode.querySelector(".ta-links"), cs=getComputedStyle(area), text=area.value;
  if(!area.offsetWidth) return;
  for(const k of ["fontFamily","fontSize","fontWeight","fontStyle","letterSpacing","wordSpacing","lineHeight","textAlign","textIndent","textTransform","paddingTop","paddingRight","paddingBottom","paddingLeft","borderTopWidth","borderRightWidth","borderBottomWidth","borderLeftWidth"]) layer.style[k]=cs[k];
  const bx=parseFloat(cs.borderLeftWidth)+parseFloat(cs.borderRightWidth), by=parseFloat(cs.borderTopWidth)+parseFloat(cs.borderBottomWidth);
  Object.assign(layer.style, {left:area.offsetLeft+"px", top:area.offsetTop+"px", width:area.clientWidth+bx+"px", height:area.clientHeight+by+"px"});
  let pos=0, html="";
  const list=targets(area);
  for(const m of findMentions(text, list)){
    html+=esc(text.slice(pos,m.start))+`<a ${list[m.i].attr}>${esc(text.slice(m.start,m.end))}</a>`; pos=m.end;
  }
  layer.innerHTML=html+esc(text.slice(pos))+"\n";
  layer.scrollTop=area.scrollTop;
}
let pick=null; // otvorena lista prijedloga
function closePick(){ pick?.box.remove(); pick=null; }
function suggest(area){
  closePick();
  if(area.selectionStart!==area.selectionEnd) return;
  const before=area.value.slice(0,area.selectionStart), m=before.match(/(?:^|[^\p{L}\p{N}])@([^@\n]{0,30})$/u);
  if(!m || m[1].startsWith(" ")) return;
  const q=m[1].toLowerCase(), list=[...new Set(targets(area).map(x=>(x.name||"").trim()))].filter(n => n && (n.toLowerCase().startsWith(q) || n.toLowerCase().split(/\s+/).some(w=>w.startsWith(q)))).slice(0,6);
  if(!list.length) return;
  const box=document.createElement("div"); box.className="ta-pick"; box.setAttribute("role","listbox");
  list.forEach((name,k) => { const b=document.createElement("button"); b.type="button"; b.textContent=name; b.setAttribute("role","option"); b.setAttribute("aria-selected",k==0);
    for(const t of ["pointerdown","mousedown"]) b.addEventListener(t, e => e.preventDefault()); b.addEventListener("click", () => choose(k)); box.append(b); });
  area.parentNode.append(box);
  pick={area, box, list, sel:0, at:before.length-m[1].length-1};
  // mjesto kursora se mjeri na istom sloju
  const layer=area.parentNode.querySelector(".ta-links"); layer.innerHTML=esc(before)+"<span>\u200b</span>";
  const mark=layer.lastChild, x=mark.offsetLeft, high=mark.offsetHeight, y=mark.offsetTop+high;
  paintLinks(area);
  box.style.left=area.offsetLeft+Math.max(0,Math.min(x, area.offsetWidth-box.offsetWidth))+"px";
  // na telefonu iznad reda u kojem kucaš, da je tastatura ne prekrije
  const line=Math.max(0,Math.min(y-area.scrollTop, area.offsetHeight));
  box.style.top=area.offsetTop+(document.documentElement.classList.contains("mobile") ? line-high-box.offsetHeight-4 : line+4)+"px";
}
function choose(k){
  const {area,list,at}=pick; closePick();
  area.setRangeText("@"+list[k]+" ", at, area.selectionStart, "end");
  area.dispatchEvent(new Event("input",{bubbles:true})); closePick(); area.focus();
}
const watch = new ResizeObserver(entries => entries.forEach(e => e.target.isConnected && paintLinks(e.target)));
function mentions(){
  pick=null; watch.disconnect();
  document.querySelectorAll(LINKED).forEach(area => {
    const wrap=document.createElement("div"), layer=document.createElement("div");
    wrap.className="ta"; layer.className="ta-links";
    area.replaceWith(wrap); wrap.append(area,layer); watch.observe(area);
  });
}
document.addEventListener("input", e => { if(e.target.matches?.(LINKED)){ paintLinks(e.target); suggest(e.target); } });
document.addEventListener("scroll", e => { if(e.target.matches?.(LINKED)){ paintLinks(e.target); if(pick && pick.area===e.target) suggest(e.target); } }, true);
// dodir na prijedlog zna nakratko odnijeti fokus, zato se ne zatvara odmah
document.addEventListener("focusout", e => { const area=e.target; if(pick && area===pick.area) setTimeout(()=>{ if(pick && pick.area===area && document.activeElement!==area) closePick(); }, 400); });
document.addEventListener("keydown", e => {
  if(!pick || e.target!==pick.area || e.isComposing) return;
  const n=pick.list.length;
  if(e.key=="ArrowDown" || e.key=="ArrowUp"){
    pick.sel=(pick.sel+(e.key=="ArrowDown"?1:n-1))%n;
    [...pick.box.children].forEach((b,k)=>b.setAttribute("aria-selected",k==pick.sel));
  } else if((e.key=="Enter" && !e.shiftKey) || e.key=="Tab") choose(pick.sel);
  else if(e.key=="Escape") closePick();
  else { if(["ArrowLeft","ArrowRight","Home","End"].includes(e.key)) closePick(); return; }
  e.preventDefault(); e.stopPropagation();
}, true);
document.addEventListener("click", e => {
  if(pick && !e.target.closest(".ta-pick")) closePick();
  const a=e.target.closest(".ta-links a"); if(!a) return;
  e.preventDefault(); if(!a.dataset.npc) return; // likove igrača otvaraju party.js i mates.js
  const i=+a.dataset.npc, x=D.npcs[i]; if(!x) return;
  tab="NPCs"; openF.add(isBB(x) ? "bigbad" : D.npcFolders.some(f=>f.id===x.folder) ? x.folder : "npc-unassigned");
  draft={l:"npcs", idx:i, item:{...x}}; render();
});
