// oprema na sheetu: oružja, oklop i štit koji su na tabu Items označeni kao Equipped
// oružja iz SRD 5.2: [kocke, vrsta štete, s jednostavno ili m martial + f finesse, l light, r reach, t thrown, a ammunition, mastery, domet, versatile]
const BASE_WEAPONS = {"Club":["1d4","Bludgeoning","sl","Slow","",""], "Dagger":["1d4","Piercing","sflt","Nick","20/60",""], "Dart":["1d4","Piercing","sft","Vex","20/60",""],
  "Greatclub":["1d8","Bludgeoning","s","Push","",""], "Handaxe":["1d6","Slashing","slt","Vex","20/60",""], "Javelin":["1d6","Piercing","st","Slow","30/120",""],
  "Light Crossbow":["1d8","Piercing","sa","Slow","80/320",""], "Light Hammer":["1d4","Bludgeoning","slt","Nick","20/60",""], "Mace":["1d6","Bludgeoning","s","Sap","",""],
  "Quarterstaff":["1d6","Bludgeoning","s","Topple","","1d8"], "Shortbow":["1d6","Piercing","sa","Vex","80/320",""], "Sickle":["1d4","Slashing","sl","Nick","",""],
  "Sling":["1d4","Bludgeoning","sa","Slow","30/120",""], "Spear":["1d6","Piercing","st","Sap","20/60","1d8"], "Battleaxe":["1d8","Slashing","m","Topple","","1d10"],
  "Blowgun":["1","Piercing","ma","Vex","25/100",""], "Flail":["1d8","Bludgeoning","m","Sap","",""], "Glaive":["1d10","Slashing","mr","Graze","",""],
  "Greataxe":["1d12","Slashing","m","Cleave","",""], "Greatsword":["2d6","Slashing","m","Graze","",""], "Halberd":["1d10","Slashing","mr","Cleave","",""],
  "Hand Crossbow":["1d6","Piercing","mla","Vex","30/120",""], "Heavy Crossbow":["1d10","Piercing","ma","Push","100/400",""], "Lance":["1d10","Piercing","mr","Topple","",""],
  "Longbow":["1d8","Piercing","ma","Slow","150/600",""], "Longsword":["1d8","Slashing","m","Sap","","1d10"], "Maul":["2d6","Bludgeoning","m","Topple","",""],
  "Morningstar":["1d8","Piercing","m","Sap","",""], "Musket":["1d12","Piercing","ma","Slow","40/120",""], "Pike":["1d10","Piercing","mr","Push","",""],
  "Pistol":["1d10","Piercing","ma","Vex","30/90",""], "Rapier":["1d8","Piercing","mf","Vex","",""], "Scimitar":["1d6","Slashing","mfl","Nick","",""],
  "Shortsword":["1d6","Piercing","mfl","Vex","",""], "Trident":["1d8","Piercing","mt","Topple","20/60","1d10"], "War Pick":["1d8","Piercing","m","Sap","","1d10"],
  "Warhammer":["1d8","Bludgeoning","m","Push","","1d10"], "Whip":["1d4","Slashing","mfr","Slow","",""]};
// oklopi: [AC, najviše Dex, smeta Stealthu, potreban Str]
const BASE_ARMOR = {"Breastplate":[14,2,0,0], "Chain Mail":[16,0,1,13], "Chain Shirt":[13,2,0,0], "Half Plate Armor":[15,2,1,0], "Hide Armor":[12,2,0,0], "Leather Armor":[11,99,0,0], "Padded Armor":[11,99,1,0], "Plate Armor":[18,0,1,15], "Ring Mail":[14,0,1,0], "Scale Mail":[14,2,1,0], "Splint Armor":[17,0,1,15], "Studded Leather Armor":[12,99,0,0]};
const MARTIAL = {barbarian:"m", fighter:"m", paladin:"m", ranger:"m", rogue:"[fl]", monk:"l"}; // koja martial oružja klasa zna
const HAS_MASTERY = /barbarian|fighter|paladin|ranger|rogue/;
const word = t => new RegExp(`\\b${t}\\b`,"i");
const ARMOR_WORDS = [["Studded Leather Armor",/\bstudded leather\b/i],["Half Plate Armor",/\bhalf[- ]plate\b/i],["Chain Shirt",/\b(chain shirt|elven chain$)/i],...["Breastplate","Chain Mail","Ring Mail","Scale Mail"].map(n=>[n,word(n)]),
  ["Plate Armor",/\bplate (armor|mail)\b|\bdwarven plate\b|\(plate\)|^plate\b|^armor of invulnerability\b/i],...["Leather","Hide","Padded","Splint"].map(n=>[n+" Armor",new RegExp(`\\b${n} armor\\b|\\(${n}\\)|^${n}( \\(?\\+\\d\\)?)?$`,"i")])];
