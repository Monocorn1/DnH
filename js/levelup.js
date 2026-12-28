// level up: prozor korak po korak; šta klasa dobija dolazi s Open5e (SRD 5.2)
const SUBCLASS = {Barbarian:"path-of-the-berserker",Bard:"college-of-lore",Cleric:"life-domain",Druid:"circle-of-the-land",Fighter:"champion",Monk:"warrior-of-the-open-hand",Paladin:"oath-of-devotion",Ranger:"hunter",Rogue:"thief",Sorcerer:"draconic-sorcery",Warlock:"fiend-patron",Wizard:"evoker"};
const SUBCLASS_NAME = {"path-of-the-berserker":"Path of the Berserker","college-of-lore":"College of Lore","life-domain":"Life Domain","circle-of-the-land":"Circle of the Land",champion:"Champion","warrior-of-the-open-hand":"Warrior of the Open Hand","oath-of-devotion":"Oath of Devotion",hunter:"Hunter",thief:"Thief","draconic-sorcery":"Draconic Sorcery","fiend-patron":"Fiend Patron",evoker:"Evoker"};
// leveli na kojima subclass nešto daje, da igrač zna pogledati u knjigu kad njegov nije u SRD-u
const SUB_LEVELS = {Artificer:[3,5,9,15],Barbarian:[3,6,10,14],Bard:[3,6,14],Cleric:[3,6,17],Druid:[3,6,10,14],Fighter:[3,7,10,15,18],Monk:[3,6,11,17],Paladin:[3,7,15,20],Ranger:[3,7,11,15],Rogue:[3,9,13,17],Sorcerer:[3,6,14,18],Warlock:[3,6,10,14],Wizard:[3,6,10,14]};
const featLevel = (cls,l) => [4,8,12,16,19].includes(l) || (cls=="Fighter" && (l==6||l==14)) || (cls=="Rogue" && l==10);
// Open5e na ovim mjestima nema tačan level ili ime; ispravljeno po SRD 5.2
const FIX_LEVELS = {"Deflect Attacks":[3],"Stunning Strike":[5],"Dragon Companion":[18],"Metamagic":[2,10,17]};
const FIX_NAMES = {"Studdied Attacks":"Studied Attacks","Unarmoed Movement":"Unarmored Movement","Magic Cunning":"Magical Cunning"};
// čarolije koje klasa daje uvijek pripremljene
const GIVEN = {Paladin:{2:["Divine Smite"],5:["Find Steed"]}, Bard:{20:["Power Word Heal","Power Word Kill"]}};
const ownClass = f => !/ (Subclass|Subclasses|Spell List)$|^(Ability Score Improvement|Epic Boon)$/.test(f.name) && !/^\[Column data\]$/.test(f.desc||"") && !/TRAITS|OPTION_LIST|SPELL_SLOTS|PROFICIENCY/.test(f.feature_type||"");
const gained = (data,want) => (data?.features||[]).filter(ownClass).flatMap(f => { const at=FIX_LEVELS[f.name] ? FIX_LEVELS[f.name].map(level=>({level})) : f.gained_at||[];
  const hit=at.filter(g=>want(g.level)).sort((a,b)=>b.level-a.level)[0]; return hit ? [{key:f.key, name:FIX_NAMES[f.name]||f.name, level:hit.level, detail:hit.detail||"", again:at.some(g=>g.level<hit.level), desc:plain(f.desc).replace(/ *\| */g,": ")}] : []; }).sort((a,b)=>a.level-b.level||a.name.localeCompare(b.name));
// brojevi iz tabele klase koji se mijenjaju (Rages 2 → 3); čarolije imaju svoj korak
const grown = (data,a,b) => (data?.features||[]).filter(f=>f.data_for_class_table?.length && !/^(SPELL_SLOTS|PROFICIENCY_BONUS)$/.test(f.feature_type||"") && !/cantrip|prepared|slot/i.test(f.name)).flatMap(f=>{ const at=l=>f.data_for_class_table.find(x=>x.level==l)?.column_value, x=at(a), y=at(b);
  return y && y!==x ? [`${FIX_NAMES[f.name]||f.name}: ${x?x+" → ":""}${y}`] : []; });
