// character sheet: polja se čuvaju u D.sheet čim se upišu.
// Prazno polje klase .auto pokazuje izračunatu vrijednost; upisan broj je zamijeni, brisanje je vrati.
const ABI = [["str","Strength"],["dex","Dexterity"],["con","Constitution"],["int","Intelligence"],["wis","Wisdom"],["cha","Charisma"]];
const SKILLS = [["Acrobatics","dex"],["Animal Handling","wis"],["Arcana","int"],["Athletics","str"],["Deception","cha"],["History","int"],["Insight","wis"],["Intimidation","cha"],["Investigation","int"],["Medicine","wis"],["Nature","int"],["Perception","wis"],["Performance","cha"],["Persuasion","cha"],["Religion","int"],["Sleight of Hand","dex"],["Stealth","dex"],["Survival","wis"]];
const HIT_DIE = {Artificer:8,Barbarian:12,Bard:8,Cleric:8,Druid:8,Fighter:10,Monk:8,Paladin:10,Ranger:10,Rogue:8,Sorcerer:6,Warlock:8,Wizard:6};
// ključ je ostao "race" zbog ranije sačuvanih likova; vrijednost koje nema u listi ostaje izabrana
const SPECIES = {"Player's Handbook":["Aasimar","Dragonborn","Dwarf","Drow","High Elf","Wood Elf","Forest Gnome","Rock Gnome","Goliath","Halfling","Human","Orc","Tiefling"],
  "Other books":["Aarakocra","Bugbear","Centaur","Changeling","Fairy","Firbolg","Genasi (Air)","Genasi (Earth)","Genasi (Fire)","Genasi (Water)","Gith (Githyanki)","Gith (Githzerai)","Goblin","Harengon","Hobgoblin","Kalashtar","Kenku","Kobold","Lizardfolk","Loxodon","Minotaur","Satyr","Shifter","Tabaxi","Tortle","Triton","Vedalken","Warforged","Yuan-ti"]};
// weapon mastery, ukratko
const MASTERY = {Cleave:"On a melee hit, once per turn you can attack a second creature within 5 ft of the first and within your reach. Its damage leaves out your ability modifier unless that is negative.",
  Graze:"On a miss, the target still takes damage equal to the ability modifier of the attack.",
  Nick:"The extra attack from Light can be part of your Attack action instead of a Bonus Action, once per turn.",
  Push:"On a hit, you can push a Large or smaller creature up to 10 ft straight away.",
  Sap:"On a hit, the target has Disadvantage on its next attack roll before your next turn starts.",
  Slow:"When you deal damage, you can lower the target's Speed by 10 ft until your next turn starts. It doesn't stack.",
  Topple:"On a hit, you can force a Constitution save (DC 8 + the attack's ability modifier + proficiency bonus) or the target falls Prone.",
  Vex:"When you deal damage, you have Advantage on your next attack against that creature before your next turn ends."};
const PROF = ["not proficient","proficient","expertise"];
const sheet = () => D.sheet ??= {};
const numOf = x => { const n=parseInt(String(x??"").replace(/[−–]/g,"-").replace(/\s/g,""),10); return isNaN(n) ? null : n; };
const sgn = n => (n<0 ? "−" : "+")+Math.abs(n);
const abiMod = a => Math.floor(((numOf(sheet()[a]) ?? 10)-10)/2);
const levelOf = () => Math.max(1, Math.min(20, numOf(sheet().level) ?? 1));
// jedna formula po izračunatom polju; [vrijednost, da li se piše s predznakom]
const AUTO = {
  prof: () => [2+Math.floor((levelOf()-1)/4), 1],
  acDex: () => [abiMod("dex"), 1],
  ac: () => [val("acDex")+val("armor")+val("shield")+(numOf(sheet().acMisc) ?? 0)+featAc(), 0],
  hdMax: () => [levelOf(), 0],
  hd: () => [val("hdMax"), 0],
  init: () => [abiMod("dex")+featInit(), 1],
  passive: () => [10+val("sk-Perception"), 0],
  dc: () => sheet().spellAbi ? [8+val("prof")+abiMod(sheet().spellAbi), 0] : null,
  spAtk: () => sheet().spellAbi ? [val("prof")+abiMod(sheet().spellAbi), 1] : null
};
ABI.forEach(([a]) => AUTO["sv-"+a] = () => [abiMod(a)+val("prof")*(sheet()["p-sv-"+a]||0), 1]);
SKILLS.forEach(([n,a]) => AUTO["sk-"+n] = () => [abiMod(a)+val("prof")*(sheet()["p-sk-"+n]||0), 1]);
function val(k){ return numOf(sheet()[k]) ?? AUTO[k]()?.[0] ?? 0; }
const autoText = k => { const r=AUTO[k](); return r ? (r[1] ? sgn(r[0]) : String(r[0])) : "–"; };

