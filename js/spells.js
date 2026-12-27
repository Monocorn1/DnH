// čarolije igrača u D.sheet.spells: lista po nivoima zajedno sa slotovima
const spells = () => sheet().spells ??= [];
const CASTERS = ["artificer","bard","cleric","druid","paladin","ranger","sorcerer","warlock","wizard"];
// ko priprema čarolije: [ability, dijeli level sa]; ostali znaju stalan broj iz tabele (pravila 2014)
const PREPARES = {cleric:["wis",1],druid:["wis",1],wizard:["int",1],paladin:["cha",2],artificer:["int",2]};
const KNOWS = {bard:[4,5,6,7,8,9,10,11,12,14,15,15,16,18,19,19,20,22,22,22], ranger:[0,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11],
  sorcerer:[2,3,4,5,6,7,8,9,10,11,12,12,13,13,14,14,15,15,15,15], warlock:[2,3,4,5,6,7,8,9,10,10,11,11,12,12,13,13,14,14,15,15]};
const CANTRIPS = {bard:2,cleric:3,druid:2,sorcerer:4,warlock:2,wizard:3};
// jedna klasa koja baca čarolije; za multiclass "" pa se brojevi upisuju ručno
function casterClass(){ const c=String(sheet().cls||"").toLowerCase(), hit=c.match(new RegExp(CASTERS.join("|"),"g"))||[]; return hit.length==1 && !/[\/,+&]/.test(c) ? hit[0] : ""; }
AUTO["sp-max"] = () => { const c=casterClass(), l=levelOf(), p=PREPARES[c]; if(KNOWS[c]) return [KNOWS[c][l-1],0]; if(!p) return null;
  return [c=="paladin" && l<2 ? 0 : Math.max(1, abiMod(p[0])+Math.floor(l/p[1])), 0]; };
AUTO["sp-cant"] = () => { const c=casterClass(), l=levelOf(); if(!c) return null; if(c=="artificer") return [2+(l>=10)+(l>=14),0]; return [CANTRIPS[c] ? CANTRIPS[c]+(l>=4)+(l>=10) : 0, 0]; };
const limit = k => numOf(sheet()[k]) ?? AUTO[k]()?.[0] ?? null;
const knowsAll = () => !!KNOWS[casterClass()];
const ready = x => !x.level || x.always || knowsAll() || !!x.prep;
const countsIn = x => x.level>0 && !x.always && ready(x);
function spellTotals(){
  const l=spells(), n=l.filter(countsIn).length, max=limit("sp-max"), c=l.filter(x=>!x.level).length, cm=limit("sp-cant"), al=l.filter(x=>x.always).length, book=casterClass()=="wizard" ? l.filter(x=>x.level).length : 0;
  const one=(name,a,b)=>`<span class="${b!==null && a>b?"warn":""}">${name} ${a}${b===null?"":" / "+b}</span>`;
  return `<p class="totals">${one(knowsAll()?"Known":"Prepared",n,max)}${c||cm?one("Cantrips",c,cm):""}${al?one("Always ready",al,null):""}${book?one("Spellbook",book,null):""}</p>`;
}
const spellMod = () => sheet().spellAbi ? abiMod(sheet().spellAbi) : 0;
const castAt = new WeakMap(), openSpells = new WeakSet();
const slotLevels = x => ORD.map((_,i)=>i+1).filter(n=>n>=x.level && slotMax(n)>0);
const chosen = x => { const l=slotLevels(x), c=castAt.get(x); return l.includes(c) ? c : l.find(slotLeft) ?? l[0] ?? x.level; };
// kocke za izabrani slot; cantrip raste s levelom lika
function diceFor(x){
  const at=x.level ? chosen(x) : levelOf(), k=Object.keys(x.dice||{}).map(Number).filter(n=>n<=at).sort((a,b)=>b-a)[0], m=spellMod();
  return String((k && x.dice[k]) || x.dmg || "").replace(/\s*\+\s*MOD/gi, m ? (m<0?" - ":" + ")+Math.abs(m) : "");
}
function spellRow(x){
  const i=spells().indexOf(x), name=esc(x.name), on=ready(x), at=chosen(x), lv=slotLevels(x), dice=diceFor(x), roll=rollDmg(dice)?.dice.length;
  const meta=[x.school,x.time,x.range,x.comp,x.dur].filter(Boolean).map(esc).join(" · "), dc=AUTO.dc() || sheet().dc ? " DC "+val("dc") : "";
  const cast=!x.level ? "" : !on ? `<small>Not prepared.</small>` : !lv.length ? `<small>No slots of this level or higher.</small>`
    : `<select data-sp="at" data-i="${i}" aria-label="Slot for ${name}">${lv.map(n=>`<option value="${n}" ${n==at?"selected":""}>${ORD[n-1]} level, ${slotLeft(n)} left</option>`).join("")}</select><button type="button" class="p" data-sp="cast" data-i="${i}" ${slotLeft(at)?"":"disabled"}>Cast</button>`;
  return `<div class="sp ${on?"":"off"}">${x.level && !knowsAll() ? `<button type="button" class="mark" data-sp="prep" data-i="${i}" data-v="${on?1:0}" ${x.always?"disabled":""} aria-pressed="${on}" aria-label="${name}: ${x.always?"always prepared":on?"prepared":"not prepared"}"></button>` : ""}
  <details data-spell="${i}" ${openSpells.has(x)?"open":""}><summary><b>${name}</b>${x.conc?`<small title="Concentration">Conc.</small>`:""}${x.ritual?`<small>Ritual</small>`:""}${x.always?`<small>Always</small>`:""}</summary>
   ${meta?`<p class="meta">${meta}</p>`:""}${x.save?`<p class="meta">${esc(x.save)} save${dc}</p>`:""}
   <div class="cast">${cast}${x.hit?`<button type="button" data-sp="hit" data-i="${i}">Spell attack ${sgn(val("spAtk"))}</button>`:""}${roll?`<button type="button" data-sp="dice" data-i="${i}">${esc(dice)}${x.dtype?" "+esc(x.dtype):""}</button>`:""}</div><output aria-live="polite"></output>
   ${x.desc?`<p class="sdesc">${esc(x.desc)}</p>`:""}${x.higher?`<p class="sdesc"><b>At higher levels.</b> ${esc(x.higher)}</p>`:""}<button type="button" class="link" data-sp="edit" data-i="${i}">Edit ${name}</button></details></div>`;
}
const slotLine = n => { const name=ORD[n-1], max=slotMax(n), left=slotLeft(n);
  return `<div class="slot"><b>${name}</b><div>${Array.from({length:max},(_,k)=>`<button type="button" class="mark" data-c="slot" data-n="${n}" data-at="${k}" data-v="${k<left?1:0}" aria-label="${name} level slot ${k+1}, ${k<left?"available, tap to use":"used, tap to get back"}"></button>`).join("")}</div><span aria-live="polite">${max?left+"/"+max:"no slots"}</span></div>`; };
