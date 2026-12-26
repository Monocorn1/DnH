// stat block: pregled, uređivanje i pravljenje monstera, i isti prikaz u borbi
const ABIL = ["str","dex","con","int","wis","cha"];
const SECTIONS = [["traits","Traits","trait"],["attacks","Actions","action"],["bonus","Bonus Actions","bonus action"],["reactions","Reactions","reaction"],["legendary","Legendary Actions","legendary action"]];
const ATK = ["Melee Weapon Attack","Ranged Weapon Attack","Melee or Ranged Weapon Attack","Melee Spell Attack","Ranged Spell Attack"];
const CRS = ["0","1/8","1/4","1/2",...Array.from({length:30},(_,i)=>String(i+1))];
const XP = {"0":10,"1/8":25,"1/4":50,"1/2":100,1:200,2:450,3:700,4:1100,5:1800,6:2300,7:2900,8:3900,9:5000,10:5900,11:7200,12:8400,13:10000,14:11500,15:13000,16:15000,17:18000,18:20000,19:22000,20:25000,21:33000,22:41000,23:50000,24:62000,25:75000,26:90000,27:105000,28:120000,29:135000,30:155000};
const has = v => v!==undefined && v!==null && String(v).trim()!=="";
const signed = n => (n<0?"-":"+")+Math.abs(n);
const mod = v => has(v) && !isNaN(v) ? Math.floor((+v-10)/2) : null;
const crInfo = cr => { if(!has(cr)) return ""; const n=String(cr).includes("/") ? 0 : +cr, xp=XP[cr]; return {xp:xp ? xp.toLocaleString("en-US")+" XP" : "", pb:signed(Math.max(2,Math.ceil(n/4)+1))}; };
// save: upisani bonus iz "Saving Throws" (npr. CON +6), inače modifikator sposobnosti
const saveOf = (m,k) => { const x=String(m.saves||"").replace(/[−–]/g,"-").match(new RegExp(`\\b${k}\\w*[\\s:]*([+-]?)\\s*(\\d+)`,"i")); return x ? +(x[1]+x[2]) : mod(m[k]); };
const initOf = m => has(m.init) ? +m.init||0 : mod(m.dex)??0;
const plus = b => { const t=String(b).replace(/\s/g,""); return /^[+-]/.test(t) ? t : "+"+t; };