const WEAPON_WORDS = Object.keys(BASE_WEAPONS).sort((a,b)=>b.length-a.length).map(n=>[n,n=="Warhammer" ? /\bwarhammer\b|\bdwarven thrower\b/i : word(n)]);
const NOT_GEAR = /\b(arrows|bolts|bullets|needles|darts of|ammunition|quiver|case|oil|potion|scroll|sheath|scabbard|manual|figurine|token)\b/i;
// na čemu se predmet zasniva: izabrano u predmetu, ili prepoznato po imenu ("Crossbow, Light" je Light Crossbow)
function baseOf(x){
  if(x.base) return x.base=="-" ? "" : x.base;
  const name=String(x.name||"").trim().replace(/^([^,(]+), ([A-Za-z]+)/,"$2 $1"); if(NOT_GEAR.test(name)) return "";
  const hit=l=>l.find(([,r])=>r.test(name))?.[0];
  return hit(ARMOR_WORDS) || (/\bshield\b/i.test(name) ? "Shield" : hit(WEAPON_WORDS)) || "";
}
// magični bonus važi tek kad je predmet attuned, ako to traži
function plusOf(x,armor){
  if(x.att && !x.on) return 0; if(has_(x.plus)) return +x.plus;
  const t=String(x.desc||""), m=String(x.name||"").match(/\+([123])\b/) || t.match(armor ? /\+([123]) bonus to (?:Armor Class|AC)\b(?! against)/i : /\+([123]) bonus to (?:the )?attack (?:rolls )?and damage rolls/i);
  return m ? +m[1] : 0;
}
const has_ = v => v!==undefined && v!==null && v!=="";
const worn = () => listOf(sheet().items).map((x,i)=>({x,i,base:x.eq && qtyOf(x)>0 ? baseOf(x) : ""})).filter(g=>g.base);
// najbolji nošeni oklop i štit; pravila dozvoljavaju po jedan
const best = l => l.reduce((a,b)=>!a || b.ac>a.ac ? b : a, null);
const armorOn = () => best(worn().filter(g=>BASE_ARMOR[g.base]).map(g=>{ const [ac,dex,loud,str]=BASE_ARMOR[g.base], base=ac+plusOf(g.x,true); return {name:g.x.name, base, dex, loud, str, ac:base+(dex ? Math.min(dex,abiMod("dex")) : 0)}; }));
const shieldOn = () => best(worn().filter(g=>g.base=="Shield").map(g=>({name:g.x.name, ac:2+plusOf(g.x,true)})));
AUTO.armor = () => [armorOn()?.base ?? 10, 0];
AUTO.shield = () => [shieldOn()?.ac ?? 0, 0];
AUTO.acDex = () => { const a=armorOn(), m=abiMod("dex"); return [a ? a.dex ? Math.min(a.dex,m) : 0 : m, 1]; };
function acNote(){
  const s=sheet(), a=armorOn(), sh=shieldOn(), out=featAc() ? ["Includes +1 from the Defense feat."] : []; if(!a && !sh) return out[0] || "Equip armor or a shield on the Items tab and it counts here by itself.";
  out.push("Equipped: "+[a?.name,sh?.name].filter(Boolean).join(" and ")+".");
  const typed=[a&&numOf(s.armor)!==null&&"Armor",sh&&numOf(s.shield)!==null&&"Shield",numOf(s.acDex)!==null&&"Dex mod",numOf(s.ac)!==null&&"Armor class at the top"].filter(Boolean);
  if(typed.length) out.push(`You typed your own number in ${typed.join(", ")}. Clear it to use your equipment.`);
  if(a?.loud) out.push("Disadvantage on Stealth checks."); if(a?.str && (numOf(s.str)??10)<a.str) out.push(`Needs Strength ${a.str}, so your Speed is 10 ft lower.`);
  return out.join(" ");
}
const modText = n => n ? (n<0?"-":"+")+Math.abs(n) : "";
// oružje iz predmeta u oblik koji koriste sheet i Combat; x.w su igračeve izmjene
function gearWeapon({x,i,base}){
  const [dice,type,f,mastery,range,two]=BASE_WEAPONS[base], w=x.w||{}, cls=String(sheet().cls||"").toLowerCase(), simple=f[0]=="s", is=c=>f.slice(1).includes(c);
  const either=is("f") || (cls=="monk" && !is("a") && (simple||is("l"))), abi=w.abi || (either ? abiMod("dex")>abiMod("str")?"dex":"str" : is("a")||range&&!is("t") ? "dex" : "str");
  const known=w.prof ? w.prof=="yes" : simple || Object.entries(MARTIAL).some(([c,r])=>c==cls && new RegExp(r).test(f)), plus=plusOf(x), m=abiMod(abi), aim=(is("a")||base=="Dart") && hasFeat("archery") ? 2 : 0;
  const hurt=d=>/d/.test(d) ? d+modText(m+plus) : String(Math.max(0,+d+m+plus));
  return {name:x.name, type, range:is("a") ? range+" ft" : (is("r")?"10 ft":"5 ft")+(range?`, thrown ${range} ft`:""), atk:w.atk || sgn(m+plus+aim+(known?val("prof"):0)).replace("−","-"), dmg:w.dmg || hurt(dice), dmg2:two && !w.dmg ? hurt(two) : "",
    mastery:w.mastery=="-" ? "" : w.mastery || (HAS_MASTERY.test(cls) ? mastery : ""), fx:w.fx||"", gear:i, known, abi, own:mastery};
}
// ručno upisana oružja, pa ona iz opreme; isto ime se ne ponavlja
function allWeapons(){
  const mine=listOf(sheet().weapons), names=new Set(mine.map(w=>String(w.name||"").trim().toLowerCase()));
  return [...mine, ...worn().filter(g=>BASE_WEAPONS[g.base] && !names.has(String(g.x.name).trim().toLowerCase())).map(gearWeapon)];
}
function gearBox(i){
  const x=items()[i], w=x.w||{}, now=gearWeapon({x:{...x,w:{}},i,base:baseOf(x)}), opt=(l,v)=>l.map(([k,t])=>`<option value="${k}" ${k==(v||"")?"selected":""}>${t}</option>`).join(""), pick=(k,label,l)=>`<label class="fl"><select name="${k}">${opt(l,w[k])}</select><span>${label}</span></label>`;
  entryBox({list:[{...w,name:x.name}], i:0, what:x.name, keepIt:true, after:()=>{ $("#wlist").innerHTML=wlist(); },
    body: () => `<p class="hint w-fx">From your equipped items. Empty fields are worked out from your sheet.</p>`+wf(w,"atk","Atk bonus",`placeholder="${now.atk}"`)+wf(w,"dmg","Damage",`placeholder="${now.dmg}"`)
      +pick("abi","Ability",[["",`Automatic (${now.abi.toUpperCase()})`],...ABI])+pick("prof","Proficient",[["",`Automatic (${now.known?"yes":"no"})`],["yes","Yes"],["no","No"]])
      +pick("mastery","Mastery",[["",`Automatic (${now.mastery||"none"})`],["-","None"],...Object.keys(MASTERY).map(m=>[m,m])])+`<label class="fl w-fx"><textarea name="fx" placeholder="On a hit, the target…">${esc(w.fx||"")}</textarea><span>Special effect (optional)</span></label>`,
    read: n => { const o={}; for(const k of ["atk","dmg","abi","prof","mastery","fx"]) if(n[k]) o[k]=n[k]; x.w=o; }});
}
// izbor u prozoru predmeta: šta je predmet kad se nosi
const gearFields = x => { const o=(v,t,now)=>`<option value="${v}" ${v==(now??"")?"selected":""}>${t}</option>`, l=g=>g.map(n=>o(n,n,x.base)).join("");
  return `<label class="fl"><select name="base">${o("","Detect from the name",x.base)}${o("-","Not armor or a weapon",x.base)}<optgroup label="Armor">${l([...Object.keys(BASE_ARMOR),"Shield"])}</optgroup><optgroup label="Weapons">${l(Object.keys(BASE_WEAPONS))}</optgroup></select><span>Counts as, when equipped</span></label>
   <label class="fl"><select name="plus">${o("","Detect from the text",x.plus)}${["0","1","2","3"].map(n=>o(n,"+"+n,x.plus)).join("")}</select><span>Magic bonus</span></label>`; };