// svaki nivo se može sklopiti, slotovi ostaju vidljivi; izbor se pamti
const level = (id,head,inside) => `<details class="lvl" data-part="${id}" ${isShut(id)?"":"open"}><summary>${head}</summary>${inside}</details>`;
function slotRows(){
  const l=[...spells()].sort((a,b)=>a.name.localeCompare(b.name)), at=n=>l.filter(x=>+x.level==n).map(spellRow).join(""), zero=at(0);
  const rest=ORD.map((_,i)=>{ const n=i+1, inside=at(n); return slotMax(n)||inside ? level("lv"+n,slotLine(n),inside||`<p class="hint">No spells of this level yet.</p>`) : ""; }).join("");
  return spellTotals()+(zero?level("lv0",`<div class="slot"><b class="cant">Cantrips</b></div>`,zero):"")+(rest || `<p class="hint">No slots. Choose a class and level on the Character sheet, or set the numbers below.</p>`);
}
const spellPart = () => part("slots","Spells and slots",`<div id="slots">${slotRows()}</div><div class="two"><button type="button" class="p" data-sp="find">Find spells</button><button type="button" data-sp="new">Custom spell</button></div>
  <div class="slotend"><button type="button" data-c="rest">Restore all slots</button></div>
  <details class="setslots"><summary>Set number of spells and slots</summary><p class="hint">Worked out from class, level and ability scores. You can type your own numbers.</p><div class="slotmax">${big(auto("sp-max","Spells prepared or known"),"Spells")}${big(auto("sp-cant","Cantrips known"),"Cantrips")}${ORD.map((o,i)=>big(auto("sl-"+(i+1),o+" level slots"),o)).join("")}</div></details>`);

// polja dijele igrač i DM-ova custom čarolija
const spellFields = (x,dm) => wf(x,"name","Spell")+`<label class="fl"><select name="level">${["Cantrip",...ORD].map((t,n)=>`<option value="${n}" ${n==(x.level??1)?"selected":""}>${t}</option>`).join("")}</select><span>Level</span></label>`+wf(x,"school","School")+wf(x,"time","Casting time",`placeholder="1 action"`)+wf(x,"range","Range",`placeholder="60 feet"`)+wf(x,"dur","Duration")+wf(x,"comp","Components",`placeholder="V, S, M"`)
    +wf(x,"dmg","Damage or healing",`placeholder="2d8 + MOD"`)+wf(x,"dtype","Damage type")+wf(x,"save","Saving throw",`placeholder="Dexterity"`)
    +`<label class="fl w-fx"><textarea name="desc">${esc(x.desc||"")}</textarea><span>Description</span></label><label class="fl w-fx"><textarea name="higher">${esc(x.higher||"")}</textarea><span>At higher levels</span></label>`
    +check(x,"hit","Needs a spell attack roll")+check(x,"conc","Concentration")+check(x,"ritual","Ritual")+(dm?"":check(x,"always","Always prepared, doesn't count toward the limit"));