// "2d6+5 bludgeoning + 1d6 acid" -> "12 (2d6 + 5) bludgeoning damage plus 3 (1d6) acid damage"; kocke se mogu baciti klikom
const rollBtn = (text, dice, what) => `<span role="button" tabindex="0" class="roll" data-r="${esc(dice)}" data-w="${what}" title="Click to roll">${esc(text)}</span>`;
function dmgText(dmg){
  const terms=String(dmg).split(/\s*\+\s*(?=\d*d\d)/i).map(t=>{
    const m=t.trim().match(/^(\d*)d(\d+)((?:\s*[+-]\s*\d+)?)\s*(.*)$/i); if(!m) return t.trim();
    const n=+m[1]||1, k=+m[3].replace(/\s/g,"")||0;
    return `${Math.max(0,Math.floor(n*(+m[2]+1)/2)+k)} (${n}d${m[2]}${k?` ${k<0?"-":"+"} ${Math.abs(k)}`:""})${m[4]?" "+m[4]:""}`;
  });
  const text=terms.map(t=>/damage$/i.test(t) ? t : t+" damage").join(" plus ");
  return rollDmg(dmg)?.dice.length ? rollBtn(text,dmg,"Damage") : esc(text);
}
function entry(a){
  const text=String(a.effect||""), name=has(a.name) ? `<b><i>${esc(a.name.replace(/[.:]$/,""))}.</i></b> ` : "";
  let body=esc(text);
  if(a.atk!=="none" && (has(a.bonus)||has(a.dmg))){
    body = has(a.bonus) ? `<i>${esc(a.atk||"Attack")}:</i> ${/^[+-]?\s*\d+$/.test(a.bonus.toString().trim()) ? rollBtn(plus(a.bonus)+" to hit","1d20"+plus(a.bonus),"To hit") : esc(a.bonus)+" to hit"}` : "";
    if(has(a.reach)) body+=(body?", ":"")+esc(a.reach);
    if(body) body=body.replace(/\.$/,"")+". ";
    const joins=/^(,|;|or |and |plus )/.test(text);
    if(has(a.dmg)) body+=`<i>Hit:</i> ${dmgText(a.dmg)}${joins ? (/^[,;]/.test(text)?"":" ") : ". "}`;
    body+=esc(text);
  } else if(has(a.dmg) && rollDmg(a.dmg)?.dice.length) body+=` ${rollBtn("Roll "+a.dmg,a.dmg,"Damage")}`;
  return `<div class="en"><p>${name}${body}</p><output aria-live="polite"></output></div>`;
}
const title = s => String(s||"").replace(/(^|\s)\p{L}/gu, c=>c.toUpperCase());
function statblock(m){
  const line=(t,v)=>has(v) ? `<p><b>${t}</b> ${esc(v)}</p>` : "", rule=`<div class="tap"></div>`, cr=crInfo(m.cr);
  const sub=[[m.size,m.type].filter(has).join(" "),m.align].filter(has).join(", ");
  const top=line("Armor Class", has(m.ac) ? m.ac+(has(m.acNote)?` (${m.acNote})`:"") : "")+line("Hit Points", has(m.hp) ? m.hp+(has(m.hpDice)?` (${m.hpDice})`:"") : "")+line("Speed",m.speed)
    +(has(m.init)||has(m.dex) ? line("Initiative",signed(initOf(m))) : "");
  const abil=ABIL.some(k=>has(m[k]) || saveOf(m,k)!==null) ? `<div class="en"><div class="abil">${ABIL.map(k=>`<div><b>${k.toUpperCase()}</b><span>${has(m[k]) ? `${esc(m[k])} (${signed(mod(m[k])??0)})` : "–"}</span>${saveOf(m,k)===null ? "" : rollBtn("Save "+signed(saveOf(m,k)),"1d20"+signed(saveOf(m,k)),k.toUpperCase()+" save")}</div>`).join("")}</div><output aria-live="polite"></output></div>` : "";
  const more=[["Saving Throws","saves"],["Skills","skills"],["Damage Vulnerabilities","vuln"],["Damage Resistances","resist"],["Damage Immunities","immune"],["Condition Immunities","condImmune"],["Senses","senses"],["Languages","langs"]].map(([t,k])=>line(t,m[k])).join("")
    +(cr ? `<p class="chal"><span><b>Challenge</b> ${esc(m.cr)}${cr.xp?` (${cr.xp})`:""}</span><span><b>Proficiency Bonus</b> ${esc(has(m.pb)?plus(m.pb):cr.pb)}</span></p>` : "");
  const lists=SECTIONS.map(([k,t])=>{ const l=(m[k]||[]).filter(a=>has(a.name)||has(a.effect)||has(a.dmg)); if(!l.length) return "";
    const n=+m.legN||3;
    return `<h3>${t}</h3>`+(k=="legendary" ? `<p>This creature can take ${n} legendary action${n==1?"":"s"}, one at a time, at the end of another creature's turn. Spent actions return at the start of its own turn.</p>` : "")+l.map(entry).join(""); }).join("");
  return `<div class="sb"><div class="stat"><h2>${esc(m.name||"Monster")}</h2>${sub?`<p class="sub">${esc(sub)}</p>`:""}${[top,abil,more].filter(Boolean).map(x=>rule+x).join("")}${rule}</div>${lists}</div>`;
}
const monsterView = () => { const m=draft.item, i=draft.idx;
  return `<dialog class="paper sheet" aria-label="Stat block" tabindex="-1">${statblock(m)}<div class="row end foot">${i===undefined
    ? `<button data-a="editM">Edit</button><button class="p push" data-a="addDraft">Add</button><button data-a="closeP">${draft.back?"Back to list":"Discard"}</button>`
    : `<button data-a="editM">Edit</button><button class="push" data-a="addM" data-i="${i}">To battle</button><button class="p" data-a="closeP">Close</button>`}</div></dialog>`; };