const inp = (k,label,more="") => `<input data-s="${esc(k)}" aria-label="${esc(label)}" value="${esc(sheet()[k]??"")}" autocomplete="off" ${more}>`;
const digits = `inputmode="numeric" maxlength="7" data-num="u"`; // samo cifre
const SIGNED = /^(sv-|sk-|(init|prof|spAtk|acDex|acMisc)$)/; // ovdje smije i + ili -
function onlyNumber(el){
  const sign=el.dataset.num=="s", m=el.value.replace(/[−–]/g,"-").match(sign ? /^\s*([+-]?)/ : /()/), n=el.value.replace(/\D/g,"");
  let v=m[1]+n; if(el.dataset.top && n && +n>+el.dataset.top) v=el.dataset.top; if(el.dataset.low && n && +n<+el.dataset.low) v=el.dataset.low;
  if(v!==el.value) el.value=v;
}
const choices = (groups,now) => { const all=Object.values(groups).flat(), opt=x=>`<option ${x===now?"selected":""}>${esc(x)}</option>`;
  return `<option value="">Choose…</option>${now && !all.includes(now) ? opt(now) : ""}${Object.entries(groups).map(([g,l])=>g ? `<optgroup label="${g}">${l.map(opt).join("")}</optgroup>` : l.map(opt).join("")).join("")}`; };
