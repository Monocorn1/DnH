let draft = null;
const get = (l,i) => i==="new" ? draft.item : D[l][i];
const foot = l => draft.idx===undefined
  ? `<div class="row end"><button class="p" data-a="addDraft">Add</button><button data-a="closeP">Discard</button></div>`
  : `<div class="row end">${del(l,draft.idx)}<button class="p push" data-a="addDraft">Save</button><button data-a="closeP">Cancel</button></div>`;
const del = (list,i) => `<button data-a="del" data-l="${list}" data-i="${i}">Delete</button>`;
const field = (l,i,k,ph,type="text") => `<input type="${type}" placeholder="${ph}" aria-label="${ph}" data-l="${l}" data-i="${i}" data-k="${k}" value="${esc(get(l,i)[k]??"")}">`;
const area = (l,i,ph) => `<textarea placeholder="${ph}" data-l="${l}" data-i="${i}" data-k="notes">${esc(get(l,i).notes||"")}</textarea>`;
const pcView = (p,i) => `<dialog aria-label="Character details"><div class="pc"><div><label class="portrait" title="Click to change portrait">${p.img?`<img src="${esc(p.img)}" alt="Portrait">`:`<span class="noimg">Click to add portrait</span>`}<input type="file" accept="image/*" data-img="${i}" aria-label="Change portrait"></label></div>
   <div class="stats">${[["name","Character name","text"],["cls","Class and level","text"],["ac","AC","number"],["hp","Max HP","number"],["init","Init bonus","number"]].map(([k,t,y])=>`<label><b>${t}</b>${field("pcs",i,k,t,y)}</label>`).join("")}</div></div><details class="bs nt" ${draft.openN?"open":""}><summary>Character notes</summary>${area("pcs",i,"Write character notes…")}</details><details class="bs" ${draft.open?"open":""}><summary>Backstory</summary><textarea class="story" aria-label="Backstory" placeholder="Write the backstory…" data-l="pcs" data-i="${i}" data-k="story">${esc(p.story||"")}</textarea></details>${foot("pcs")}</dialog>`;
const sView = i => `<dialog aria-label="Session details"><div class="row">${field("sessions",i,"name","Title")}${field("sessions",i,"date","Date","date")}</div>${foot("sessions")}</dialog>`;
const DICE = {
 4:["50,6 95,86 5,86","M50 6V60L5 86M50 60l45 26"],
 6:["50,5 90,27 90,73 50,95 10,73 10,27","M10 27l40 22 40-22M50 49v46"],
 8:["50,4 93,50 50,96 7,50","M50 4L22 62h56zM7 50l15 12 28 34 28-34 15-12"],
 10:["50,4 94,42 94,58 50,96 6,58 6,42","M50 4L28 56l22 12 22-12zM6 58l22-2M94 58l-22-2M50 68v28"],
 12:["50,4 79,13 96,39 96,65 79,87 50,96 21,87 4,65 4,39 21,13","M50 27L74 45 65 73H35L26 45zM50 27V4M74 45l22-6M65 73l14 14M35 73L21 87M26 45L4 39"],
 20:["50,3 92,27 92,73 50,97 8,73 8,27","M50 22L77 67H23zM50 3v19M92 27L50 22 8 27l15 40L8 73M92 27L77 67l15 6M23 67l27 30 27-30"]
};
const die = x => `<svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="${DICE[x][0]}"/><path d="${DICE[x][1]}"/></svg>`;
const isPC = c => c.pc ?? D.pcs.some(p=>p.name===c.name);
const face = c => { const img=isPC(c) && D.pcs.find(p=>p.name===c.name)?.img; return img?`<img src="${esc(img)}" alt="">`:`<span class="noimg">${esc(c.name.slice(0,1))}</span>`; };
const encCard = (c,i) => `<button class="card cb ${D.fight&&i==D.turn?"turn":""} ${c.hp<=0?"dead":""}" data-a="openP" data-i="${i}">${face(c)}<b>${esc(c.name)}</b><span>AC ${c.ac} · HP ${c.hp}/${c.max}</span><progress max="${c.max}" value="${c.hp}" aria-label="HP"></progress><small>Init ${esc(c.ini===""?"–":c.ini)}</small>${c.cond?`<small>${esc(c.cond)}</small>`:""}</button>`;
const encGroup = (title,pc) => { const cards = D.enc.map((c,i)=>({c,i})).filter(x=>isPC(x.c)===pc).sort((a,b)=>byIni(a.c,b.c)).map(x=>encCard(x.c,x.i)).join("");
  return `<h2>${title}</h2>` + (cards ? `<div class="cards enc">${cards}</div>` : `<p>No one here yet.</p>`); };