// uređivanje: isti raspored, s poljima umjesto teksta
const rowsFor = t => Math.min(9,Math.max(2,String(t||"").split("\n").reduce((n,l)=>n+Math.max(1,Math.ceil(l.length/58)),0)));
function monsterEdit(){
  const m=draft.item, inp=(k,label,ph="",extra="")=>`<label class="f ${extra}"><b>${label}</b><input data-l="monsters" data-i="new" data-k="${k}" placeholder="${ph}" value="${esc(m[k]??"")}" ${["ac","hp","init","legN","pb",...ABIL].includes(k)?'inputmode="numeric"':""} ${["size","type","align"].includes(k)?`list="dl-${k}"`:""}></label>`;
  const cr=crInfo(m.cr), crs=has(m.cr)&&!CRS.includes(String(m.cr)) ? [String(m.cr),...CRS] : CRS;
  const list=(k,vals)=>`<datalist id="dl-${k}">${vals.map(v=>`<option value="${v}">`).join("")}</datalist>`;
  const ent=(k,a,n)=>{ const at=(f)=>`data-list="${k}" data-atk="${n}" data-k="${f}"`, kind=a.atk||"";
    const kinds=[["none","Text only"],...(kind&&kind!="none"&&!ATK.includes(kind)?[[kind,kind]]:[]),...ATK.map(x=>[x,x]),...(kind?[]:[["","Attack"]])];
    return `<div class="ent ${k=="traits"?"tr":kind=="none"?"plain":""}"><label class="f"><b>Name</b><input ${at("name")} value="${esc(a.name||"")}"></label>${k=="traits" ? "" : `<label class="f"><b>Kind</b><select ${at("atk")}>${kinds.map(([v,t])=>`<option value="${esc(v)}" ${v===kind?"selected":""}>${esc(t)}</option>`).join("")}</select></label>
      <label class="f hitf"><b>To hit</b><input ${at("bonus")} placeholder="+5" value="${esc(a.bonus||"")}"></label><label class="f hitf"><b>Reach or range</b><input ${at("reach")} placeholder="reach 5 ft., one target" value="${esc(a.reach||"")}"></label><label class="f dmgf"><b>Damage</b><input ${at("dmg")} placeholder="1d6+2 slashing" value="${esc(a.dmg||"")}"></label>`}
      <label class="f full"><b>Description</b><textarea ${at("effect")} rows="${rowsFor(a.effect)}">${esc(a.effect||"")}</textarea></label><button data-a="delAtk" data-list="${k}" data-i="${n}">Remove</button></div>`; };
  return `<dialog class="paper sheet edit" aria-label="Monster details"><div class="cols"><div>
    ${inp("name","Name","Monster name","big")}<div class="g3">${inp("size","Size","Large")}${inp("type","Type","Aberration")}${inp("align","Alignment","Lawful Evil")}</div><div class="tap"></div>
    <div class="g2">${inp("ac","Armor Class","17")}${inp("acNote","Armor type","natural armor")}${inp("hp","Hit Points","135")}${inp("hpDice","Hit dice","18d10 + 36")}${inp("speed","Speed","30 ft., Fly 60 ft.")}${inp("init","Initiative bonus","from DEX")}</div><div class="tap"></div>
    <div class="abil">${ABIL.map(k=>`<label><b>${k.toUpperCase()}</b><input inputmode="numeric" data-l="monsters" data-i="new" data-k="${k}" placeholder="10" value="${esc(m[k]??"")}"><span data-mod="${k}">${mod(m[k])===null?"–":signed(mod(m[k]))}</span></label>`).join("")}</div><div class="tap"></div>
    ${inp("saves","Saving Throws","CON +6, INT +8")}${inp("skills","Skills","History +12, Perception +10")}${inp("vuln","Damage Vulnerabilities")}${inp("resist","Damage Resistances")}${inp("immune","Damage Immunities")}${inp("condImmune","Condition Immunities")}${inp("senses","Senses","Darkvision 120 ft., Passive Perception 20")}${inp("langs","Languages","Common")}
    <div class="g2"><label class="f"><b>Challenge</b><select data-l="monsters" data-i="new" data-k="cr"><option value="">–</option>${crs.map(c=>`<option ${c===String(m.cr??"")?"selected":""}>${c}</option>`).join("")}</select></label><p class="crinfo">${cr?`${cr.xp}<br>Proficiency ${has(m.pb)?plus(m.pb):cr.pb}`:""}</p></div><div class="tap"></div>
    <label class="f"><b>Folder</b><select data-l="monsters" data-i="new" data-k="folder"><option value="">Unassigned</option>${D.folders.map(f=>`<option value="${esc(f.id)}" ${m.folder===f.id?"selected":""}>${esc(f.name||"Folder")}</option>`).join("")}</select></label>
   </div><div>${SECTIONS.map(([k,t,one])=>`<section><h3>${t}</h3>${k=="legendary"&&m.legendary?.length?inp("legN","Legendary actions per round","3"):""}${(m[k]||[]).map((a,n)=>ent(k,a,n)).join("")}<button data-a="addAtk" data-list="${k}">Add ${one}</button></section>`).join("")}</div></div>
   ${list("size",["Tiny","Small","Medium","Large","Huge","Gargantuan"])}${list("type",["Aberration","Beast","Celestial","Construct","Dragon","Elemental","Fey","Fiend","Giant","Humanoid","Monstrosity","Ooze","Plant","Undead"])}${list("align",["Unaligned","Lawful Good","Neutral Good","Chaotic Good","Lawful Neutral","Neutral","Chaotic Neutral","Lawful Evil","Neutral Evil","Chaotic Evil"])}
   ${foot("monsters").replace("row end","row end foot")}</dialog>`;
}
const mView = () => draft.view ? monsterView() : monsterEdit();
// prazne stavke se ne čuvaju
const tidyMonster = m => SECTIONS.forEach(([k])=>{ if(m[k]) m[k]=m[k].filter(a=>["name","effect","dmg","bonus"].some(f=>has(a[f]))); });