const CLASSES = {"":Object.keys(HIT_DIE)};
const pickField = (k,label,groups) => `<label class="fl"><select data-s="${k}" aria-label="${label}">${choices(groups,sheet()[k]||"")}</select><span>${label}</span></label>`;
const dieName = () => { const n=HIT_DIE[sheet().cls]; return n ? ` (d${n})` : ""; };
const auto = (k,label) => `<input class="auto" data-num="${SIGNED.test(k)?"s":"u"}" ${SIGNED.test(k)?"":`inputmode="numeric"`} data-s="${esc(k)}" aria-label="${esc(label)}" title="Calculated. Type a number to replace it, clear it to go back." value="${esc(sheet()[k]??"")}" placeholder="${autoText(k)}" maxlength="4" autocomplete="off">`;
const fld = (k,label,more="") => `<label class="fl">${inp(k,label,more)}<span>${label}</span></label>`;
const big = (inner,label,cls="") => `<label class="cell ${cls}">${inner}<span>${label}</span></label>`;
const long = (k,label,ph,cls="") => `<textarea class="${cls}" data-s="${k}" aria-label="${label}" placeholder="${ph}">${esc(sheet()[k]||"")}</textarea>`;
// dijelovi sheeta su pri svakom pokretanju zatvoreni; u Combatu i Items su otvoreni i pamte se
const CLOSED = new Set(["info","saves","skills","weapons","armor","prof","featlist","feats"]), openedParts = new Set();
const isShut = id => CLOSED.has(id) ? !openedParts.has(id) : !!sheet().shut?.[id];
const part = (id,title,inner) => `<details class="part p-${id}" data-part="${id}" ${isShut(id)?"":"open"}><summary>${title}</summary>${inner}</details>`;
const mark = (k,name,max) => { const v=sheet()[k]||0; return `<button type="button" class="mark" data-x="mark" data-k="${esc(k)}" data-max="${max}" data-v="${v}" data-name="${esc(name)}" aria-label="${esc(name)}: ${PROF[v]}"></button>`; };
const line = (k,name,a,max) => `<div class="ln">${mark("p-"+k,name,max)}<b>${name}${a?` <small>${a}</small>`:""}</b>${auto(k,name+" bonus")}</div>`;
const saves3 = (k,label) => `<div class="ds"><span>${label}</span>${[1,2,3].map(n=>`<button type="button" class="mark" data-x="death" data-k="${k}" data-n="${n}" data-v="${(sheet()[k]||0)>=n?1:0}" aria-pressed="${(sheet()[k]||0)>=n}" aria-label="${label} ${n}"></button>`).join("")}</div>`;
const WF = [["name","Weapon","Longsword"],["type","Type","Slashing"],["range","Range","5 ft"],["atk","Atk bonus","+5"],["dmg","Damage","1d8+3"]];
const wline = (w,i) => `<button type="button" class="witem" data-x="editW" data-i="${i}" aria-label="Edit ${esc(w.name||"weapon")}"><b>${esc(w.name||"Weapon")}</b><span class="wnum">${[w.atk && flat(w.atk), w.dmg].filter(Boolean).map(esc).join(" · ")}</span>${w.type||w.range||w.mastery?`<small>${[w.gear!==undefined && "Equipped",w.type,w.range,w.mastery].filter(Boolean).map(esc).join(" · ")}</small>`:""}${w.fx?`<small class="wfx">${esc(w.fx)}</small>`:""}</button>`;
const wlist = () => { sheet().weapons ??= []; return allWeapons().map(wline).join("") || `<p class="hint">No weapons yet. Equip one on the Items tab, or add it here by hand.</p>`; };
// prozor za novi ili postojeći unos u listi; ništa se ne mijenja dok se ne potvrdi
// store: čuvanje koje može i ne uspjeti (server); tada prozor ostaje otvoren s porukom
function entryBox({list,i,what,body,read,after,go,store,keepIt}){
  const old=list[i], w=old||{}, box=document.createElement("dialog"), title=(old?"Edit ":"New ")+what;
  box.className="wbox"; box.setAttribute("aria-label", title);
  box.innerHTML=`<form><h2>${title}</h2><div class="wgrid">${body(w)}</div><p class="werr" role="status"></p>
   <div class="wend">${old && !keepIt?`<button type="button" value="del">Delete</button>`:""}<button type="button" value="no">Cancel</button><button class="p">${old?"Save":go||"Add "+what}</button></div></form>`;
  const close=()=>{ box.close(); box.remove(); }, done=()=>{ close(); after(); save(); }, form=box.firstChild;
  const keep=async n=>{ const l=[...box.querySelectorAll(".wend button")], out=box.querySelector(".werr"); l.forEach(b=>b.disabled=true); out.textContent="Saving…";
    try{ await store(n,old); done(); }catch(e){ l.forEach(b=>b.disabled=false); out.textContent="Not saved: "+await netWords(e.message); } };
  form.addEventListener("submit", e => { e.preventDefault(); if(box.querySelector(".p").disabled) return;
    const n={...w, ...Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]))};
    if(!n.name){ form.elements.name.focus(); return; }
    read?.(n, form); if(store){ keep(n); return; } old ? list[i]=n : list.push(n); done(); });
  box.addEventListener("click", e => { const b=e.target.closest("button[value]"); if(!b) return;
    if(b.value=="no"){ close(); return; }
    if(b.value=="del"){ if(!b.dataset.ok){ b.dataset.ok=1; b.textContent="Sure?"; setTimeout(()=>{ delete b.dataset.ok; b.textContent="Delete"; },3000); return; } if(store){ keep(null); return; } list.splice(i,1); done(); } });
  box.addEventListener("keydown", e => { e.stopPropagation(); if(e.key=="Escape"){ e.preventDefault(); close(); } });
  box.addEventListener("cancel", e => { e.preventDefault(); close(); });
  document.body.append(box); box.showModal(); if(old) box.querySelector(".p").focus(); else form.elements.name.focus();
}
const wf = (w,k,l,more="") => `<label class="fl w-${k}"><input name="${k}" value="${esc(w[k]??"")}" autocomplete="off" ${more}><span>${l}</span></label>`;
const weaponBox = i => entryBox({list:sheet().weapons, i, what:"weapon", after:()=>{ $("#wlist").innerHTML=wlist(); },
  body: w => WF.map(([k,l,ph])=>wf(w,k,l,`placeholder="${ph}"`)).join("")+`<label class="fl w-fx"><select name="mastery"><option value="">None</option>${Object.keys(MASTERY).map(m=>`<option ${m==w.mastery?"selected":""}>${m}</option>`).join("")}</select><span>Mastery (if you have it for this weapon)</span></label>`+`<label class="fl w-fx"><textarea name="fx" placeholder="On a hit, the target…">${esc(w.fx||"")}</textarea><span>Special effect (optional)</span></label>`});