const cView = i => { const c=draft.item, sb=c.sb || (c.atk?.length ? {name:c.name, attacks:c.atk} : null); return `<dialog aria-label="Combatant details" class="${sb?"fight":""}"><div class="cb">${face(c)}<h2>${esc(c.name)}</h2>
  <div>AC ${c.ac} · HP <strong>${c.hp}/${c.max}</strong></div><progress max="${c.max}" value="${c.hp}" aria-label="HP"></progress>
  <label>Initiative ${field("enc",i,"ini","Init","number")}</label>
  <input type="number" min="0" id="v${i}" placeholder="HP amount" aria-label="HP amount">
  <div class="pair"><button data-a="dmg" data-i="${i}">Damage</button><button data-a="heal" data-i="${i}">Heal</button></div>
  ${field("enc",i,"cond","Conditions (prone…)")}${foot("enc")}</div>${sb?`<div class="paper">${statblock(sb)}</div>`:""}</dialog>`; };
const noteView = i => `<dialog aria-label="Note"><div class="row">${field("notes",i,"name","Title")}</div><div class="row"><label>Folder <select data-l="notes" data-i="${i}" data-k="folder"><option value="">Unassigned</option>${D.noteFolders.map(f=>`<option value="${esc(f.id)}" ${draft.item.folder===f.id?"selected":""}>${esc(f.name||"Folder")}</option>`).join("")}</select></label></div>${i==="new" && draft.idx===undefined ? area("notes",i,"Write here…") : ""}${foot("notes")}</dialog>`;
const openF = new Set(["note-unassigned"]);
const mcard = (m,i) => `<div class="mcard" draggable="true" data-m="${i}"><button class="card" data-a="openM" data-i="${i}"><b>${esc(m.name||"Monster")}</b>${has(m.cr)?`<small>CR ${esc(m.cr)}</small>`:""}<span>AC ${esc(m.ac||"–")} · HP ${esc(m.hp||"–")}</span></button><button data-a="addM" data-i="${i}">To battle</button></div>`;
const ncard = (x,i) => `<div class="mcard" draggable="true" data-m="${i}"><button class="card ses npc" data-a="openP" data-i="${i}"><b>${esc(x.name||"New NPC")}</b><small>${esc(x.place||"")}</small><span>${esc((x.notes||"").slice(0,60))}</span></button></div>`;
const fView = l => `<dialog aria-label="Folder"><div class="row">${field(l,"new","name","Folder name")}</div>${draft.idx===undefined?"":"<p>Deleting the folder keeps its contents; they just move out of it.</p>"}${foot(l)}</dialog>`;
const nView = i => `<dialog aria-label="NPC details"><div class="row">${field("npcs",i,"name","Name")}${field("npcs",i,"place","Where the party met them")}</div>${area("npcs",i,"Description")}<div class="row"><label>Folder <select data-l="npcs" data-i="${i}" data-k="folder"><option value="">Unassigned</option><option value="bb-boss" ${draft.item.folder==="bb-boss"?"selected":""}>BigBad: The Big Bad</option><option value="bb-minion" ${draft.item.folder==="bb-minion"?"selected":""}>BigBad: Minion</option>${D.npcFolders.map(f=>`<option value="${esc(f.id)}" ${draft.item.folder===f.id?"selected":""}>${esc(f.name||"Folder")}</option>`).join("")}</select></label></div>${foot("npcs")}</dialog>`;
const pend = new WeakMap(), opened = new WeakSet(); // unsaved text and open notes
// trajni folder za sve što nema svoj folder (monsteri i NPC-evi)
const unassigned = (list,folders,card) => { const loose=D[list].map((x,i)=>isBB(x)||folders.some(f=>f.id===x.folder)?null:card(x,i)).filter(x=>x!==null);
  const key = list=="npcs" ? "npc-unassigned" : "unassigned";
  return `<details class="folder" data-f="${key}" ${openF.has(key)?"open":""}><summary>Unassigned (${loose.length})</summary>${loose.length?`<div class="cards mon">${loose.join("")}</div>`:"<p>This folder is empty.</p>"}</details>`; };
