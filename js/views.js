const views = {
 Sessions: () => `<button class="p" data-a="newS">New session</button>` + (D.sessions.map((x,i)=>noteRow(x,i,"sessions")).join("") || `<p>No sessions yet.</p>`)
   + (draft?.l=="sessions" ? sView("new") : ""),
 Notes: () => { const rows = ok => D.notes.map((n,i)=>ok(n)?noteRow(n,i):"").join(""), known=new Set(D.noteFolders.map(f=>f.id));
   const box = (key,name,ok,btn="") => { const inside=rows(ok); return `<details class="folder" data-f="${esc(key)}" ${openF.has(key)?"open":""}><summary>${esc(name)} (${D.notes.filter(ok).length})${btn}</summary>${inside||"<p>This folder is empty.</p>"}</details>`; };
   return `<div class="box mbox"><div class="row duo"><button class="p" data-a="newNote">New note</button><button data-a="newNoteF">New folder</button></div>`
   + box("note-unassigned","Unassigned",n=>!known.has(n.folder)) + D.noteFolders.map((f,k)=>box(f.id,f.name||"Folder",n=>n.folder===f.id,`<button data-a="openFolder" data-i="${k}">Edit folder</button>`)).join("") + `</div>`
   + (draft?.l=="notes" ? noteView("new") : "") + (draft?.l=="noteFolders" ? fView("noteFolders") : ""); },
 Players: () => partyTab(),
 NPCs: () => `<div class="box mbox"><div class="row duo"><button class="p" data-a="newN">Add NPC</button><button data-a="newNF">New folder</button></div>${bigBad()}<hr>${unassigned("npcs",D.npcFolders,ncard)}${D.npcFolders.map((f,n)=>{
   const inside=D.npcs.map((x,i)=>x.folder===f.id?ncard(x,i):"").join("");
   return `<details class="folder" data-f="${esc(f.id)}" ${openF.has(f.id)?"open":""}><summary>${esc(f.name||"Folder")} (${D.npcs.filter(x=>x.folder===f.id).length})<button data-a="openFolder" data-i="${n}">Edit folder</button></summary>${inside?`<div class="cards mon">${inside}</div>`:"<p>This folder is empty.</p>"}</details>`; }).join("")}</div>`
   + (draft?.l=="npcs" ? nView("new") : "") + (draft?.l=="npcFolders" ? fView("npcFolders") : ""),
 Encounters: () => `<div class="box split"><div class="mbox"><h2>My monsters</h2><div class="row"><button class="p" data-a="newM">New monster</button><button data-a="findM">Monster list</button><button data-a="newF">New folder</button></div>${unassigned("monsters",D.folders,mcard)}${D.folders.map((f,n)=>{
   const inside=D.monsters.map((m,i)=>m.folder===f.id?mcard(m,i):"").join("");
   return `<details class="folder" data-f="${esc(f.id)}" ${openF.has(f.id)?"open":""}><summary>${esc(f.name||"Folder")} (${D.monsters.filter(m=>m.folder===f.id).length})<button data-a="openFolder" data-i="${n}">Edit folder</button></summary>${inside?`<div class="cards mon">${inside}</div>`:"<p>This folder is empty.</p>"}</details>`; }).join("")}</div>${draft?.l=="monsters" ? mView("new") : ""}${draft?.l=="folders" ? fView("folders") : ""}
   <hr><div class="battle">${battle()}</div></div>`
   + (draft?.l=="enc" ? cView("new") : ""),
 Users: () => usersView(),
 Dice: () => `<div class="row dc"><label>Count <input id="n" type="number" value="1" min="1" max="20"></label><label><input id="mod" type="number" value="0"> Modifier</label></div>
   <div class="row">${[4,6,8,10,12,20].map(x=>`<button class="die" data-a="roll" data-i="${x}">${die(x)}<b>d${x}</b></button>`).join("")}</div><div id="res" aria-live="polite">–</div><div id="log"></div>`
};
function steppers(){
  document.querySelectorAll("#view input[type=number]").forEach(el => {
    const w=document.createElement("span"); w.className="num"; el.before(w); w.append(el);
    w.insertAdjacentHTML("beforeend",`<span class="steps"><button type="button" data-step="1" aria-label="Increase"></button><button type="button" data-step="-1" aria-label="Decrease"></button></span>`);
  });
}
document.addEventListener("click", e => {
  const b=e.target.closest("[data-step]"); if(!b) return;
  const el=b.closest(".num").querySelector("input");
  b.dataset.step>0 ? el.stepUp() : el.stepDown();
  el.dispatchEvent(new Event("input",{bubbles:true}));
});
// kanta u gornjem desnom uglu svake kartice (dugme ne smije biti unutar dugmeta, pa ide pored)
const BIN = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 3h4M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>`;
function trashes(root="#view"){
  document.querySelectorAll(root+" .cards .card:not(.add)").forEach(card => {
    const l = card.matches(".cb") ? "enc" : card.matches(".npc") ? "npcs" : "monsters";
    const i = +card.dataset.i, name = card.querySelector("b")?.textContent || "this card";
    const wrap=document.createElement("div"), bin=document.createElement("button");
    wrap.className="cwrap"; bin.type="button"; bin.className="trash"; bin.innerHTML=BIN;
    bin.title="Delete"; bin.setAttribute("aria-label","Delete "+name); bin.onclick=()=>askDelete(l,i,name);
    card.replaceWith(wrap); wrap.append(card,bin);
  });
}
function askDelete(l,i,name){
  const item=D[l][i], box=document.createElement("dialog");
  box.className="ask"; box.setAttribute("aria-label","Confirm delete");
  box.innerHTML=`<p>Delete <b>${esc(name)}</b>?</p><div class="row end"><button type="button" class="p" value="yes">Delete</button><button type="button" autofocus>Cancel</button></div>`;
  const close=()=>{ box.close(); box.remove(); };
  box.addEventListener("click", e => { const b=e.target.closest("button"); if(!b) return; close();
    const at=D[l].indexOf(item); if(b.value=="yes" && at>-1){ acts.del(at,l); save(); render(); } });
  box.addEventListener("keydown", e => { e.stopPropagation(); if(e.key=="Escape"){ e.preventDefault(); close(); } });
  document.body.append(box); box.showModal();
}
const ICONS = {
  Sessions:"M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zm0 15a2 2 0 0 0 2 1h13v-3",
  Notes:"M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5",
  Players:"M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 10a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5m2 3.5a7 7 0 0 1 4 6.500",
  NPCs:"M12 12a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zm-8 9a8 8 0 0 1 16 0",
  Encounters:"M14.500 3H21v6.500L9 21.500 2.500 15zM6 12l6 6M3 21l3-3",
  Dice:"M12 2l9 5v10l-9 5-9-5V7zM12 7l5 9H7z",
  Options:"M4 7h8M18 7h2M4 17h2M12 17h8M15 4.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM9 14.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z",
  Users:"M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM9 12l2 2 4-4"};
let beforeRender = () => {}, tabList = () => [...Object.keys(views).filter(t=>t!="Users"), ...(isAdmin ? ["Users"] : [])], tabNote = () => "", tabName = t => t;
// na telefonu: glavni tabovi iz BAR i More za ostale; na računaru se vide svi u redu
let BAR = ["Sessions","Notes","Players","Encounters"];
const SHORT = {"Character sheet":"Sheet"}, GROUPS = new Set(["Character sheet","Sessions","Encounters","Users","Options"]);
const tabBtn = (t,cls="") => `<button data-t="${t}" class="${cls}" aria-selected="${t==tab}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[t]}"/></svg><span class="long">${esc(tabName(t))}</span><span class="short">${esc(SHORT[t]||tabName(t))}</span></button>`;
function navHtml(tabs){
  const grp=t=>tabs.length>2 && GROUPS.has(t) && !(t=="Options" && tabs.includes("Users")) ? "grp " : "";
  if(tabs.length<7) return tabs.map(t=>tabBtn(t,grp(t))).join("");
  const rest=tabs.filter(t=>!BAR.includes(t)), on=rest.includes(tab), news=rest.some(t=>tabName(t)!=t);
  return tabs.map(t=>tabBtn(t,grp(t)+(BAR.includes(t)?"":"xtra"))).join("")+`<button type="button" data-more aria-expanded="false" aria-selected="${on}" class="${news?"news":""}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${on ? ICONS[tab] : "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"}"/></svg><span class="short">${on ? esc(tab) : "More"}</span></button><div class="more">${rest.map(t=>tabBtn(t)).join("")}</div>`;
}
function render(){
  beforeRender(); const tabs=tabList(); $(".drop").style.display = tabs.length ? "" : "none";
  $("nav").innerHTML = navHtml(tabs);
  const html = views[tab]();
  $("#where").innerHTML = tabs.length>2 ? [tab,tabNote()].filter(Boolean).map((x,i)=>i ? esc(x) : `<b>${esc(x)}</b>`).join(" · ") : "";
  $("#app").dataset.tab = tab;
  $("#view").innerHTML = tab=="NPCs" || tab=="Notes" || tab=="Encounters" ? html : `<div class="box">${html}</div>`;
  steppers();
  trashes();
  mentions();
  const box=$("#view dialog"); box?.showModal();
  if(box?.matches(".sheet:not(.edit)")){ box.focus(); box.scrollTop=0; } // pregled počinje od vrha
}
const add = (name,ac,hp,bonus,pc) => D.enc.push({name,ac,hp,max:hp,ini:pc?"":d(20)+bonus,bonus,cond:"",pc:!!pc});
