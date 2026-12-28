// Combat tab igrača: HP, napadi, magija i spell slotovi; sve čita i piše isti D.sheet
const FULL = ["2","3","42","43","432","433","4331","4332","43331","43332","433321","433321","4333211","4333211","43332111","43332111","433321111","433331111","433332111","433332211"];
const ORD = ["1st","2nd","3rd","4th","5th","6th","7th","8th","9th"];
// broj slotova iz klase i levela (pravila 2024); za multiclass se upisuje ručno
function classSlots(){
  const c=casterClass(), l=levelOf(); if(!c) return "";
  if(c=="warlock"){ const at=Math.min(5,Math.ceil(l/2)); return "0".repeat(at-1)+(l<2?1:l<11?2:l<17?3:4); }
  return FULL[/paladin|ranger|artificer/.test(c) ? Math.ceil(l/2)-1 : l-1];
}
ORD.forEach((_,i) => AUTO["sl-"+(i+1)] = () => [+(classSlots()[i]||0), 0]);
const slotMax = n => Math.max(0, Math.min(12, val("sl-"+n)));
const slotLeft = n => Math.max(0, slotMax(n)-(sheet().used?.[n]||0));
const flat = x => { const n=numOf(x); return n===null ? "" : (n<0?"-":"+")+Math.abs(n); };
const attack = (w,i) => { if(!Object.values(w).some(Boolean)) return "";
  const can=rollDmg(w.dmg)?.dice.length, info=[w.type,w.range].filter(Boolean).map(esc).join(" · ");
  return `<div class="atk"><div class="aname"><b>${esc(w.name||"Weapon")}</b>${info?`<small>${info}</small>`:""}</div>${MASTERY[w.mastery]?`<p class="fx"><b>${w.mastery}.</b> ${MASTERY[w.mastery]}</p>`:""}${w.fx?`<p class="fx">${esc(w.fx)}</p>`:""}<div class="abtns"><button type="button" class="p" data-c="hit" data-i="${i}">Attack ${sgn(numOf(w.atk)??0)}</button>${can?`<button type="button" data-c="dmg" data-i="${i}">${esc(w.dmg)}</button>`:w.dmg?`<span>${esc(w.dmg)}</span>`:""}${w.dmg2?`<button type="button" data-c="dmg" data-two="1" data-i="${i}">Two hands ${esc(w.dmg2)}</button>`:""}</div><output aria-live="polite"></output></div>`; };
function combatView(){
  const s=sheet(); s.weapons ??= [];
  return `<div class="sheet5 solo fightv"><div class="cL">
  ${vitals(`<div class="hurt"><input id="amt" data-num="u" inputmode="numeric" maxlength="4" placeholder="Amount" aria-label="HP amount" autocomplete="off"><button type="button" data-c="hurt">Damage</button><button type="button" data-c="heal">Heal</button></div>`, true)}
  ${part("attacks","Attacks",allWeapons().map(attack).join("") || `<p class="hint">Equip a weapon on the Items tab, or add one on the Character sheet, and it shows up here.</p>`)}
  </div><div class="cR">
  ${part("spell","Spellcasting",`<div class="spl"><label class="fl"><select data-s="spellAbi" aria-label="Spellcasting ability"><option value="">None</option>${ABI.map(([a,n])=>`<option value="${a}" ${s.spellAbi==a?"selected":""}>${n}</option>`).join("")}</select><span>Spellcasting ability</span></label>${fld("focus","Class focus")}${big(auto("dc","Spell save DC"),"Spell save DC")}${big(auto("spAtk","Spell attack bonus"),"Spell attack")}</div>`)}
  ${spellPart()}
  </div></div>`;
}
document.addEventListener("click", e => {
  const b=e.target.closest("[data-c]"); if(!b) return;
  const s=sheet(), {c,i}=b.dataset; if(c=="short") return; // js/rest.js
  if(c=="hurt" || c=="heal"){ const n=Math.abs(numOf($("#amt").value)||0); if(!n){ $("#amt").focus(); return; } changeHp(c=="heal"?n:-n); $("#amt").value=""; save(); return; }
  if(c=="slot"){ const {n,at}=b.dataset, u=(s.used ??= {}); u[n]=slotMax(n)-slotLeft(n)+(b.dataset.v=="1"?1:-1); recalc(); $(`[data-c="slot"][data-n="${n}"][data-at="${at}"]`)?.focus({preventScroll:true}); save(); return; }
  if(c=="long"){ // pun HP, svi slotovi i svi hit dice; temp HP i death saves se brišu
    if(!b.dataset.ok){ b.dataset.ok=1; b.textContent="Sure?"; setTimeout(()=>{ if(b.isConnected){ delete b.dataset.ok; b.textContent="Long rest"; } },3000); return; }
    const max=numOf(s.hpMax); if(max!==null) s.hp=String(max);
    s.used={}; s.hd=""; delete s.recovered; s.hpTemp=""; s.dOk=s.dBad=0; save(); render();
    $(".rested").textContent = max===null ? "Hit dice and spell slots restored. Fill in HP max to restore HP too." : "HP, hit dice and spell slots restored."; return; }
  if(c=="rest"){ s.used={}; recalc(); save(); return; }
  // napad: d20 + bonus; prirodna dvadesetica udvostruči kocke sljedeće štete tim oružjem
  const w=allWeapons()[i], row=b.closest(".atk"), out=row.querySelector("output"), hurts=[...row.querySelectorAll('[data-c="dmg"]')], dmgOf=x=>x.dataset.two ? w.dmg2 : w.dmg, label=x=>(x.dataset.crit?"Crit ":"")+(x.dataset.two?"Two hands ":"")+dmgOf(x);
  out.textContent="…";
  if(c=="hit"){
    const roll=d(20), bonus=numOf(w.atk)??0;
    throwDice([{sides:20,value:roll}], () => { if(!out.isConnected) return;
      out.innerHTML=`To hit: <b class="total">${roll+bonus}</b> <small>[${roll}] ${esc(flat(bonus))}${roll==20?" · natural 20":roll==1?" · natural 1":""}</small>`;
      hurts.forEach(x=>{ x.dataset.crit=roll==20?1:""; x.textContent=label(x); }); });
  } else {
    const crit=!!b.dataset.crit, text=crit ? dmgOf(b).replace(/(\d*)d(\d+)/gi,(_,n,k)=>(+n||1)*2+"d"+k) : dmgOf(b), r=rollDmg(text);
    hurts.forEach(x=>{ x.dataset.crit=""; x.textContent=label(x); });
    throwDice(r.dice, () => { if(out.isConnected) out.innerHTML=`${crit?"Critical damage":"Damage"}: <b class="total">${r.total}</b> <small>${esc(r.parts)}</small>`; });
  }
});
document.addEventListener("keydown", e => { if(e.key=="Enter" && e.target.id=="amt"){ e.preventDefault(); $('[data-c="hurt"]').click(); } });