// "|3|Aid, Bless|" iz tabele čarolija subclassa; Circle of the Land ima više tabela i mijenja ih igrač, pa se preskače
function subSpells(data,top){ const f=(data?.features||[]).find(x=>/ Spells$/.test(x.name) && /Table:/.test(x.desc||"")); if(!f || f.desc.split("Table:").length>2) return [];
  return [...f.desc.matchAll(/^\|\s*(\d+)\s*\|([^|]+)\|/gm)].filter(m=>+m[1]<=top).flatMap(m=>m[2].split(",").map(x=>x.trim())); }
const same_ = (a,b) => a.toLowerCase().replace(/[’']/g,"")==b.toLowerCase().replace(/[’']/g,"");
const spellState = () => ({pre:limit("sp-max"), cant:limit("sp-cant")||0, slots:ORD.map((_,i)=>slotMax(i+1))});

// osobine klase na sheetu, upisane pri level upu; igrač ih može mijenjati i brisati
const clsFeats = () => sheet().classFeats ??= [];
const clsList = () => listOf(sheet().classFeats).map((f,i)=>`<button type="button" class="witem" data-lv="edit" data-i="${i}" aria-label="Edit ${esc(f.name)}"><b>${esc(f.name)}</b><span></span><small>Level ${esc(f.level)}${f.detail?" · "+esc(f.detail):""}</small>${f.desc?`<small class="wfx">${esc(f.desc)}</small>`:""}</button>`).join("");
// osobine iz knjige upisane unaprijed; na tom levelu ih level up sam prebaci u classFeats
const planned = () => sheet().subPlan ??= [];
const planList = () => { const l=listOf(sheet().subPlan).map((f,i)=>({f,i})).sort((a,b)=>a.f.level-b.f.level); return l.length ? `<h3 class="lvlater">At later levels</h3>`+l.map(({f,i})=>`<button type="button" class="witem" data-lv="plan" data-i="${i}" aria-label="Edit ${esc(f.name)}"><b>${esc(f.name)}</b><span></span><small>Level ${esc(f.level)}${f.sub?" · "+esc(f.sub):""}</small></button>`).join("") : ""; };
const clsBox = (i,later) => entryBox({list:later?planned():clsFeats(), i, what:"feature", read:()=>{}, after:()=>{ $("#clist").innerHTML=clsList()+planList(); }, body:f=>wf(f,"name","Feature")+wf(f,"level","Level",`${digits}`)+`<label class="fl w-fx"><textarea name="desc" class="tall">${esc(f.desc||"")}</textarea><span>Description</span></label>`});
const levelText = () => levelOf()<20 ? `Level up to ${levelOf()+1}` : "Level 20 is the highest";
const levelButton = () => `<button type="button" class="p lvup" data-lv="open" ${levelOf()<20?"":"disabled"}>${levelText()}</button><p class="hint lvmsg" role="status"></p>`;

