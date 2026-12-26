// stranica za igrače: ista jezgra kao kod DM-a, ali svoji tabovi i više likova
const notesView = views.Notes;
for(const k in views) delete views[k];
Object.assign(views, {Characters:charsView, "Character sheet":sheetView, Combat:combatView, Items:itemsView, Notes:notesView});
Object.assign(ICONS, {
  Characters:ICONS.Players,
  "Character sheet":"M5 3h14v18H5zM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8.500 15a3.500 3.500 0 0 1 7 0M8.500 18h7",
  Combat:ICONS.Encounters,
  Items:"M8 8V6a4 4 0 0 1 8 0v2M6 8h12a2 2 0 0 1 2 2v11H4V10a2 2 0 0 1 2-2zM4 14h16M10 13v3h4v-3"
});
// otvoreni lik živi u D.sheet, D.notes i D.noteFolders, a čuva se u D.chars
let cur = null;
const keepCur = () => { if(cur) Object.assign(cur, {sheet:sheet(), notes:D.notes, noteFolders:D.noteFolders}); };
pack = () => { keepCur(); return {chars:D.chars}; };
const place = v => { try{ if(v===undefined) return JSON.parse(sessionStorage.getItem(STORE+"-open")); sessionStorage.setItem(STORE+"-open", JSON.stringify(v)); }catch{ return null; } };
function useChar(c){
  keepCur(); cur=c; D.sheet=c ? c.sheet : undefined; D.notes=c ? c.notes : []; D.noteFolders=c ? c.noteFolders : [];
  openedParts.clear(); draft=null;
}
function openChar(c){ useChar(c); tab="Character sheet"; render(); scrollTo(0,0); }
tabList = () => cur ? Object.keys(views) : [];
tabNote = () => cur ? sheet().name||"" : "";
beforeRender = () => { if(tab=="Characters") useChar(null); else if(!cur) tab="Characters"; place(cur ? {id:cur.id, tab} : null); };

const newId = () => Date.now().toString(36)+d(1e6);
const charCard = (c,i) => peek(c, s => { const max=numOf(s.hpMax), hp=numOf(s.hp) ?? max, what=[s.race,s.cls].filter(Boolean).join(" ");
  return `<div class="ch"><button type="button" class="chopen" data-char="${i}" aria-label="Open ${esc(s.name||"character")}"><span class="chface" aria-hidden="true">${esc((s.name||"?").trim().slice(0,1).toUpperCase())}</span><span class="chtext"><b>${esc(s.name||"Unnamed character")}</b><span>Level ${levelOf()}${what?" "+esc(what):""}</span>
   <span class="chnum">AC ${val("ac")}${max===null ? "" : ` · HP ${hp}/${max}`}</span>${max ? `<progress max="${max}" value="${hp}" aria-label="HP"></progress>` : ""}</span></button>
   <button type="button" class="trash exp" data-chexp="${i}" title="Export to a file" aria-label="Export ${esc(s.name||"character")} to a file"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg></button><button type="button" class="trash" data-chdel="${i}" aria-label="Delete ${esc(s.name||"character")}">${BIN}</button></div>`; });
function charsView(){
  const l=D.chars||[];
  return `<div class="chars"><h2>Your characters</h2>${l.length ? `<div class="chlist">${l.map(charCard).join("")}</div>` : `<p>You don't have a character yet. Create your first one to start.</p>`}<div class="two"><button type="button" class="p" data-chnew>New character</button><button type="button" data-chimp>Import from file</button></div><p id="chmsg" role="status"></p></div>`;
}
const newChar = () => entryBox({list:D.chars, i:-1, what:"character", go:"Create", after:()=>openChar(D.chars.at(-1)),
  body: () => wf({},"name","Character name")+`<label class="fl w-fx"><select name="cls">${choices(CLASSES,"")}</select><span>Class</span></label><label class="fl w-fx"><select name="race">${choices(RACES,"")}</select><span>Race</span></label>`+wf({level:"1"},"level","Level",`inputmode="numeric" maxlength="2" data-num="u" data-low="1" data-top="20"`),
  read: n => { const {name,cls,race,level}=n; for(const k in n) delete n[k]; Object.assign(n, {id:newId(), sheet:{name,cls,race,level:level||"1"}, notes:[], noteFolders:[]}); }});