const dash = `placeholder="–"`;
const tmpHp = () => { const t=numOf(sheet().hpTemp); return t>0 ? ` +${t} temp` : ""; };
// u borbi se samo čita; mijenja se na sheetu
const fixed = (v,label,cls="") => `<div class="cell ${cls}"><output>${esc(v)}</output><span>${label}</span></div>`;
// isti blok stoji na sheetu i u borbi
const dying = () => numOf(sheet().hp)===0; // death saves se vide samo na 0 HP
const vitals = (more="", battle=false) => `<div class="vital">
   ${battle ? fixed(val("ac"),"Armor class","shield")+fixed(sgn(val("init")),"Initiative")+fixed(sheet().speed||"–","Speed") : `${big(auto("ac","Armor class"),"Armor class","shield")}${big(auto("init","Initiative"),"Initiative")}${big(inp("speed","Speed",dash),"Speed")}`}
   <div class="hp"><button type="button" data-x="hp" data-n="-1" aria-label="Lose 1 HP">−</button>
    <label class="cell">${inp("hp","Current HP",digits+dash)}<span>Current HP${battle ? `<em id="tmp">${tmpHp()}</em>` : ""}</span></label><i>/</i>${battle ? fixed(sheet().hpMax||"–","HP max") : `<label class="cell">${inp("hpMax","HP max",digits+dash)}<span>HP max</span></label>`}
    <button type="button" data-x="hp" data-n="1" aria-label="Gain 1 HP">+</button></div>
   ${more}
   ${battle ? "" : `${big(inp("hpTemp","Temporary HP",digits+dash),"Temporary HP")}${big(auto("hd","Hit dice left"),`Hit dice<em data-die>${dieName()}</em>`)}${big(auto("hdMax","Hit dice total"),"Total dice")}`}
   <div class="cell death" ${dying()?"":"hidden"}>${saves3("dOk","Successes")}${saves3("dBad","Failures")}<span>Death saves</span></div>
   ${battle ? "" : `<div class="rests"><button type="button" class="rest" data-c="short">Short rest</button><button type="button" class="rest" data-c="long">Long rest</button></div><p class="hint rested" role="status"></p>`}
  </div>`;