// modifikatori, XP i vrsta napada se osvježavaju dok kucaš
document.addEventListener("input", e => {
  const el=e.target, box=el.closest?.("dialog.edit"); if(!box || !draft) return;
  draft.dirty=true; const k=el.dataset.k;
  if(el.dataset.atk===undefined && ABIL.includes(k)){ const v=mod(el.value); box.querySelector(`[data-mod="${k}"]`).textContent=v===null?"–":signed(v); }
  if(k=="cr"){ delete draft.item.pb; const c=crInfo(el.value); box.querySelector(".crinfo").innerHTML=c?`${c.xp}<br>Proficiency ${c.pb}`:""; }
  if(k=="atk") el.closest(".ent").classList.toggle("plain", el.value=="none");
});
function closeDraft(){ const back=draft?.back; draft=null; render(); if(back) searchMonsters(true); }
// Esc usred pisanja monstera prvo pita
function escDraft(){
  if(!(draft?.l=="monsters" && !draft.view && draft.dirty)){ closeDraft(); return; }
  if(document.querySelector("dialog.ask")) return;
  const box=document.createElement("dialog"); box.className="ask"; box.setAttribute("aria-label","Discard changes");
  box.innerHTML=`<p>Discard your changes to this monster?</p><div class="row end"><button type="button" class="p" value="yes">Discard</button><button type="button" autofocus>Keep editing</button></div>`;
  const shut=()=>{ box.close(); box.remove(); };
  box.addEventListener("click", e=>{ const b=e.target.closest("button"); if(!b) return; shut(); if(b.value=="yes") closeDraft(); });
  box.addEventListener("keydown", e=>{ e.stopPropagation(); if(e.key=="Escape"){ e.preventDefault(); shut(); } });
  document.body.append(box); box.showModal();
}
function rollEntry(el){
  const r=rollDmg(el.dataset.r), out=el.closest(".en").querySelector("output"), what=el.dataset.w; out.textContent="…";
  throwDice(r.dice, ()=>{ const v=what!="Damage" && r.dice[0].value, total=v ? v+(+el.dataset.r.slice(4)||0) : r.total; out.innerHTML=`${what}: <b class="total">${total}</b> <small>${esc(r.parts)}${v==20?" · natural 20":v==1?" · natural 1":""}</small>`; });
}
document.addEventListener("click", e => { const el=e.target.closest(".roll"); if(el) rollEntry(el); });
document.addEventListener("keydown", e => { if((e.key=="Enter"||e.key==" ") && e.target.matches?.(".roll")){ e.preventDefault(); rollEntry(e.target); } });
