// stranica za igrače: ista jezgra kao kod DM-a, ali svoji tabovi i više likova
BAR = ["Character sheet","Combat","Items"];
const notesView = views.Notes;
for(const k in views) delete views[k];
Object.assign(views, {Characters:charsView, "Character sheet":sheetView, Combat:combatView, Items:itemsView, Notes:notesView, NPCs:peopleView});
Object.assign(ICONS, {
  Characters:ICONS.Players,
  "Character sheet":"M5 3h14v18H5zM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8.500 15a3.500 3.500 0 0 1 7 0M8.500 18h7",
  Combat:ICONS.Encounters,
  Items:"M8 8V6a4 4 0 0 1 8 0v2M6 8h12a2 2 0 0 1 2 2v11H4V10a2 2 0 0 1 2-2zM4 14h16M10 13v3h4v-3"
});
// otvoreni lik živi u D.sheet i u listama iz OWN, a čuva se u D.chars
let cur = null;
const OWN = ["notes","noteFolders","npcs","npcFolders"], ownOf = x => Object.fromEntries(OWN.map(k=>[k, x?.[k]||[]])); // privatno: DM ovo ne vidi
const keepCur = () => { if(cur) Object.assign(cur, {sheet:sheet(), ...ownOf(D)}); };
pack = () => { keepCur(); return {chars:D.chars}; };
const place = v => { try{ if(v===undefined) return JSON.parse(sessionStorage.getItem(STORE+"-open")); sessionStorage.setItem(STORE+"-open", JSON.stringify(v)); }catch{ return null; } };
function useChar(c){
  keepCur(); cur=c; D.sheet=c ? c.sheet : undefined; Object.assign(D, ownOf(c));
  openedParts.clear(); draft=null; mates=[]; loadMates();
}
function openChar(c){ useChar(c); tab="Character sheet"; render(); scrollTo(0,0); }
tabList = () => cur ? Object.keys(views) : ["Characters","Options"];
tabNote = () => cur ? sheet().name||"" : "";
beforeRender = () => { if(tab=="Characters") useChar(null); else if(!cur && tab!="Options") tab="Characters"; place(cur ? {id:cur.id, tab} : null); };

// kampanje u kojima igrač jeste ili čeka odobrenje; bez naloga ih nema
let mine=[];
const loadMine = async () => { const [m,c]=await Promise.all([sb.from("members").select("campaign_id,status").eq("user_id",user.id).order("created_at"), sb.from("campaigns").select("id,name")]);
  if(m.error||c.error) throw m.error||c.error; mine=m.data.map(x=>({id:x.campaign_id, status:x.status, name:c.data.find(o=>o.id==x.campaign_id)?.name||"Campaign"})); };
const playing = () => mine.filter(m=>m.status=="approved");
const only = () => playing().length==1 ? playing()[0].id : null;
const campChoices = now => `<option value="">No campaign</option>${mine.filter(m=>m.status!="denied" || m.id==now).map(m=>`<option value="${esc(m.id)}" ${m.id==now?"selected":""}>${esc(m.name)}${{waiting:" (waiting for approval)",denied:" (declined)"}[m.status]||""}</option>`).join("")}`;
const campPick = (c,i) => CLOUD ? `<label class="chcamp"><span>Campaign</span><select data-chcamp="${i}">${campChoices(c.camp)}</select></label>${c.camp ? "" : `<p class="chnone">Your DM can't see this character until you pick a campaign.</p>`}` : "";
const mineView = () => { if(!CLOUD) return ""; const l=mine.filter(m=>m.status!="approved");
  return `${l.map(m=>`<p class="hint">${m.status=="waiting" ? `Waiting for the DM to let you into <b>${esc(m.name)}</b>.` : `The DM declined your request to join <b>${esc(m.name)}</b>.`}</p>`).join("")}`; };
