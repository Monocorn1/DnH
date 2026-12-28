// saigrači: likovi iz iste kampanje, za @ linkove. Server daje samo ime, klasu, species i level (campaign_party).
// bez naloga su to ostali likovi iz ovog browsera
let mates=[], matesBusy=null;
const mateList = () => CLOUD ? mates : (D.chars||[]).filter(c=>c!==cur).map(c=>({owner_id:"", id:c.id, name:c.sheet.name, cls:c.sheet.cls, species:c.sheet.race, level:c.sheet.level}));
const mateKey = m => m.owner_id+"/"+m.id;
heroes = () => mateList().map(m=>({name:m.name||"", attr:`href="#" data-mate="${esc(mateKey(m))}"`}));
async function loadMates(){
  const c=cur; if(!CLOUD || !user || !c?.camp || matesBusy===c) return; matesBusy=c;
  try{ const l=okay(await sb.rpc("campaign_party",{campaign:c.camp})); if(cur===c){ mates=l.filter(m=>!(m.owner_id==user.id && m.id==c.id)); repaint(); } }
  catch{} // server bez nadogradnje 0.0.6 ili bez interneta: ostaju samo NPC-evi
  finally{ if(matesBusy===c) matesBusy=null; }
}
document.addEventListener("click", e => {
  if(e.target.closest('nav [data-t="Notes"],nav [data-t="NPCs"]')) loadMates();
  const a=e.target.closest("[data-mate]"), m=a && mateList().find(x=>mateKey(x)==a.dataset.mate); if(!m) return;
  const box=document.createElement("dialog"); box.className="ask mate"; box.setAttribute("aria-label","Party member");
  box.innerHTML=`<span class="chface" aria-hidden="true">${esc(m.name.trim().slice(0,1).toUpperCase())}</span><h2>${esc(m.name)}</h2><p>${[`Level ${m.level||1}`,m.species,m.cls].filter(Boolean).map(esc).join(" ")}</p><div class="row end"><button type="button" class="p">Close</button></div>`;
  const close=()=>{ box.close(); box.remove(); };
  box.addEventListener("click", x=>{ if(x.target.closest("button")) close(); });
  box.addEventListener("cancel", x=>{ x.preventDefault(); close(); });
  box.addEventListener("keydown", x=>{ x.stopPropagation(); if(x.key=="Escape"){ x.preventDefault(); close(); } });
  document.body.append(box); box.showModal();
});