const JUMP = [["vital","HP"],["abis","Abilities"],["p-info","Details"],["p-saves","Saves"],["p-skills","Skills"],["p-weapons","Weapons"],["p-armor","AC"],["p-prof","Proficiencies"],["p-featlist","Feats"],["p-feats","Features"]];
function sheetView(){
  const s=sheet();
  return `<div class="sheet5">
  <div class="who">${fld("name","Character name")}${pickField("cls","Class",CLASSES)}${fld("level","Level",`inputmode="numeric" maxlength="2" data-num="u" data-low="1" data-top="20" placeholder="1"`)}</div>
  <div class="lvbar">${levelButton()}</div>
  <nav class="jump" aria-label="Sheet sections">${JUMP.map(([c,n])=>`<button type="button" data-x="jump" data-to="${c}">${n}</button>`).join("")}</nav>
  ${vitals()}
  <div class="abis">${ABI.map(([a,n])=>`<label class="abi"><span>${n}</span><output data-mod="${a}">${sgn(abiMod(a))}</output>${inp(a,n+" score",`inputmode="numeric" maxlength="2" data-num="u" data-top="30" placeholder="10"`)}</label>`).join("")}</div>
  <div class="colA">
   <div class="trio"><button type="button" class="cell insp" data-x="insp" aria-pressed="${!!s.insp}"><em></em><span>Heroic Inspiration</span></button>${big(auto("prof","Proficiency bonus"),"Proficiency bonus")}${big(auto("passive","Passive perception"),"Passive perception")}</div>
   ${part("info","Character details",`<div class="info">${pickField("race","Species",SPECIES)}${fld("subcls","Subclass")}${fld("background","Background")}${fld("player","Player name")}</div>`)}
   ${part("saves","Saving throws",ABI.map(([a,n])=>line("sv-"+a,n,"",1)).join(""))}
   ${part("skills","Skills",`<p class="hint">Tap the circle once for proficient, twice for expertise.</p>`+SKILLS.map(([n,a])=>line("sk-"+n,n,a[0].toUpperCase()+a.slice(1),2)).join(""))}
  </div>
  <div class="colBC"><div class="colB">
   ${part("weapons","Weapons",`<div id="wlist">${wlist()}</div><button type="button" class="wide" data-x="newW">New weapon</button>`)}
   ${part("armor","Armor class",`<div class="sum">${big(auto("acDex","Dexterity modifier"),"Dex mod")}<i>+</i>${big(auto("armor","Armor"),"Armor")}<i>+</i>${big(auto("shield","Shield"),"Shield")}<i>+</i>${big(inp("acMisc","Misc",`maxlength="4" data-num="s" placeholder="0"`),"Misc")}</div><p class="hint" id="acnote">${esc(acNote())}</p>`)}
   ${part("prof","Proficiencies and languages",long("profs","Proficiencies","Proficiencies: armor, weapons, tools…")+long("langs","Languages","Languages…"))}
  </div><div class="colC">
   ${featPart()}
   ${part("feats","Features, equipment and notes",`<div id="clist">${clsList()+planList()}</div>`+long("feats","Features, equipment and notes","Write here…","tall"))}
  </div></div>
  </div>`;
}
// dijelovi istog lika na drugim tabovima
// poslije svake izmjene osvježi samo izračunato, da tastatura i kursor ostanu na mjestu
// šteta prvo troši privremene HP; liječenje iz nule briše death saves
function changeHp(n){
  const s=sheet(), max=numOf(s.hpMax), now=numOf(s.hp) ?? max ?? 0;
  if(n<0){ const t=Math.max(0,numOf(s.hpTemp)??0), eat=Math.min(t,-n); if(eat) s.hpTemp=String(t-eat); n+=eat; }
  s.hp=String(Math.max(0, max===null || n<=0 ? now+n : Math.max(now, Math.min(max, now+n))));
  for(const k of ["hp","hpTemp"]){ const el=$(`[data-s="${k}"]`); if(el) el.value=s[k]??""; }
  if($("#tmp")) $("#tmp").textContent=tmpHp();
  showDeath();
}
// čim ima HP, death saves nestanu i počinju ispočetka
function showDeath(){
  const s=sheet(), box=$(".death"); if(numOf(s.hp)>0 && (s.dOk || s.dBad)) s.dOk=s.dBad=0;
  if(!box) return; box.hidden=!dying();
  box.querySelectorAll(".mark").forEach(m => { const on=+m.dataset.n<=(s[m.dataset.k]||0); m.dataset.v=+on; m.setAttribute("aria-pressed",on); });
}
function recalc(){
  showDeath();
  if($("#slots")) $("#slots").innerHTML=slotRows();
  const up=$(".lvup"); if(up){ up.textContent=levelText(); up.disabled=levelOf()>19; }
  if($("#wlist")) $("#wlist").innerHTML=wlist(); if($("#acnote")) $("#acnote").textContent=acNote();
  document.querySelectorAll(".sheet5 .auto").forEach(el => el.placeholder=autoText(el.dataset.s));
  document.querySelectorAll("[data-die]").forEach(el => el.textContent=dieName());
  document.querySelectorAll(".sheet5 [data-mod]").forEach(el => el.textContent=sgn(abiMod(el.dataset.mod)));
}
document.addEventListener("input", e => {
  if(e.target.dataset.num) onlyNumber(e.target);
  const {s}=e.target.dataset; if(!s) return;
  sheet()[s]=e.target.value;
  recalc(); save();
});
document.addEventListener("click", e => {
  const b=e.target.closest("[data-x]"); if(!b) return;
  const s=sheet(), {x,k}=b.dataset;
  if(x=="jump"){ const p=$(".sheet5 ."+b.dataset.to); if("open" in p) p.open=true; p.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"}); return; }
  if(x=="mark"){ const v=((s[k]||0)+1)%(+b.dataset.max+1); s[k]=v; b.dataset.v=v; b.setAttribute("aria-label", b.dataset.name+": "+PROF[v]); recalc(); }
  if(x=="insp"){ s.insp=!s.insp; b.setAttribute("aria-pressed", s.insp); }
  if(x=="death"){ const n=+b.dataset.n; s[k]=s[k]==n ? n-1 : n; b.parentNode.querySelectorAll(".mark").forEach(m => { const on=+m.dataset.n<=s[k]; m.dataset.v=+on; m.setAttribute("aria-pressed", on); }); }
  if(x=="hp") changeHp(+b.dataset.n);
  if(x=="newW" || x=="editW"){ const w=x=="editW" && allWeapons()[b.dataset.i]; w && w.gear!==undefined ? gearBox(w.gear) : weaponBox(w ? +b.dataset.i : -1); return; }
  save();
});
document.addEventListener("toggle", e => { const p=e.target.dataset?.part; if(!p || !e.target.isConnected) return; const open=e.target.open; if(isShut(p)==!open) return;
  if(CLOSED.has(p)) open ? openedParts.add(p) : openedParts.delete(p); else { (sheet().shut ??= {})[p]=!open; save(); } }, true);
// računanje za lika koji nije otvoren
const peek = (c,fn) => { const was=D.sheet; D.sheet=c.sheet; try{ return fn(c.sheet); } finally{ D.sheet=was; } };
// lik kao fajl: igrač ga pošalje DM-u ili prebaci na drugi uređaj; bilješke ne idu u njega
const listOf = x => Array.isArray(x) ? x.filter(o=>o && typeof o=="object") : [];
function saveFile(data,title,end=""){
  const a=document.createElement("a"), name=String(title).replace(/[^\p{L}\p{N} _-]/gu,"").trim();
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:"application/json"})); a.download=(name||"dnh")+end+".json";
  document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