// DM-ovi custom predmeti i čarolije iz kampanje otvorenog lika; baza ih daje samo odobrenim igračima
customFilter = what => CLOUD ? [["custom","Custom "+what]] : [];
customList = async kind => CLOUD && cur?.camp ? okay(await sb.from("homebrew").select("id,data").eq("campaign_id",cur.camp).eq("kind",kind).order("created_at")).map(r=>({...r.data, id:r.id})) : [];
customNone = what => () => { const m=mine.find(x=>x.id==cur?.camp); return !m ? `Pick a campaign for this character on the Characters screen to see its custom ${what}.` : m.status!="approved" ? `You'll see custom ${what} once the DM lets you into ${m.name}.` : `Your DM hasn't added custom ${what} to ${m.name} yet.`; };
const newId = () => Date.now().toString(36)+d(1e6);
const charCard = (c,i) => peek(c, s => { const max=numOf(s.hpMax), hp=numOf(s.hp) ?? max, what=[s.race,s.cls].filter(Boolean).join(" ");
  return `<div class="ch ${CLOUD?"hascamp":""}"><button type="button" class="chopen" data-char="${i}" aria-label="Open ${esc(s.name||"character")}"><span class="chface" aria-hidden="true">${esc((s.name||"?").trim().slice(0,1).toUpperCase())}</span><span class="chtext"><b>${esc(s.name||"Unnamed character")}</b><span>Level ${levelOf()}${what?" "+esc(what):""}</span>
   <span class="chnum">AC ${val("ac")}${max===null ? "" : ` · HP ${hp}/${max}`}</span>${max ? `<progress max="${max}" value="${hp}" aria-label="HP"></progress>` : ""}</span></button>
   <button type="button" class="trash exp" data-chexp="${i}" title="Export to a file" aria-label="Export ${esc(s.name||"character")} to a file"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg></button><button type="button" class="trash" data-chdel="${i}" aria-label="Delete ${esc(s.name||"character")}">${BIN}</button>${campPick(c,i)}</div>`; });
function charsView(){
  const l=D.chars||[];
  return `<div class="chars"><h2>Your characters</h2>${l.length ? `<div class="chlist">${l.map(charCard).join("")}</div>` : `<p>You don't have a character yet. Create your first one to start.</p>`}<div class="two"><button type="button" class="p" data-chnew>New character</button><button type="button" data-chimp>Import from file</button></div>${mineView()}${CLOUD?`<button type="button" class="link" data-chjoin>Join another campaign with a link</button>`:""}<p id="chmsg" role="status"></p></div>`;
}
const newChar = () => entryBox({list:D.chars, i:-1, what:"character", go:"Create", after:()=>openChar(D.chars.at(-1)),
  body: () => wf({},"name","Character name")+`<label class="fl w-fx"><select name="cls">${choices(CLASSES,"")}</select><span>Class</span></label><label class="fl w-fx"><select name="race">${choices(SPECIES,"")}</select><span>Species</span></label>`+wf({level:"1"},"level","Level",`inputmode="numeric" maxlength="2" data-num="u" data-low="1" data-top="20"`)+(CLOUD && mine.length ? `<label class="fl w-fx"><select name="camp">${campChoices(only())}</select><span>Campaign</span></label>` : ""),
  read: n => { const {name,cls,race,level,camp}=n; for(const k in n) delete n[k]; Object.assign(n, {id:newId(), sheet:{name,cls,race,level:level||"1"}, ...ownOf(), camp:camp||null}); }});
document.addEventListener("change", e => { const s=e.target.closest("[data-chcamp]"); if(!s) return; const i=s.dataset.chcamp; D.chars[i].camp=s.value||null; save(); render(); $(`[data-chcamp="${i}"]`)?.focus({preventScroll:true}); });
// DM je možda odobrio zahtjev dok stranica nije bila otvorena
document.addEventListener("visibilitychange", async () => { if(document.hidden || !CLOUD || !user || tab!="Characters" || $("dialog[open]")) return; const was=JSON.stringify(mine); try{ await loadMine(); }catch{ return; } if(was!=JSON.stringify(mine) && tab=="Characters" && !$("dialog[open]")) render(); });
document.addEventListener("click", e => {
  const o=e.target.closest("[data-char]"), x=e.target.closest("[data-chdel]");
  if(o) openChar(D.chars[o.dataset.char]);
  else if(x) askDelete("chars", +x.dataset.chdel, D.chars[x.dataset.chdel].sheet.name||"this character");
  else if(e.target.closest("[data-chnew]")) newChar();
  else if(e.target.closest("[data-chjoin]")) askLink();
  else if(e.target.closest("[data-chexp]")) saveCharFile(D.chars[e.target.closest("[data-chexp]").dataset.chexp]);
  else if(e.target.closest("[data-chimp]")) pickCharFile((c,err) => { if(err){ $("#chmsg").textContent=err; return; }
    if(D.chars.some(x=>x.id==c.id)) c.id=newId(); const n={...c, ...ownOf(), camp:only()}; tidy(n); D.chars.push(n); save(); render(); $("#chmsg").textContent=`${c.sheet.name} imported.`; });
});