document.addEventListener("click", e => {
  const o=e.target.closest("[data-char]"), x=e.target.closest("[data-chdel]");
  if(o) openChar(D.chars[o.dataset.char]);
  else if(x) askDelete("chars", +x.dataset.chdel, D.chars[x.dataset.chdel].sheet.name||"this character");
  else if(e.target.closest("[data-chnew]")) newChar();
  else if(e.target.closest("[data-chexp]")) saveCharFile(D.chars[e.target.closest("[data-chexp]").dataset.chexp]);
  else if(e.target.closest("[data-chimp]")) pickCharFile((c,err) => { if(err){ $("#chmsg").textContent=err; return; }
    if(D.chars.some(x=>x.id==c.id)) c.id=newId(); const n={...c, notes:[], noteFolders:[]}; tidy(n); D.chars.push(n); save(); render(); $("#chmsg").textContent=`${c.sheet.name} imported.`; });
});

// podaci iz ranijih verzija: slobodan tekst postaje izbor ili broj, prazna oružja otpadaju
function tidy(c){
  const s=c.sheet ??= {}, same=(v,l)=>l.find(x=>x.toLowerCase()==String(v||"").trim().toLowerCase()) ?? v; c.id ??= newId(); c.notes ??= []; c.noteFolders ??= [];
  if(s.weapons) s.weapons=s.weapons.filter(w=>Object.values(w).some(Boolean));
  if(s.treasure?.trim()) (s.items ??= []).push({name:"Treasure", qty:"1", lb:"", desc:s.treasure.trim(), eq:false, att:false, on:false});
  delete s.treasure; s.cls=same(s.cls,CLASSES[""]); s.race=same(s.race,Object.values(RACES).flat());
  for(const k of ["hd","hdMax","ac","init","level"]) if(s[k]){ const n=numOf(s[k]); s[k]=n===null ? "" : String(k=="level" ? Math.max(1,Math.min(20,n)) : n); }
}
onLoad = () => {
  if(!D.chars){ // do sada je postojao samo jedan lik
    const s=D.sheet||{}, used=["name","cls","level","race","hpMax","hp","feats","str","dex","con","int","wis","cha"].some(k=>s[k]) || ["weapons","items","spells"].some(k=>s[k]?.some(x=>x.name)) || D.notes.length;
    D.chars=used ? [{sheet:s, notes:D.notes, noteFolders:D.noteFolders}] : [];
  }
  D.chars.forEach(tidy); cur=null; tab="Characters";
  const at=place(), c=at && D.chars.find(x=>x.id==at.id); // osvježena stranica ostaje na istom mjestu
  if(c){ useChar(c); tab=views[at.tab] ? at.tab : "Character sheet"; } else useChar(null);
};
// na nalogu: svaki lik je svoj red (DM ga može čitati), a bilješke su privatne
const sent = {sheets:new Map(), notes:""};
cloudRead = async () => {
  const [rows,mine] = await Promise.all([sb.from("characters").select("id,sheet").eq("owner_id",user.id).order("created_at").order("id"), sb.from("user_data").select("data").eq("user_id",user.id).maybeSingle()]);
  const list=okay(rows), data=okay(mine)?.data; if(!list.length && !data) return null;
  sent.sheets=new Map(list.map(r=>[r.id, JSON.stringify(r.sheet)])); sent.notes=JSON.stringify(data?.notes);
  return {chars:list.map(r=>({id:r.id, sheet:r.sheet, notes:data?.notes?.[r.id]?.notes||[], noteFolders:data?.notes?.[r.id]?.noteFolders||[]}))};
};
cloudWrite = async () => {
  const {chars}=pack(), now=new Map(chars.map(c=>[c.id, JSON.stringify(c.sheet)])), changed=chars.filter(c=>sent.sheets.get(c.id)!==now.get(c.id)), gone=[...sent.sheets.keys()].filter(id=>!now.has(id));
  const notes=Object.fromEntries(chars.map(c=>[c.id, {notes:c.notes, noteFolders:c.noteFolders}])), text=JSON.stringify(notes);
  if(changed.length){ okay(await sb.from("characters").upsert(changed.map(c=>({owner_id:user.id, id:c.id, sheet:JSON.parse(now.get(c.id))})), {onConflict:"owner_id,id"})); changed.forEach(c=>sent.sheets.set(c.id, now.get(c.id))); }
  if(gone.length){ okay(await sb.from("characters").delete().eq("owner_id",user.id).in("id",gone)); gone.forEach(id=>sent.sheets.delete(id)); }
  if(text!==sent.notes){ okay(await sb.from("user_data").upsert({user_id:user.id, data:{notes:JSON.parse(text)}})); sent.notes=text; }
};