const saveCharFile = c => saveFile({format:"dnh-character", v:1, id:c.id, sheet:c.sheet}, c.sheet.name||"character");
// iz fajla prolazi samo ono što sheet stvarno koristi
function readChar(text){
  let f; try{ f=JSON.parse(text); }catch{ f=null; } if(f?.format=="dnh-campaign") throw new Error("That's a campaign file. The DM imports it on the Campaigns page."); if(f?.format!="dnh-character" || !f.sheet || typeof f.sheet!="object") throw new Error("That isn't a character file from this app.");
  const s={}; for(const [k,v] of Object.entries(f.sheet)) if(["weapons","items","spells","featList","classFeats","subPlan"].includes(k)) s[k]=listOf(v).filter(x=>typeof x.name=="string"); else if(["used","shut"].includes(k)) s[k]=v && typeof v=="object" ? {...v} : {}; else if(v===null || typeof v!="object") s[k]=v;
  s.name=String(s.name||"Unnamed"); return {id:String(f.id||Date.now().toString(36)).slice(0,60), sheet:s};
}
const pickFile = (read,max,done) => { const i=document.createElement("input"); i.type="file"; i.accept=".json,application/json"; i.onchange=async()=>{ const f=i.files[0]; if(!f) return; try{ if(f.size>max) throw new Error("That file is too big."); done(read(await f.text())); }catch(e){ done(null, e.message); } }; i.click(); };
const pickCharFile = done => pickFile(readChar,2e6,done);
