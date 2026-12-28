// čarolije igrača u D.sheet.spells: lista po nivoima zajedno sa slotovima
const spells = () => sheet().spells ??= [];
const CASTERS = ["artificer","bard","cleric","druid","paladin","ranger","sorcerer","warlock","wizard"];
// koliko čarolija klasa priprema po levelu (tabele klasa iz 2024; artificer iz Forge of the Artificer)
const FULL_PREP = [4,5,6,7,9,10,11,12,14,15,16,16,17,17,18,18,19,20,21,22], HALF_PREP = [2,3,4,5,6,6,7,7,9,9,10,10,11,11,12,12,14,14,15,15];
const PREPARED = {bard:FULL_PREP, cleric:FULL_PREP, druid:FULL_PREP, sorcerer:[2,4,6,...FULL_PREP.slice(3)], warlock:[2,3,4,5,6,7,8,9,10,10,11,11,12,12,13,13,14,14,15,15],
  wizard:[4,5,6,7,9,10,11,12,14,15,16,16,17,18,19,21,22,23,24,25], paladin:HALF_PREP, ranger:HALF_PREP, artificer:HALF_PREP};
// ove klase na sheetu drže samo pripremljene čarolije, pa nemaju kružić za pripremu
const FIXED = ["bard","ranger","sorcerer","warlock"];
const CANTRIPS = {bard:2,cleric:3,druid:2,sorcerer:4,warlock:2,wizard:3};
// jedna klasa koja baca čarolije; za multiclass "" pa se brojevi upisuju ručno
function casterClass(){ const c=String(sheet().cls||"").toLowerCase(), hit=c.match(new RegExp(CASTERS.join("|"),"g"))||[]; return hit.length==1 && !/[\/,+&]/.test(c) ? hit[0] : ""; }
AUTO["sp-max"] = () => { const l=PREPARED[casterClass()]; return l ? [l[levelOf()-1],0] : null; };
AUTO["sp-cant"] = () => { const c=casterClass(), l=levelOf(); if(!c) return null; if(c=="artificer") return [2+(l>=10)+(l>=14),0]; return [CANTRIPS[c] ? CANTRIPS[c]+(l>=4)+(l>=10) : 0, 0]; };
const limit = k => numOf(sheet()[k]) ?? AUTO[k]()?.[0] ?? null;
const knowsAll = () => FIXED.includes(casterClass());
const ready = x => !x.level || x.always || knowsAll() || !!x.prep;
const countsIn = x => x.level>0 && !x.always && ready(x);
function spellTotals(){
  const l=spells(), n=l.filter(countsIn).length, max=limit("sp-max"), c=l.filter(x=>!x.level).length, cm=limit("sp-cant"), al=l.filter(x=>x.always).length, book=casterClass()=="wizard" ? l.filter(x=>x.level).length : 0;
  const one=(name,a,b)=>`<span class="${b!==null && a>b?"warn":""}">${name} ${a}${b===null?"":" / "+b}</span>`;
  return `<p class="totals">${one("Prepared",n,max)}${c||cm?one("Cantrips",c,cm):""}${al?one("Always ready",al,null):""}${book?one("Spellbook",book,null):""}</p>`;
}
const spellMod = () => sheet().spellAbi ? abiMod(sheet().spellAbi) : 0;
const castAt = new WeakMap(), openSpells = new WeakSet();
const slotLevels = x => ORD.map((_,i)=>i+1).filter(n=>n>=x.level && slotMax(n)>0);
const chosen = x => { const l=slotLevels(x), c=castAt.get(x); return l.includes(c) ? c : l.find(slotLeft) ?? l[0] ?? x.level; };
// kocke za izabrani slot; cantrip raste s levelom lika
function diceFor(x,two){
  const from=(two ? x.dice2 : x.dice)||{}, at=x.level ? chosen(x) : levelOf(), k=Object.keys(from).map(Number).filter(n=>n<=at).sort((a,b)=>b-a)[0], m=spellMod();
  return String((k && from[k]) || (two ? "" : x.dmg) || "").replace(/\s*\+\s*MOD/gi, m ? (m<0?" - ":" + ")+Math.abs(m) : "");
}
function spellRow(x){
  const i=spells().indexOf(x), name=esc(x.name), on=ready(x), at=chosen(x), lv=slotLevels(x), dice=diceFor(x), roll=rollDmg(dice)?.dice.length;
  const meta=[x.school,x.time,x.range,x.comp,x.dur].filter(Boolean).map(esc).join(" · "), dc=AUTO.dc() || sheet().dc ? " DC "+val("dc") : "";
  const cast=!x.level ? "" : !on ? `<small>Not prepared.</small>` : !lv.length ? `<small>No slots of this level or higher.</small>`
    : `<select data-sp="at" data-i="${i}" aria-label="Slot for ${name}">${lv.map(n=>`<option value="${n}" ${n==at?"selected":""}>${ORD[n-1]} level, ${slotLeft(n)} left</option>`).join("")}</select><button type="button" class="p" data-sp="cast" data-i="${i}" ${slotLeft(at)?"":"disabled"}>Cast</button>`;
  return `<div class="sp ${on?"":"off"}">${x.level && !knowsAll() ? `<button type="button" class="mark" data-sp="prep" data-i="${i}" data-v="${on?1:0}" ${x.always?"disabled":""} aria-pressed="${on}" aria-label="${name}: ${x.always?"always prepared":on?"prepared":"not prepared"}"></button>` : ""}
  <details data-spell="${i}" ${openSpells.has(x)?"open":""}><summary><b>${name}</b>${x.conc?`<small title="Concentration">Conc.</small>`:""}${x.ritual?`<small>Ritual</small>`:""}${x.always?`<small>Always</small>`:""}</summary>
   ${meta?`<p class="meta">${meta}</p>`:""}${x.save?`<p class="meta">${esc(x.save)} save${dc}</p>`:""}
   <div class="cast">${cast}${x.hit?`<button type="button" data-sp="hit" data-i="${i}">Spell attack ${sgn(val("spAtk"))}</button>`:""}${roll?`<button type="button" data-sp="dice" data-i="${i}">${esc(dice)}${x.dtype?" "+esc(x.dtype):""}</button>`:""}${x.dice2?`<button type="button" data-sp="dice2" data-i="${i}">${esc(diceFor(x,true))} ${esc(x.dtype2)}</button>`:""}</div><output aria-live="polite"></output>
   ${x.desc?`<p class="sdesc">${esc(x.desc)}</p>`:""}${x.higher?`<p class="sdesc"><b>${higherName(x.level)}.</b> ${esc(x.higher)}</p>`:""}<button type="button" class="link" data-sp="edit" data-i="${i}">Edit ${name}</button></details></div>`;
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
  <details class="setslots"><summary>Set number of spells and slots</summary><p class="hint">Worked out from class and level, by the 2024 rules. You can type your own numbers.</p><div class="slotmax">${big(auto("sp-max","Spells prepared"),"Spells")}${big(auto("sp-cant","Cantrips known"),"Cantrips")}${ORD.map((o,i)=>big(auto("sl-"+(i+1),o+" level slots"),o)).join("")}</div></details>`);

// brzi unos: tekst čarolije iz knjige ili s D&D Beyonda razloži na polja forme
const SCHOOLS = "Abjuration|Conjuration|Divination|Enchantment|Evocation|Illusion|Necromancy|Transmutation";
const DTYPES = "acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder";
const UP_RE = /increases? by (\d+d\d+|\d+)\b/i;
function readSpellText(raw){
  let t=String(raw||"").replace(/\r/g,"").replace(/[\u00a0\t]/g," ").replace(/[’‘]/g,"'").replace(/[−–]/g,"-").replace(/\*\*|__/g,"").replace(/([a-z])-\n([a-z])/g,"$1$2").replace(/ +/g," ").trim();
  const out={name:"",level:null,school:"",time:"",range:"",comp:"",dur:"",desc:"",higher:"",cls:[]}, first=t.split("\n").map(x=>x.trim()).find(Boolean)||"";
  const classesIn=x=>CASTERS.filter(c=>new RegExp(`\\b${c}\\b`,"i").test(x));
  // popis klasa na kraju ("Spell Lists. Warlock", "Available For: Warlock")
  t=t.replace(/(?:^|\n)\s*(?:Spell Lists?|Available For|Classes)\s*[.:\n]\s*([^\n]+)/i,(_,x)=>{ out.cls=classesIn(x); return "\n"; });
  const lv=t.match(new RegExp(`(?:level (\\d)|(\\d)(?:st|nd|rd|th)[- ]level) (${SCHOOLS})|(${SCHOOLS}) cantrip`,"i"));
  if(lv){ out.level=+(lv[1]||lv[2]||0); out.school=capital((lv[3]||lv[4]).toLowerCase());
    const after=t.slice(lv.index+lv[0].length).match(/^[\s,]*\(([^)]*)\)/); if(after){ if(!out.cls.length) out.cls=classesIn(after[1]); if(/ritual/i.test(after[1])) out.ritual=true; } }
  else { const a=t.match(/(?:^|\n)\s*Level:?\s*(cantrip|\d)/i), b=t.match(new RegExp(`(?:^|\\n)\\s*School:?\\s*(${SCHOOLS})`,"i")); if(a) out.level=/c/i.test(a[1])?0:+a[1]; if(b) out.school=capital(b[1].toLowerCase()); }
  const before=lv ? t.slice(0,lv.index).split("\n").map(x=>x.trim()).filter(Boolean).at(-1) : first;
  out.name=/^(level|casting time|range)\b/i.test(before||"") ? "" : (before||"").slice(0,80); if(out.name && out.name==out.name.toUpperCase()) out.name=out.name.toLowerCase().replace(/(^|[\s-])\p{L}/gu,c=>c.toUpperCase()).replace(/\b(Of|The|And|To|From|In|With)\b/g,(w,_,i)=>i?w.toLowerCase():w);
  // oznake i vrijednosti; vrijednost ide do sljedeće oznake
  const marks=[...t.matchAll(/(Casting Time|Range\/Area|Range|Components?|Duration)(?::|(?<=(?:^|\n) *[a-z/ ]+)(?=[ ]*\n))\s*/gi)], seen=new Set(); let end=lv ? lv.index+lv[0].length : 0;
  marks.forEach((m,i)=>{ const k={c:/^cast/i.test(m[1])?"time":"comp",r:"range",d:"dur"}[m[1][0].toLowerCase()]; if(seen.has(k)) return; seen.add(k);
    const from=m.index+m[0].length; let v=t.slice(from, marks[i+1]?.index ?? t.length);
    if(k=="dur"){ const x=v.match(/^(?:Concentration,?\s*)?(?:up to\s*)?(?:Instantaneous|Until dispelled(?: or triggered)?|Special|\d+ (?:rounds?|minutes?|hours?|days?))/i); v=x ? x[0] : v.split("\n")[0]; end=Math.max(end,from+v.length); }
    out[k]=v.replace(/\s+/g," ").trim(); });
  if(/\britual\b/i.test(out.time)){ out.ritual=true; out.time=out.time.replace(/\s*(?:or|\(|,)?\s*ritual\)?/i,"").trim(); }
  out.conc=/concentration/i.test(out.dur); out.dur=capital(out.dur.replace(/^concentration,?\s*/i,""));
  // ostatak je opis; prelomi reda usred rečenice se spajaju
  let rest=t.slice(end).replace(/^[\s,]*\([^)]*\)/,x=>lv && end==lv.index+lv[0].length ? "" : x);
  if(!seen.size && !lv) rest=t.split("\n").slice(1).join("\n");
  rest=rest.replace(new RegExp(`(?:^|\\n)\\s*(?:School\\s*\\n\\s*(?:${SCHOOLS})|Attack\\/Save\\s*\\n[^\\n]*|Damage\\/Effect\\s*\\n[^\\n]*)`,"gi"),"\n").replace(/([^\n.!?:|])\n(?=[^\n•|*-])/g,"$1 ").replace(/ +/g," ").trim();
  const cut=rest.match(/(?:Using a Higher-Level Spell Slot|At Higher Levels|Cantrip Upgrade)\s*[.:]\s*/i);
  out.desc=(cut ? rest.slice(0,cut.index) : rest).trim(); out.higher=cut ? rest.slice(cut.index+cut[0].length).trim() : "";
  // šteta, save i napad iz opisa, istim pravilima kao za čarolije s interneta
  const types=[...new Set([...out.desc.matchAll(new RegExp(`\\b(${DTYPES})\\b(?=[^.]{0,20}damage)`,"gi"))].map(m=>m[1].toLowerCase()))];
  const D_=String.raw`(\d+d\d+(?: ?\+ ?\d+)?)`, find=x=>out.desc.match(new RegExp(x,"i"))?.[1];
  const harm=find(`${D_}(?: plus your spellcasting ability modifier)? (?:${DTYPES}) damage`) || find(`${D_} damage`) || find(`damage (?:is|equal to) ${D_}`) || find(`${D_}[^.|]{0,60}damage`);
  const roll=harm || find(`(?:regains?|restor\\w+)[^.]*?${D_}`) || find(`${D_} temporary hit points`) || "";
  const save=(out.desc.match(/\b(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) (?:saving throw|save)(?!s)/i)||[])[1]||"";
  const s=fromSpell({key:"x_x", name:out.name, level:out.level??1, desc:out.desc, higher_level:out.higher, damage_roll:roll, damage_types:types.length || !harm ? types : ["a","b","c"], attack_roll:false, saving_throw_ability:save});
  Object.assign(out,{dmg:s.dmg, dtype:s.dtype, save:capital(save.toLowerCase()), hit:s.hit, up:""});
  const src=out.level===0 ? out.higher||out.desc : out.higher, inc=src.match(UP_RE), named=(src.match(new RegExp(`\\b(${DTYPES}) damage`,"i"))||[])[1]?.toLowerCase();
  if(s.dmg && inc && (out.level===0 || /for (?:each|every) (?:spell )?slot level above/i.test(src)) && (!named || s.dtype.includes(named)))
    out.up=s.dtype.split(", ").length==2 && s.dtype.split(", ").every(x=>new RegExp(`\\b${x} damage`,"i").test(src)) ? inc[1]+" + "+inc[1] : inc[1];
  return out;
}
// šteta po slotu iz osnovne štete i dodatka po nivou; cantrip raste na levelima 5, 11 i 17
function growDice(dmg,up,level){
  const base=String(dmg||"").trim(), add=String(up||"").trim(); if(!base || !add) return null;
  const at=n=>{ const parts=base.split(/\s*\+\s*/), used=new Set();
    for(const u of add.split(/\s*\+\s*/)){ const m=u.match(/^(\d*)d(\d+)$/i), flatUp=/^\d+$/.test(u); if(!m && !flatUp) return null;
      const i=parts.findIndex((p,j)=>!used.has(j) && (m ? new RegExp(`^\\d*d${m[2]}\\b`,"i").test(p) : /^\d+$/.test(p)));
      if(i<0){ used.add(parts.length); parts.push(m ? (+m[1]||1)*n+"d"+m[2] : String(u*n)); }
      else { used.add(i); parts[i]=m ? parts[i].replace(/^\d*/,x=>(+x||1)+(+m[1]||1)*n) : String(+parts[i]+u*n); } }
    return parts.join(" + "); };
  if(!at(1)) return null; const dice={[level||1]:base};
  if(level) for(let l=level+1;l<10;l++) dice[l]=at(l-level); else [5,11,17].forEach((l,i)=>dice[l]=at(i+1));
  return dice;
}
const pastePart = x => `<details class="paste w-fx" ${x.name?"":"open"}><summary>Fill in from text</summary><textarea aria-label="Spell text" placeholder="Paste the whole spell from your book: name, level, casting time, description…"></textarea><button type="button" data-paste>Fill in the fields</button><p role="status"></p></details>`;
const classPart = x => `<fieldset class="scls w-fx"><legend>Classes (none ticked: every class)</legend>${CASTERS.map(c=>`<label class="chk"><input type="checkbox" data-scls="${c}" ${(x.cls||[]).includes(c)?"checked":""}> ${capital(c)}</label>`).join("")}</fieldset>`;
document.addEventListener("click", e => { const b=e.target.closest("[data-paste]"); if(!b) return;
  const f=b.form, box=b.parentNode, text=box.querySelector("textarea").value, msg=box.querySelector("p"); if(!text.trim()){ box.querySelector("textarea").focus(); return; }
  const s=readSpellText(text), miss=[["name","name"],["school","school"],["time","casting time"],["range","range"],["comp","components"],["dur","duration"],["desc","description"]].filter(([k])=>!s[k]).map(x=>x[1]); if(s.level===null) miss.unshift("level");
  for(const k of ["name","school","time","range","dur","comp","dmg","up","dtype","save","desc","higher"]) f.elements[k].value=s[k]||""; f.elements.level.value=s.level??1;
  for(const k of ["hit","conc","ritual"]) f.elements[k].checked=!!s[k]; f.querySelectorAll("[data-scls]").forEach(c=>c.checked=s.cls.includes(c.dataset.scls));
  msg.textContent=(miss.length ? "Filled in, but not found: "+miss.join(", ")+"." : "Filled in.")+" Check the fields before you save."; });
// polja dijele igrač i DM-ova custom čarolija
const spellFields = (x,dm) => pastePart(x)+wf(x,"name","Spell")+`<label class="fl"><select name="level">${["Cantrip",...ORD].map((t,n)=>`<option value="${n}" ${n==(x.level??1)?"selected":""}>${t}</option>`).join("")}</select><span>Level</span></label>`+wf(x,"school","School")+wf(x,"time","Casting time",`placeholder="1 action"`)+wf(x,"range","Range",`placeholder="60 feet"`)+wf(x,"dur","Duration")+wf(x,"comp","Components",`placeholder="V, S, M"`)
    +wf(x,"dmg","Damage or healing",`placeholder="2d8 + MOD"`)+wf(x,"up","Extra per higher slot",`placeholder="1d8"`)+wf(x,"dtype","Damage type")+wf(x,"save","Saving throw",`placeholder="Dexterity"`)
    +`<label class="fl w-fx"><textarea name="desc">${esc(x.desc||"")}</textarea><span>Description</span></label><label class="fl w-fx"><textarea name="higher">${esc(x.higher||"")}</textarea><span>With a higher-level slot</span></label>`+(dm?classPart(x):"")
    +check(x,"hit","Needs a spell attack roll")+check(x,"conc","Concentration")+check(x,"ritual","Ritual")+(dm?"":check(x,"always","Always prepared, doesn't count toward the limit"));
const readSpell = (n,f,dm) => { for(const k of ["hit","conc","ritual",...(dm?[]:["always"])]) n[k]=f.elements[k].checked; n.level=+n.level;
  if(dm) n.cls=[...f.querySelectorAll("[data-scls]:checked")].map(c=>c.dataset.scls);
  const dice=growDice(n.dmg,n.up,n.level); if(dice) n.dice=dice; };
const spellBox = i => entryBox({list:spells(), i, what:"spell", after:recalc, body:x=>spellFields(x),
  read: (n,f) => { readSpell(n,f); const old=spells()[i];
    if(!old) n.prep=hasRoom(); else if(!growDice(n.dmg,n.up,n.level) && (n.dmg!==(old.dmg||"") || n.level!=old.level || old.up)) delete n.dice; // svoj broj umjesto tabele po slotu
    openSpells.add(n); }});
const ownSpell = ({id,kind,...x}) => ({...x, key:"hb-"+id, level:+x.level||0});
const hasRoom = () => { const m=limit("sp-max"); return m===null || spells().filter(countsIn).length<m; };
// opis čarolije u prozoru za pretragu; isti zapis se poslije i dodaje, pa se ne preuzima dvaput
const spellFull = async x => x.own ? structuredClone(x.own) : fromSpell(await getJson(OPEN5E+"spells/"+encodeURIComponent(x.key)+"/",true));
function spellCard(s,cls){
  const facts=[[s.level?ORD[s.level-1]+" level "+(s.school||"").toLowerCase():(s.school||"")+" cantrip"],["Classes",(cls||[]).map(capital).join(", ")],["Casting time",s.time+(s.ritual?" (ritual)":"")],["Range",s.range],["Components",s.comp],["Duration",(s.conc?"Concentration, ":"")+(s.conc?(s.dur||"").replace(/^U/,"u"):s.dur||"")],["Saving throw",s.save],["Attack roll",s.hit?"Spell attack":""],[s.dtype=="healing"?"Healing":"Damage",s.dmg?[s.dmg.replace(/MOD/g,"spell modifier"),s.dtype=="healing"?"":s.dtype].filter(Boolean).join(" ")+(s.dice2?`, then ${Object.values(s.dice2)[0]} ${s.dtype2}`:""):""]];
  return `<p class="meta">${esc(facts[0][0].trim())}</p>${cardFacts(facts.slice(1))}${s.desc?`<p class="pre">${esc(s.desc)}</p>`:""}${s.higher?`<p class="pre"><b>${higherName(s.level)}.</b> ${esc(s.higher)}</p>`:""}`;
}
const mySpell = x => spells().find(s=>s.key==x.key) || oldCopy(spells(),x.key);
function findSpells(then){
  const c=casterClass(), top=Math.max(0,...ORD.map((_,i)=>slotMax(i+1)?i+1:0)), T=x=>x[0].toUpperCase()+x.slice(1), list=CASTERS.filter(x=>x!="artificer");
  const filters=[...(list.includes(c)&&top?[[c,`${T(c)}, up to ${ORD[top-1]} level`]]:[]), ...list.map(x=>[x+"*",`${T(x)}, all levels`]), ["","All spells"], ...customFilter("spells")];
  const last=sheet().spellPick, value=filters.some(f=>f[0]===last) ? last : list.includes(c)?c:""; // zadnji izbor ovog lika
  pickBox({title:"Find spells", what:"spells", site:"Open5e", value, chose:v=>{ sheet().spellPick=v; save(); }, card:async x=>spellCard(await spellFull(x), x.classes||x.own?.cls),
    drop:x=>{ const s=mySpell(x); if(!s) return ""; spells().splice(spells().indexOf(s),1); save(); return `${s.name} removed.`; }, after:()=>{ recalc(); save(); then?.(); },
    credit:`2024 rules. Spells from <a href="https://open5e.com" target="_blank" rel="noopener">Open5e</a>. SRD 5.2 content © Wizards of the Coast, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.`,
    filters, none:customNone("spells"),
    load: async v => { const lvl=n=>n?ORD[n-1]+" level":"Cantrips", limited=v && !v.endsWith("*") && v!="custom";
      const own=(await customList("spell")).map(ownSpell).filter(x=>(!limited || x.level<=top) && (!v || v=="custom" || !x.cls?.length || x.cls.includes(v.replace("*","")))).map(x=>({key:x.key, name:x.name, lv:x.level, group:"Custom spells", sub:[x.level?ORD[x.level-1]:"Cantrip",(x.cls||[]).map(capital).join(", ")].filter(Boolean).join(" · "), own:x})).sort((a,b)=>a.lv-b.lv||a.name.localeCompare(b.name));
      if(v=="custom") return own;
      const k=v.replace("*",""), r=await spellList();
      return [...own, ...r.filter(x=>(!k || x.classes.includes(k)) && (!limited || x.lv<=top)).map(x=>({key:x.key, name:x.name, lv:x.lv, classes:x.classes, group:lvl(x.lv), sub:x.lv?ORD[x.lv-1]:"Cantrip"}))]; },
    added: x => spells().some(s=>s.key==x.key) || (oldCopy(spells(),x.key) ? "Update to 2024" : false), top: spellTotals,
    pick: async x => { const s=await spellFull(x); if(spells().some(o=>o.key==s.key)) return "";
      const old=oldCopy(spells(),s.key); if(old){ s.prep=!!old.prep; if(old.always) s.always=true; spells().splice(spells().indexOf(old),1,s); save(); return `${s.name} updated to the 2024 rules.`; }
      const room=hasRoom(); s.prep=room; spells().push(s); save();
      return !s.level ? `${s.name} added.` : knowsAll() ? s.name+" added."+(room?"":" That's more than your class can prepare.") : room ? `${s.name} added and prepared.` : `${s.name} added, not prepared: you're at your limit.`; }});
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
  const r=rollDmg(diceFor(x,sp=="dice2")); throwDice(r.dice, ()=>{ if(o.isConnected) o.innerHTML=`${x.dtype=="healing"?"Healing":"Damage"}: <b class="total">${r.total}</b> <small>${esc(r.parts)}</small>`; });
});
