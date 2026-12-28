// privatni link: #join=... nosi adresu servera, javni ključ i (za igrača) invite kod
const SERVER_RE = /^https:\/\/[a-z0-9-]+\.supabase\.co$/, KEY_RE = /^(sb_publishable_[\w-]+|eyJ[\w-]+\.[\w-]+\.[\w-]+)$/;
const PLAYER_PAGE = document.documentElement.dataset.app=="player";
const packLink = o => btoa(JSON.stringify(o)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
function readLink(text){
  const m=String(text||"").match(/#join=([\w-]+)/); if(!m) return null;
  try{ const o=JSON.parse(atob(m[1].replace(/-/g,"+").replace(/_/g,"/"))); return SERVER_RE.test(o.u) && KEY_RE.test(o.k) ? {u:o.u, k:o.k, i:/^\w{8,64}$/.test(o.i||"") ? o.i : "", dm:!!o.dm, app:!!o.a} : null; }catch{ return null; }
}
const stash = (k,v) => { try{ if(v===undefined) return localStorage.getItem(k); v===null ? localStorage.removeItem(k) : localStorage.setItem(k,v); }catch{} return null; };
let server=null; try{ const o=JSON.parse(stash("dmsto-server")); if(o && SERVER_RE.test(o.u) && KEY_RE.test(o.k)) server=o; }catch{}
let badLink=false;
if(location.hash.startsWith("#join=")){
  const l=readLink(location.hash); badLink=!l;
  if(l && l.dm==PLAYER_PAGE) location.replace((PLAYER_PAGE?"index.html":"player.html")+location.hash); // link za drugu stranicu
  else { history.replaceState(null,"",location.pathname+location.search); // adresa ostaje čista
    if(l && (!server || server.u==l.u || confirm("This link connects the app to a different server than before. Continue?"))){ const known=l.app && server; server={u:l.u,k:l.k}; stash("dmsto-server",JSON.stringify(server)); if(!known) stash("dmsto-offline",null); /* ikona na iPhoneu nosi link pri svakom otvaranju */ if(l.i) stash("dmsto-invite",l.i); } }
}
addEventListener("hashchange", () => { if(location.hash.startsWith("#join=")) location.reload(); }); // link otvoren u već otvorenoj stranici
const linkParams = new URLSearchParams(location.hash.slice(1));
const recovery = linkParams.get("type")=="recovery", linkError = linkParams.get("error_description");
// s nalozima, ili sve samo u ovom browseru: bez linka, ili kad neko izabere rad bez naloga
const HAS_SERVER = !!server;
const CLOUD = HAS_SERVER && location.hash!="#offline" && stash("dmsto-offline")!="1";
let sb = null; // biblioteka se učitava tek kad treba
const loadServer = () => new Promise((ok,no) => { const s=document.createElement("script"); s.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js"; s.onload=()=>{ sb=supabase.createClient(server.u,server.k); ok(); }; s.onerror=no; document.head.append(s); });
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const blank = () => ({npcFolders:[], noteFolders:[], folders:[], notes:[], sessions:[], pcs:[], npcs:[], monsters:[], enc:[], turn:0, round:1, fight:null});
// stranica za igrače čuva podatke odvojeno od DM-a
const PLAYER = document.documentElement.dataset.app=="player", STORE = PLAYER ? "dmsto-player" : "dmsto";
let D = blank(), user = null, tab = "Sessions", timer = null;
const d = n => 1 + Math.floor(Math.random()*n);
// iz teksta kao "1d6+2 piercing + 1d4 fire" vadi kocke i bonuse; null ako nema šta baciti
function rollDmg(text){
  const str=String(text||""), terms=[...str.matchAll(/([+-])?\s*(\d*)d(\d+)|([+-])\s*(\d+)(?!\s*d|\d)/gi)];
  if(!terms.some(t=>t[3])) return /^\s*\d+\s*$/.test(str) ? {dice:[], total:+str, parts:str.trim()} : null;
  let total=0; const dice=[]; const parts=terms.map(t=>{
    const sign=(t[1]||t[4])=="-" ? -1 : 1;
    if(!t[3]){ total+=sign*t[5]; return (sign<0?"- ":"+ ")+t[5]; }
    const r=Array.from({length:Math.min(+t[2]||1,100)},()=>d(+t[3]));
    total+=sign*r.reduce((a,b)=>a+b,0);
    r.forEach(value=>dice.push({sides:+t[3], value}));
    return (sign<0?"- ":"+ ")+"["+r.join(", ")+"]";
  });
  return {dice, total:Math.max(0,total), parts:parts.join(" ").replace(/^\+ /,"")};
}

let pack = () => D; // šta se čuva; igračeva stranica čuva listu likova
const okay = r => { if(r.error) throw r.error; return r.data; };
// čitanje vraća null dok nalog još nema podataka; igračeva stranica ima svoje čitanje i pisanje
let cloudRead = async () => okay(await sb.from("user_data").select("data").eq("user_id",user.id).maybeSingle())?.data ?? null;
let cloudWrite = async () => { okay(await sb.from("user_data").upsert({user_id:user.id, data:pack()})); };
let storeKey = () => STORE; // DM bez naloga: svaka kampanja ima svoj ključ
let writing = Promise.resolve(true);
// jedno pisanje za drugim, da starije ne pregazi novije; vraća da li je uspjelo
function write(){
  clearTimeout(timer); timer = null;
  return writing = writing.then(async () => {
    try{
      if(CLOUD) await cloudWrite(); else localStorage.setItem(storeKey(), JSON.stringify(pack()));
      $("#st").textContent = ""; return true; // poruka se vidi samo kad čuvanje ne uspije
    }catch(e){ $("#st").textContent = "Not saved: " + e.message + (CLOUD ? ". Trying again…" : ""); if(CLOUD) timer ??= setTimeout(write, 6000); return false; }
  });
}
function save(){ clearTimeout(timer); timer = setTimeout(write, 700); }
// ne čekaj odgodu ako se stranica zatvara ili ide u pozadinu
addEventListener("pagehide", () => { if(timer) write(); });
document.addEventListener("visibilitychange", () => { if(document.hidden && timer) write(); });

let onLoad = () => {};
const readLocal = () => { try{ return JSON.parse(localStorage.getItem(STORE)); }catch{ return null; } };
const hasStuff = x => !!x && (["notes","sessions","pcs","localParty","npcs","monsters","enc","chars","custom"].some(k=>x[k]?.length) || !!x.sheet?.name);
// prva prijava: ono što je već u ovom browseru može preći na nalog
const askMove = () => new Promise(done => {
  const box=document.createElement("dialog"); box.className="ask"; box.setAttribute("aria-label","Move your data");
  box.innerHTML=`<p><b>Move your data to this account?</b><br>This browser already has ${PLAYER?"characters":"a campaign"} saved from before. The copy in this browser stays.</p><div class="row end"><button type="button" class="p" value="yes">Move it</button><button type="button" value="no">Start empty</button></div>`;
  box.addEventListener("click", e=>{ const b=e.target.closest("button"); if(!b) return; box.close(); box.remove(); done(b.value=="yes"); });
  box.addEventListener("keydown", e=>{ e.stopPropagation(); if(e.key=="Escape") e.preventDefault(); });
  box.addEventListener("cancel", e=>{ e.preventDefault(); e.stopPropagation(); });
  document.body.append(box); box.showModal();
});
let mayMove = true; // DM-ove kampanje prelaze na nalog u js/campaigns.js
// vraća da li je učitavanje uspjelo
async function open_(u){
  user = u; D = blank();
  try{
    if(CLOUD){
      let got = await cloudRead(); const local = got || !mayMove ? null : readLocal();
      if(hasStuff(local) && await askMove()) got = local;
      Object.assign(D, got); if(local) save();
    } else Object.assign(D, JSON.parse(localStorage.getItem(storeKey())));
  }catch(e){ $("#msg").textContent = "Loading failed: " + e.message + ". Refresh the page."; return false; }
  D.fight ??= D.enc.length>0 && (D.turn>0 || D.round>1); // borba započeta u starijoj verziji
  const old = D.notes.filter(n=>n.bb);
  if(old.length){ old.forEach(n => D.npcs.push({name:n.name, notes:n.notes, folder:"bb-"+n.bb})); D.notes = D.notes.filter(n=>!n.bb); save(); }
  if($("#auth")) $("#auth").hidden = true; $("#app").hidden = false; $("#msg").textContent = ""; onLoad(); render(); return true;
}
let begin = u => open_(u); // šta slijedi poslije prijave