function levelUp(){
  const s=sheet(), cls=s.cls, die=HIT_DIE[cls], from=levelOf(), to=from+1;
  if(!die){ $(".lvmsg").textContent="Choose a class first."; $('[data-s="cls"]').focus(); return; }
  const con=()=>abiMod("con"), mean=die/2+1, snap=JSON.stringify(s), was=spellState(), prof=val("prof");
  const box=document.createElement("dialog"); box.className="wbox lvl-up"; box.setAttribute("aria-label",`Level up to ${to}`);
  let steps=["hp"], at=0, data=null, sub=null, err="", boost="", note="", busy=false, roll=s.lvRoll?.to==to && s.lvRoll.die==die ? s.lvRoll.v : null, way="", over=false, typed=[], later="", ferr="";
  // subclass (ili klasa) iz plaćene knjige: igrač sam upisuje šta dobija
  const fromBook=()=>!SUBCLASS[cls] || !!s.subcls && !same_(s.subcls,SUBCLASS_NAME[SUBCLASS[cls]]);
  const source=()=>s.subcls||cls, mineTo=()=>clsFeats().filter(x=>x.own && +x.level==to), nextSub=()=>SUB_LEVELS[cls].find(l=>l>to)||Math.min(20,to+1);
  const plansHere=()=>planned().filter(p=>p.sub==s.subcls || p.sub==cls);
  function usePlan(){ for(const p of plansHere().filter(p=>+p.level<=to)){ planned().splice(planned().indexOf(p),1); clsFeats().push({own:true, sub:p.sub, name:p.name, level:String(p.level), desc:p.desc}); } }
  // upisana osobina: za ovaj ili raniji level odmah na sheet, za kasniji čeka svoj level
  function addOwn(){
    const v=k=>box.querySelector(k)?.value.trim()||"", name=v("#lvfn"), desc=v("#lvfd"), level=+v("#lvfl")||to; ferr="";
    if(!name){ if(!desc) return true; ferr="Give the feature a name first."; draw(); box.querySelector("#lvfn").focus(); return false; }
    const f={sub:source(), name, level:String(level), desc}; typed.push(f); level>to ? planned().push({...f}) : clsFeats().push({own:true, ...f}); save();
    for(const k of ["#lvfn","#lvfd"]) box.querySelector(k).value=""; if(!later) later="ask"; return true;
  }
  const bookForm=()=>{ const due=SUB_LEVELS[cls].includes(to) || !SUBCLASS[cls], mine=mineTo(), plan=plansHere(), rows=(l,where)=>l.map(f=>`<li><b>${esc(f.name)}</b>${where=="plan"?` <small>level ${esc(f.level)}</small>`:""} <button type="button" data-lv="drop" data-from="${where}" data-i="${(where=="plan"?planned():clsFeats()).indexOf(f)}" aria-label="Remove ${esc(f.name)}">Remove</button></li>`).join("");
    return `<section class="lvbook"><h3>${esc(source())}</h3>${mine.length?`<ul class="lvown">${rows(mine,"now")}</ul>`:`<p>${due?`${s.subcls?"Your subclass":"Your class"} gives you something at level ${to}, but it isn't in the free rules. Write it down from your book.`:`Nothing is expected from your subclass at level ${to}. If your book says otherwise, add it here.`}</p>`}
      ${later=="ask"?`<div class="lvask"><p><b>Do you also get features from ${esc(source())} at later levels?</b> You can write them now, and they show up by themselves when you reach that level.</p><div class="two"><button type="button" class="p" data-lv="later-yes">Yes, add them</button><button type="button" data-lv="later-no">Not now</button></div></div>`:""}
      <details ${(due&&!mine.length)||later=="yes"||ferr?"open":""} class="lvform"><summary>${mine.length||plan.length?"Add another feature":"Add a feature"}</summary>
       <label class="fl"><input id="lvfn" maxlength="80" autocomplete="off"><span>Name</span></label><label class="fl"><select id="lvfl">${Array.from({length:20},(_,i)=>i+1).filter(l=>l>=(s.subcls&&SUBCLASS[cls]?3:1)).map(l=>`<option value="${l}" ${l==(later=="yes"?nextSub():to)?"selected":""}>Level ${l}${l==to?" (now)":""}</option>`).join("")}</select><span>You get it at</span></label>
       <label class="fl"><textarea id="lvfd" placeholder="What it does…"></textarea><span>Description</span></label><button type="button" class="p" data-lv="add-own">Add feature</button><p role="status" class="lverr">${esc(ferr)}</p></details>
      ${plan.length?`<p class="hint">Saved for later levels:</p><ul class="lvown">${rows(plan.slice().sort((a,b)=>a.level-b.level),"plan")}</ul>`:""}</section>`; };
  const draconic=()=>s.subcls=="Draconic Sorcery";
  // stalni dodaci na HP po levelu
  const extras=()=>[[s.race=="Dwarf","Dwarf",1],[hasFeat("tough"),"Tough",2],[draconic(),"Draconic Sorcery",1]].filter(x=>x[0]);
  const gain=v=>Math.max(1,v+con())+extras().reduce((n,x)=>n+x[2],0);
  const sum=v=>`${v} ${con()<0?"−":"+"} ${Math.abs(con())} Con${extras().map(x=>` + ${x[2]} ${x[1]}`).join("")} = <b>${gain(v)}</b>`;
  const addHp=n=>{ const max=numOf(s.hpMax)||0, now=numOf(s.hp); s.hpMax=String(max+n); if(now!==null) s.hp=String(Math.max(0,now+n)); };
  const guess=()=>die+con()+(from-1)*Math.max(1,mean+con())+from*extras().reduce((n,x)=>n+x[2],0); // HP max do sada, s prosjekom
  async function fetchClass(){
    err=""; data=null;
    if(!SUBCLASS[cls]){ err=`${cls} isn't in the free rules, so write down what you get from your book.`; draw(); return; }
    try{ data=await getJson(`${OPEN5E}classes/${RULES}_${cls.toLowerCase()}/`,true); await fetchSub(); }
    catch(e){ err=await netError(e,"Open5e"); data=null; }
    if(!over){ keep(); draw(); }
  }
  async function fetchSub(){ const k=SUBCLASS[cls]; sub=s.subcls && same_(s.subcls,SUBCLASS_NAME[k]) ? await getJson(`${OPEN5E}classes/${RULES}_${k}/`,true) : null; }
  const news=()=>[...gained(data,l=>l==to), ...gained(sub,l=>subLate ? l<=to : l==to)]; let subLate=false;
  // osobine se upisuju na sheet tek kad je level potvrđen
  function keep(){ if(steps.length<2 || !data) return; for(const f of news()){ const old=clsFeats().find(x=>x.key==f.key), n={key:f.key,name:f.name,level:String(f.level),detail:f.detail,desc:f.desc}; if(!old) clsFeats().push(n); else if(f.detail) old.detail=f.detail; } save(); }
  const spellStep=()=>{ const n=spellState(); return n.pre!==null && (!!casterClass() || n.slots.some(Boolean)); };
  const given=()=>{ const l=[...Object.entries(GIVEN[cls]||{}).filter(([l])=>+l<=to).flatMap(x=>x[1]), ...subSpells(sub,to)]; return [...new Set(l)].filter(n=>!spells().some(x=>x.always && same_(x.name,n))); };
  const body={
    hp: () => `<h2>Level ${to} ${esc(cls)}</h2><h3>Hit points</h3>
      ${numOf(s.hpMax)===null ? `<label class="fl"><input id="lvmax" inputmode="numeric" maxlength="4" data-num="u" value="${guess()}"><span>HP max before this level. It's empty on your sheet, so this is the average for level ${from}.</span></label>` : `<p>HP max now: <b>${esc(s.hpMax)}</b></p>`}
      <div class="lvpick"><button type="button" data-lv="roll" aria-pressed="${way=="roll"}" ${roll!==null&&way=="roll"?"disabled":""}><b>${roll===null?`Roll d${die}`:`Rolled ${roll}`}</b><small>${roll===null?"One roll, and it stays":sum(roll)}</small></button>
      <button type="button" data-lv="mean" aria-pressed="${way=="mean"}"><b>Take ${mean}</b><small>${sum(mean)}</small></button></div>`,
    feats: () => { const f=data?news():[], up=[...(val("prof")!=prof?[`Proficiency bonus: ${sgn(prof)} → ${sgn(val("prof"))}`]:[]),...grown(data,from,to)];
      const style=f.some(x=>/Fighting Style$/.test(x.name));
      return `<h2>What you gain</h2>${err?`<p>${esc(err)}</p>${SUBCLASS[cls]?`<button type="button" data-lv="retry">Try again</button>`:""}`:!data?`<p>Loading…</p>`:""}
      ${up.length?`<ul class="lvnum">${up.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}
      ${f.map(x=>`<details ${x.desc.length<700&&f.length<4?"open":""}><summary>${esc(x.name)}${x.detail?` <small>${esc(x.detail)}</small>`:x.again?` <small>again</small>`:""}</summary><p class="lvtx">${esc(x.desc)}</p></details>`).join("")}
      ${data && !f.length && !up.length && !fromBook()?`<p>No new class features at this level.</p>`:""}
      ${mineTo().filter(x=>x.desc).map(x=>`<details open><summary>${esc(x.name)}</summary><p class="lvtx">${esc(x.desc)}</p></details>`).join("")}
      ${style?`<button type="button" data-lv="style">Choose a Fighting Style feat</button>`:""}
      ${to>=3 && (!s.subcls || note=="sub") ? `<div class="lvsub"><h3>Choose your subclass</h3>${SUBCLASS[cls]?`<button type="button" class="p" data-lv="srd">${SUBCLASS_NAME[SUBCLASS[cls]]}</button>`:""}<label class="fl"><input id="lvsub" autocomplete="off" maxlength="60"><span>Or type another one from your book</span></label><button type="button" data-lv="own">Use this one</button></div>` : ""}${fromBook()?bookForm():""}`; },
    boost: () => { const list=ABI.map(([a,n])=>`<option value="${a}">${n} ${numOf(s[a])??10}</option>`).join("");
      return `<h2>${to==19?"Epic Boon":"Feat or ability scores"}</h2>${boost?`<p><b>${esc(boost)}</b></p>`:to==19?`<p>You gain an Epic Boon feat, or another feat you qualify for.</p><button type="button" class="p" data-lv="boon">Find Epic Boons</button>`
        : `<p>Raise your ability scores by 2 points in total, or take a feat instead.</p><div class="wgrid"><label class="fl"><select id="lva">${list}</select><span>+1</span></label><label class="fl"><select id="lvb">${list}</select><span>+1 (the same one makes +2)</span></label></div><button type="button" class="p" data-lv="asi">Raise ability scores</button><h3>Or a feat</h3><button type="button" data-lv="feat">Find feats</button>`}
        ${boost?"":`<button type="button" data-lv="own-feat">Custom feat from your book</button><p class="hint">If the feat also raises an ability score, change it on your sheet.</p>`}<p role="status" class="lverr">${esc(note)}</p>`; },
    spells: () => { const n=spellState(), l=[], more=n.pre-was.pre, c=n.cant-was.cant, top=x=>x.slots.reduce((m,v,i)=>v?i+1:m,0), have=spells().filter(countsIn).length, cant=spells().filter(x=>!x.level).length, g=given(), c_=casterClass();
      if(c>0) l.push(`${c} new cantrip${c>1?"s":""}. You have ${cant} of ${n.cant}.`);
      if(more>0) l.push(`${more} more prepared spell${more>1?"s":""}: ${was.pre} → ${n.pre}. You have ${have} now.`);
      if(c_=="wizard") l.push("Add 2 wizard spells to your spellbook for free.");
      if(top(n)>top(was)) l.push(`You can now take ${ORD[top(n)-1]} level spells.`);
      n.slots.forEach((v,i)=>{ if(v!=was.slots[i]) l.push(`${ORD[i]} level slots: ${was.slots[i]} → ${v}`); });
      if(["bard","sorcerer","warlock"].includes(c_)) l.push("You can also swap one of your spells for another from your class list.");
      return `<h2>Spells</h2>${l.length?`<ul class="lvnum">${l.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:`<p>No new spells or slots at this level.</p>`}
      ${numOf(s["sp-max"])!==null?`<p class="hint">Spells prepared is typed by hand on your sheet (${esc(s["sp-max"])}). Clear it there to follow your level.</p>`:""}
      ${fromBook() && s.subcls?`<p class="hint">If ${esc(s.subcls)} gives you spells that are always prepared, add them and tick Always prepared on each.</p>`:""}
      ${g.length?`<p>Always prepared, and they don't count against your limit: <b>${g.map(esc).join(", ")}</b></p><button type="button" data-lv="given" ${busy?"disabled":""}>${busy?"Adding…":"Add these to my spells"}</button>`:""}
      <button type="button" class="p" data-lv="find">Find spells</button><p role="status" class="lverr">${esc(note)}</p>`; },
    end: () => `<h2>You are level ${to}</h2><ul class="lvnum"><li>HP max: ${esc(s.hpMax)}</li><li>Hit dice: ${val("hdMax")}d${die}</li>${s.subcls?`<li>Subclass: ${esc(s.subcls)}</li>`:""}${[...news(),...mineTo()].map(f=>`<li>${esc(f.name)}</li>`).join("")}${boost?`<li>${esc(boost)}</li>`:""}</ul>
      ${featLevel(cls,to)&&!boost?`<p>You haven't chosen your feat yet. You can go back, or do it later on the sheet.</p>`:""}${to>=3&&!s.subcls?`<p>You haven't chosen a subclass yet. Add it under Character details.</p>`:""}${plansHere().length?`<p>${plansHere().length} feature${plansHere().length>1?"s":""} saved for later levels.</p>`:""}<p class="hint">Class features are saved under Features on your sheet.</p>`
  };
  let drawn=""; const skip=new Set();
  function draw(){
    if(over) return; const k=steps[at], n=steps.length, y=box.scrollTop;
    const kept=drawn==k ? [...box.querySelectorAll("input[id],select[id],textarea[id]")].map(e=>[e.id,e.value]) : [], on=drawn==k && box.contains(document.activeElement) ? document.activeElement.id : "", form=drawn==k && box.querySelector(".lvform")?.open; drawn=k; // šta je upisano ostaje i kad stigne odgovor s API-ja
    box.innerHTML=`${n>1?`<p class="hint">Step ${at+1} of ${n}</p>`:""}${body[k]()}<div class="wend">${k=="hp"?`<button type="button" data-lv="cancel">Cancel</button><button type="button" class="p" data-lv="go" ${way?"":"disabled"}>Level up</button>`
      : `<button type="button" data-lv="back" ${at>1?"":"disabled"}>Back</button><button type="button" class="p" data-lv="next">${k=="end"?"Done":"Next"}</button>`}</div>${k=="hp"?"":`<button type="button" class="lvundo" data-lv="undo">Undo this level up</button>`}`;
    for(const [id,v] of kept) if(v && !skip.has(id)){ const e=box.querySelector("#"+id); if(e) e.value=v; } skip.clear();
    if(form && box.querySelector(".lvform") && (box.querySelector("#lvfn").value || box.querySelector("#lvfd").value)) box.querySelector(".lvform").open=true;
    if(on) box.querySelector("#"+on)?.focus({preventScroll:true}); box.scrollTop=y;
  }
  const move=n=>{ at+=n; note=""; draw(); box.scrollTop=0; box.querySelector("h2").tabIndex=-1; box.querySelector("h2").focus(); };
  function close(){ over=true; box.close(); box.remove(); const y=scrollY; render(); scrollTo(0,y); $('[data-lv="open"]')?.focus({preventScroll:true}); }
  const took=()=>{ const old=JSON.stringify(listOf(s.featList).map(f=>f.name)); return ()=>{ const l=JSON.parse(old), n=listOf(s.featList).map(f=>f.name).slice(l.length); if(n.length) boost=n.join(", "); draw(); }; };
  async function addGiven(){
    busy=true; note=""; draw(); const done=[], miss=[];
    try{ const all=await spellList(); for(const name of given()){ const have=spells().find(x=>same_(x.name,name)); if(have){ have.always=true; done.push(name); continue; }
        const x=all.find(o=>same_(o.name,name)); if(!x){ miss.push(name); continue; }
        const n=fromSpell(await getJson(OPEN5E+"spells/"+encodeURIComponent(x.key)+"/")); if(over) return; n.always=true; spells().push(n); done.push(name); }
      note=(done.length?done.join(", ")+" added.":"")+(miss.length?` Not found: ${miss.join(", ")}. Add them as custom spells.`:""); }catch(e){ note=await netError(e,"Open5e"); }
    busy=false; if(over) return; save(); draw(); }
  async function setSub(name){
    const first=!s.subcls; s.subcls=name; subLate=true; note=""; usePlan(); if(first && draconic()) addHp(to); save(); // Draconic Resilience: HP max raste za level čarobnjaka
    try{ await fetchSub(); keep(); }catch(e){ err=await netError(e,"Open5e"); } draw(); }
  box.addEventListener("click", e => { const b=e.target.closest("[data-lv]"); if(!b) return; e.stopPropagation(); const k=b.dataset.lv;
    if(k=="cancel"){ close(); return; }
    if(k=="roll"){ if(roll!==null){ way="roll"; draw(); return; } roll=d(die); s.lvRoll={to,die,v:roll}; save(); b.disabled=true; throwDice([{sides:die,value:roll}],()=>{ way="roll"; draw(); }); return; }
    if(k=="mean"){ way="mean"; draw(); return; }
    if(k=="go"){ const v=way=="roll"?roll:mean, typed=box.querySelector("#lvmax"); if(typed) s.hpMax=String(numOf(typed.value)||guess());
      addHp(gain(v)); s.level=String(to); for(const x of ["hd","hdMax"]) if(numOf(s[x])!==null) s[x]=String(numOf(s[x])+1); delete s.lvRoll;
      steps=["hp","feats",...(featLevel(cls,to)?["boost"]:[]),...(spellStep()?["spells"]:[]),"end"]; usePlan(); save(); keep(); move(1); return; }
    if(k=="back"){ move(-1); return; } if(k=="next"){ if(steps[at]=="feats" && box.querySelector("#lvfn")){ const had=typed.length; if(!addOwn()) return; if(typed.length>had && later=="ask"){ draw(); box.querySelector(".lvask").scrollIntoView({block:"center"}); return; } } steps[at]=="end" ? close() : move(1); return; }
    if(k=="undo"){ if(!b.dataset.ok){ b.dataset.ok=1; b.textContent="Sure? Everything from this level up goes away"; return; }
      for(const x of Object.keys(s)) delete s[x]; Object.assign(s,JSON.parse(snap)); if(typed.length) planned().push(...typed.map(f=>({...f}))); /* upisano iz knjige se ne gubi */ if(roll!==null) s.lvRoll={to,die,v:roll}; save(); close(); return; }
    if(k=="retry"){ err=""; draw(); fetchClass(); return; }
    if(k=="srd"){ setSub(SUBCLASS_NAME[SUBCLASS[cls]]); return; }
    if(k=="own"){ const v=box.querySelector("#lvsub").value.trim(); v ? setSub(v) : box.querySelector("#lvsub").focus(); return; }
    if(k=="add-own"){ const had=typed.length; if(!addOwn()) return; if(typed.length==had){ ferr="Give the feature a name first."; draw(); box.querySelector("#lvfn").focus(); return; } draw(); box.querySelector(".lvask,.lvown").scrollIntoView({block:"center"}); return; }
    if(k=="later-yes" || k=="later-no"){ later=k=="later-yes"?"yes":"no"; skip.add("lvfl"); draw(); if(later=="yes") box.querySelector("#lvfn").focus(); return; }
    if(k=="drop"){ const l=b.dataset.from=="plan"?planned():clsFeats(), f=l.splice(+b.dataset.i,1)[0]; typed=typed.filter(x=>!(x.name==f.name && x.level==f.level)); save(); draw(); return; }
    if(k=="style"){ findFeats("Fighting Style",draw); return; }
    if(k=="boon" || k=="feat"){ findFeats(k=="boon"?"Epic Boon":"General",took()); return; }
    if(k=="own-feat"){ featBox(-1,took()); return; }
    if(k=="asi"){ const a=box.querySelector("#lva").value, c=box.querySelector("#lvb").value, add=a==c?{[a]:2}:{[a]:1,[c]:1}, full=Object.keys(add).find(x=>(numOf(s[x])??10)+add[x]>20);
      if(full){ note=`${ABI.find(x=>x[0]==full)[1]} can't go above 20.`; draw(); return; }
      const before=con(); for(const x in add) s[x]=String((numOf(s[x])??10)+add[x]); const hp=(con()-before)*to; if(hp) addHp(hp); // veći Con važi za sve levele
      boost=Object.keys(add).map(x=>`${ABI.find(y=>y[0]==x)[1]} +${add[x]}`).join(", "); feats().push({name:"Ability Score Improvement", type:"General", pre:"Level 4+", desc:boost+(hp?`, HP max +${hp}`:"")}); note=hp?`HP max also grew by ${hp}.`:""; save(); draw(); return; }
    if(k=="given"){ addGiven(); return; }
    if(k=="find"){ findSpells(draw); return; }
  });
  box.addEventListener("cancel", e => { e.preventDefault(); close(); });
  box.addEventListener("keydown", e => { e.stopPropagation(); if(e.key=="Escape"){ e.preventDefault(); close(); } });
  document.body.append(box); draw(); box.showModal(); fetchClass();
}
document.addEventListener("click", e => { const b=e.target.closest("[data-lv]"); if(!b) return; if(b.dataset.lv=="open") levelUp(); if(b.dataset.lv=="edit" || b.dataset.lv=="plan") clsBox(+b.dataset.i, b.dataset.lv=="plan"); });
