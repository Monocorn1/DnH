// NPCs na stranici igrača: koga je lik sreo. Nema veze s DM-ovim NPC-evima; čuva se privatno uz bilješke lika.
// Lista je u D.npcs i D.npcFolders, pa folderi, prevlačenje i @ linkovi u bilješkama rade istim kodom kao kod DM-a.
const MOODS = ["Friendly","Neutral","Hostile"];
openF.add("npc-unassigned");
const metCard = (x,i) => { const mood=MOODS.includes(x.mood) ? x.mood : "";
  return `<div class="mcard" draggable="true" data-m="${i}"><button class="card npc met" data-a="openP" data-i="${i}"><b>${esc(x.name||"Unnamed NPC")}</b>${x.place||mood ? `<small>${mood?`<i class="mood ${mood.toLowerCase()}">${mood}</i>`:""}${esc(x.place||"")}</small>` : ""}${x.notes?`<span>${esc(x.notes)}</span>`:""}</button></div>`; };
const metList = l => `<div class="cards people">${l.join("")}</div>`;
const metFolder = (key,name,ok,btn="") => { const l=D.npcs.map((x,i)=>ok(x)?metCard(x,i):"").filter(Boolean);
  return `<details class="folder" data-f="${esc(key)}" ${openF.has(key)?"open":""}><summary>${esc(name)} (${l.length})${btn}</summary>${l.length ? metList(l) : "<p>This folder is empty.</p>"}</details>`; };
const metForm = i => { const x=draft.item, pick=(k,l,label)=>`<label class="fl"><select data-l="npcs" data-i="${i}" data-k="${k}">${l.map(([v,n])=>`<option value="${esc(v)}" ${(x[k]||"")===v?"selected":""}>${esc(n)}</option>`).join("")}</select><span>${label}</span></label>`;
  return `<dialog class="npcf" aria-label="NPC details"><h2>${draft.idx===undefined?"New NPC":"Edit NPC"}</h2><div class="wgrid"><label class="fl w-name">${field("npcs",i,"name","Name")}<span>Name</span></label><label class="fl w-fx">${field("npcs",i,"place","Tavern, city, road…")}<span>Where you met</span></label>
  ${pick("mood",[["","Not sure"],...MOODS.map(m=>[m,m])],"Attitude")}${pick("folder",[["","Unassigned"],...D.npcFolders.map(f=>[f.id,f.name||"Folder"])],"Folder")}
  <label class="fl w-fx">${area("npcs",i,"Who they are, what they want, what they promised…")}<span>Notes</span></label></div>${foot("npcs")}</dialog>`; };
function peopleView(){
  const known=new Set(D.npcFolders.map(f=>f.id)), all=metFolder("npc-unassigned","Unassigned",x=>!known.has(x.folder));
  return `<div class="box mbox"><div class="row duo"><button class="p" data-a="newN">New NPC</button><button data-a="newNF">New folder</button></div>${D.npcs.length||D.npcFolders.length ? all+D.npcFolders.map((f,k)=>metFolder(f.id,f.name||"Folder",x=>x.folder===f.id,`<button data-a="openFolder" data-i="${k}">Edit folder</button>`)).join("") : `<p>No NPCs yet. Add the people your character meets. Only you can see this list.</p>`}</div>`
    + (draft?.l=="npcs" ? metForm("new") : "") + (draft?.l=="npcFolders" ? fView("npcFolders") : "");
}