// podaci iz ranijih verzija: slobodan tekst postaje izbor ili broj, prazna oružja otpadaju
function tidy(c){
  const s=c.sheet ??= {}, same=(v,l)=>l.find(x=>x.toLowerCase()==String(v||"").trim().toLowerCase()) ?? v; c.id ??= newId(); Object.assign(c, ownOf(c)); if(CLOUD && c.camp===undefined) c.camp=only(); // likovi preneseni iz browsera
  if(s.weapons) s.weapons=s.weapons.filter(w=>Object.values(w).some(Boolean));
  if(s.treasure?.trim()) (s.items ??= []).push({name:"Treasure", qty:"1", lb:"", desc:s.treasure.trim(), eq:false, att:false, on:false});
  delete s.treasure; s.cls=same(s.cls,CLASSES[""]); s.race=same(s.race,Object.values(SPECIES).flat());
  for(const k of ["hd","hdMax","ac","init","level"]) if(s[k]){ const n=numOf(s[k]); s[k]=n===null ? "" : String(k=="level" ? Math.max(1,Math.min(20,n)) : n); }
}
onLoad = () => {
  if(!D.chars){ // do sada je postojao samo jedan lik
    const s=D.sheet||{}, used=["name","cls","level","race","hpMax","hp","feats","str","dex","con","int","wis","cha"].some(k=>s[k]) || ["weapons","items","spells","featList"].some(k=>s[k]?.some(x=>x.name)) || D.notes.length;
    D.chars=used ? [{sheet:s, notes:D.notes, noteFolders:D.noteFolders}] : [];
  }
  D.chars.forEach(tidy); cur=null; tab="Characters";
  const at=place(), c=at && D.chars.find(x=>x.id==at.id); // osvježena stranica ostaje na istom mjestu
  if(c){ useChar(c); tab=views[at.tab] ? at.tab : "Character sheet"; } else useChar(null);
};
// na nalogu: svaki lik je svoj red (DM ga može čitati), a bilješke su privatne
const sent = {sheets:new Map(), camps:new Map(), notes:""};
cloudRead = async () => {
  const [rows,own] = await Promise.all([sb.from("characters").select("id,sheet,campaign_id").eq("owner_id",user.id).order("created_at").order("id"), sb.from("user_data").select("data").eq("user_id",user.id).maybeSingle(), loadMine()]);
  const list=okay(rows), data=okay(own)?.data; if(!list.length && !data) return null;
  sent.sheets=new Map(list.map(r=>[r.id, JSON.stringify(r.sheet)])); sent.camps=new Map(list.map(r=>[r.id, r.campaign_id])); sent.notes=JSON.stringify(data?.notes);
  return {chars:list.map(r=>({id:r.id, sheet:r.sheet, camp:r.campaign_id, ...ownOf(data?.notes?.[r.id])}))};
};
// kampanja ide zasebno od sheeta: ako je u međuvremenu obrisana, lik ostaje bez nje umjesto da čuvanje stane
const setCamp = async c => { const put=to=>sb.from("characters").update({campaign_id:to}).eq("owner_id",user.id).eq("id",c.id);
  let {error}=await put(c.camp??null);
  if(error?.code=="23503"){ c.camp=null; ({error}=await put(null)); await loadMine(); say("That campaign isn't available anymore. Pick another one."); if(tab=="Characters") render(); }
  if(error) throw error; sent.camps.set(c.id, c.camp??null); };
cloudWrite = async () => {
  const {chars}=pack(), now=new Map(chars.map(c=>[c.id, JSON.stringify(c.sheet)])), changed=chars.filter(c=>sent.sheets.get(c.id)!==now.get(c.id)), gone=[...sent.sheets.keys()].filter(id=>!now.has(id));
  const notes=Object.fromEntries(chars.map(c=>[c.id, ownOf(c)])), text=JSON.stringify(notes);
  if(changed.length){ okay(await sb.from("characters").upsert(changed.map(c=>({owner_id:user.id, id:c.id, sheet:JSON.parse(now.get(c.id))})), {onConflict:"owner_id,id"})); changed.forEach(c=>{ sent.sheets.set(c.id, now.get(c.id)); if(!sent.camps.has(c.id)) sent.camps.set(c.id,null); }); }
  for(const c of chars) if((c.camp??null)!==sent.camps.get(c.id)) await setCamp(c);
  if(gone.length){ okay(await sb.from("characters").delete().eq("owner_id",user.id).in("id",gone)); gone.forEach(id=>{ sent.sheets.delete(id); sent.camps.delete(id); }); }
  if(text!==sent.notes){ okay(await sb.from("user_data").upsert({user_id:user.id, data:{notes:JSON.parse(text)}})); sent.notes=text; }
};