const readSpell = (n,f,dm) => { for(const k of ["hit","conc","ritual",...(dm?[]:["always"])]) n[k]=f.elements[k].checked; n.level=+n.level; };
const spellBox = i => entryBox({list:spells(), i, what:"spell", after:recalc, body:x=>spellFields(x),
  read: (n,f) => { readSpell(n,f); const old=spells()[i];
    if(!old) n.prep=hasRoom(); else if(n.dmg!==(old.dmg||"") || n.level!=old.level) delete n.dice; // svoj broj umjesto tabele po slotu
    openSpells.add(n); }});
const ownSpell = ({id,kind,...x}) => ({...x, key:"hb-"+id, level:+x.level||0});
const hasRoom = () => { const m=limit("sp-max"); return m===null || spells().filter(countsIn).length<m; };
function findSpells(){
  const c=casterClass(), top=Math.max(0,...ORD.map((_,i)=>slotMax(i+1)?i+1:0)), T=x=>x[0].toUpperCase()+x.slice(1), list=CASTERS.filter(x=>x!="artificer");
  pickBox({title:"Find spells", what:"spells", site:"the D&D 5e API", value:list.includes(c)?c:"", after:()=>{ recalc(); save(); },
    credit:`Spells from the <a href="https://www.dnd5eapi.co" target="_blank" rel="noopener">D&D 5e API</a>. SRD 5.1 content © Wizards of the Coast, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.`,
    filters:[...(list.includes(c)&&top?[[c,`${T(c)}, up to ${ORD[top-1]} level`]]:[]), ...list.map(x=>[x+"*",`${T(x)}, all levels`]), ["","All spells"], ...customFilter("spells")], none:customNone("spells"),
    load: async v => { const lvl=n=>n?ORD[n-1]+" level":"Cantrips", limited=v && !v.endsWith("*") && v!="custom";
      const own=(await customList("spell")).map(ownSpell).filter(x=>!limited || x.level<=top).map(x=>({key:x.key, name:x.name, lv:x.level, group:"Custom spells", sub:x.level?ORD[x.level-1]:"Cantrip", own:x})).sort((a,b)=>a.lv-b.lv||a.name.localeCompare(b.name));
      if(v=="custom") return own;
      const k=v.replace("*",""), r=await getJson(SRD+(k?`classes/${k}/spells`:"spells"),true);
      return [...own, ...r.results.filter(x=>!v || v.endsWith("*") || x.level<=top).map(x=>({key:x.index, name:x.name, lv:x.level, group:lvl(x.level), sub:x.level?ORD[x.level-1]:"Cantrip"})).sort((a,b)=>a.lv-b.lv||a.name.localeCompare(b.name))]; },
    added: x => spells().some(s=>s.key==x.key), top: spellTotals,
    pick: async x => { const s=x.own ? structuredClone(x.own) : fromSrd(await getJson(SRD+"spells/"+encodeURIComponent(x.key))); if(spells().some(o=>o.key==s.key)) return "";
      const room=hasRoom(); s.prep=room; spells().push(s); save();
      return !s.level ? `${s.name} added.` : knowsAll() ? s.name+" added."+(room?"":" That's more than your class knows.") : room ? `${s.name} added and prepared.` : `${s.name} added, not prepared: you're at your limit.`; }});
}
document.addEventListener("toggle", e => { const x=spells_(e.target.dataset?.spell); if(x && e.target.isConnected) e.target.open ? openSpells.add(x) : openSpells.delete(x); }, true);
const spells_ = i => i===undefined ? null : spells()[i];
document.addEventListener("change", e => { if(e.target.dataset.sp!="at") return; const i=e.target.dataset.i; castAt.set(spells()[i], +e.target.value); recalc(); $(`[data-sp="at"][data-i="${i}"]`)?.focus({preventScroll:true}); });
document.addEventListener("click", e => {
  const b=e.target.closest("[data-sp]"); if(!b || b.matches("select")) return;
  const {sp,i}=b.dataset, x=spells()[i], out=()=>$(`[data-spell="${i}"] output`);
  if(sp=="find"){ findSpells(); return; }
  if(sp=="new" || sp=="edit"){ spellBox(sp=="edit" ? +i : -1); return; }
  if(sp=="prep"){ x.prep=!x.prep; recalc(); $(`[data-sp="prep"][data-i="${i}"]`)?.focus({preventScroll:true}); save(); return; }
  if(sp=="cast"){ const n=chosen(x); if(!slotLeft(n)) return; castAt.set(x,n); (sheet().used ??= {})[n]=slotMax(n)-slotLeft(n)+1; recalc(); out().textContent=`Cast with a ${ORD[n-1]} level slot.`; save(); return; }
  const o=out(); o.textContent="…";
  if(sp=="hit"){ const v=d(20), bonus=val("spAtk"); throwDice([{sides:20,value:v}], ()=>{ if(o.isConnected) o.innerHTML=`To hit: <b class="total">${v+bonus}</b> <small>[${v}] ${esc(flat(bonus))}${v==20?" · natural 20":v==1?" · natural 1":""}</small>`; }); return; }
  const r=rollDmg(diceFor(x)); throwDice(r.dice, ()=>{ if(o.isConnected) o.innerHTML=`${x.dtype=="healing"?"Healing":"Damage"}: <b class="total">${r.total}</b> <small>${esc(r.parts)}</small>`; });
});
