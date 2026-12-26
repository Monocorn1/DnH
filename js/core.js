const linkParams = new URLSearchParams(location.hash.slice(1));
const recovery = linkParams.get("type")=="recovery", linkError = linkParams.get("error_description");
const sb = URL_ && KEY ? supabase.createClient(URL_, KEY) : null;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const blank = () => ({npcFolders:[], noteFolders:[], folders:[], notes:[], sessions:[], pcs:[], npcs:[], monsters:[], enc:[], turn:0, round:1, fight:null});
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

async function write(){
  clearTimeout(timer); timer = null;
  try{
    if(sb){ const {error} = await sb.from("user_data").upsert({user_id:user.id, data:D}); if(error) throw error; }
    else localStorage.setItem("dmsto", JSON.stringify(D));
    $("#st").textContent = ""; // poruka se vidi samo kad čuvanje ne uspije
  }catch(e){ $("#st").textContent = "Not saved: " + e.message; }
}
function save(){ clearTimeout(timer); timer = setTimeout(write, 700); }
// ne čekaj odgodu ako se stranica zatvara ili ide u pozadinu
addEventListener("pagehide", () => { if(timer) write(); });
document.addEventListener("visibilitychange", () => { if(document.hidden && timer) write(); });

async function open_(u){
  user = u; D = blank();
  try{
    if(sb){
      const {data,error} = await sb.from("user_data").select("data").maybeSingle();
      if(error) throw error;
      Object.assign(D, data?.data);
    } else Object.assign(D, JSON.parse(localStorage.getItem("dmsto")));
  }catch(e){ $("#msg").textContent = "Loading failed: " + e.message + ". Refresh the page."; return; }
  D.fight ??= D.enc.length>0 && (D.turn>0 || D.round>1); // borba započeta u starijoj verziji
  const old = D.notes.filter(n=>n.bb);
  if(old.length){ old.forEach(n => D.npcs.push({name:n.name, notes:n.notes, folder:"bb-"+n.bb})); D.notes = D.notes.filter(n=>!n.bb); save(); }
  $("#auth").hidden = true; $("#app").hidden = false; $("#msg").textContent = ""; render();
}