const noteRow = (n,i,l="notes") => `<details class="note" data-l="${l}" data-n="${i}" ${opened.has(n)?"open":""}><summary ${l=="notes"?'draggable="true"':""}><span>${esc(n.name||"Untitled")}${n.date?` <small>${esc(n.date.split("-").reverse().join("."))}</small>`:""}</span><button data-a="openP" data-i="${i}">Edit</button></summary><textarea data-l="${l}" data-note="${i}" aria-label="${esc(n.name||"Note")}" placeholder="${l=="notes"?"Write here… Type @ to link an NPC.":"What happened, plans… Type @ to link an NPC."}">${esc(pend.get(n) ?? n.notes ?? "")}</textarea><div class="row end">${del(l,i)}<button class="p push" data-a="saveNote" data-l="${l}" data-i="${i}">Save</button><button data-a="dropNote" data-l="${l}" data-i="${i}">Discard</button></div></details>`;
const isBB = x => x.folder==="bb-boss" || x.folder==="bb-minion";
// postoji samo jedan glavni zlikovac: prethodni postaje podanik
const oneBoss = keep => { if(keep.folder==="bb-boss") D.npcs.forEach(x => { if(x!==keep && x.folder==="bb-boss") x.folder="bb-minion"; }); };
const bigBad = () => { const zone = id => { const c=D.npcs.map((x,i)=>x.folder===id?ncard(x,i):"").join(""); return c?`<div class="cards mon">${c}</div>`:""; };
  return `<details class="folder bigbad" data-f="bigbad" ${openF.has("bigbad")?"open":""}><summary>BigBad (${D.npcs.filter(isBB).length})</summary>
  <div class="folder zone" data-f="bb-boss"><h2>The Big Bad</h2>${zone("bb-boss") || `<button data-a="newBoss">Add the Big Bad</button>`}</div>
  <div class="folder zone" data-f="bb-minion"><h2>Minions</h2>${zone("bb-minion") || "<p>No minions yet.</p>"}</div></details>`; };
// prije borbe se upisuje inicijativa igrača; Next turn se pojavi tek poslije Start battle
const iniForm = () => { const l=D.enc.map((c,i)=>isPC(c)?`<label>${esc(c.name)}<input type="number" class="ini" data-l="enc" data-i="${i}" data-k="ini" placeholder="–" value="${esc(c.ini)}"></label>`:"").join("");
  return l ? `<h2>Player initiative</h2><div class="inis">${l}</div>` : ""; };
const groupsView = () => encGroup("Players", true)+encGroup("Monsters", false);
const battle = () => D.fight
  ? `<div class="row"><button class="p" data-a="next">Next turn</button><b>Round ${D.round}</b><button data-a="addPCs">Add all players</button><button data-a="endB">End battle</button></div>
    ${D.enc[D.turn]?`<p>Current turn: <b>${esc(D.enc[D.turn].name)}</b>${D.enc.length>1?` · Next: ${esc(D.enc[(D.turn+1)%D.enc.length].name)}`:""}</p>`:""}${encGroup("Players", true)}${encGroup("Monsters", false)}`
  : `<div class="row"><button data-a="addPCs">Add all players</button>${D.enc.length?`<button class="p" data-a="startB">Start battle</button>`:""}<button data-a="clear">Clear</button></div><p id="need" role="status" hidden></p>
    ${iniForm()}<div id="groups">${groupsView()}</div>`;
