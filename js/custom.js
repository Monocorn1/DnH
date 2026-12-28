// DM-ovi custom predmeti i čarolije; svaka kampanja ima svoje, a igrači ih nalaze u Find items i Find spells
// na nalogu su u tabeli homebrew, bez naloga u D.custom; zapis: {id, kind:"item"|"spell", ...polja}
let brew=null;
const brewList = () => CLOUD ? brew||[] : (D.custom ??= []);
const fromRow = r => ({...r.data, id:r.id, kind:r.kind});
const toRow = (x,campaign_id) => { const {id,kind,...data}=x; return {campaign_id, kind, data}; };
async function loadBrew(){
  const here=camp; if(!CLOUD || !here) return;
  const {data,error}=await sb.from("homebrew").select("id,kind,data").eq("campaign_id",here.id).order("created_at"); if(camp!==here) return;
  if(error) say("Couldn't load your custom items and spells: "+await netWords(error.message)); else { const now=data.map(fromRow), same=brew && JSON.stringify(now)==JSON.stringify(brew); brew=now; if(same) return; } // otvoreni zapis se ne zatvara bez razloga
  if(tab=="Compendium" && !$("dialog[open]")) cxDraw();
}
document.addEventListener("click", e => { if(e.target.closest('nav [data-t="Compendium"]')) loadBrew(); });
// n: novi ili izmijenjeni zapis, null briše; greška ostavlja prozor otvoren
async function storeBrew(n,old){
  if(!CLOUD){ const l=brewList(); if(!n) l.splice(l.findIndex(x=>x.id==old.id),1); else if(old) l[l.findIndex(x=>x.id==old.id)]=n; else l.push({...n, id:"c"+Date.now().toString(36)+d(1e6)}); return; }
  const t=sb.from("homebrew");
  if(!n){ okay(await t.delete().eq("id",old.id)); brew=brew.filter(x=>x.id!=old.id); }
  else if(old){ okay(await t.update({data:toRow(n).data}).eq("id",old.id)); brew=brew.map(x=>x.id==old.id ? n : x); }
  else (brew ??= []).push(fromRow(okay(await t.insert(toRow(n,camp.id)).select("id,kind,data").single())));
}
function brewBox(kind,old){
  const list=old ? [old] : [];
  entryBox({list, i:old?0:-1, what:"custom "+kind, go:"Add "+kind, store:storeBrew, after:()=>{ if(!old){ cx.kind="custom"; cx.q=""; render(); } else cxDraw(); },
    body: x => kind=="item" ? itemFields(x,true) : spellFields(x,true),
    read: (n,f) => { n.kind=kind; kind=="item" ? readItem(n,f,true) : (delete n.dice, readSpell(n,f,true)); }});
}
const brewRow = x => ({id:"custom/"+x.id, kind:x.kind=="item"?"items":"spells", custom:true, name:x.name, n:+x.level||0, group:x.kind=="item"?"Custom items":"Custom spells", sub:x.kind=="item" ? x.type||"" : LEVELS[+x.level||0].replace("Cantrips","Cantrip")});
const brewRows = kinds => brewList().filter(x=>cx.kind!="spells" || !cx.cls || !x.cls?.length || x.cls.includes(cx.cls)).map(brewRow).filter(x=>kinds.includes(x.kind)).sort((a,b)=>(a.kind>b.kind)-(a.kind<b.kind) || a.n-b.n || a.name.localeCompare(b.name));
const brewDetail = id => { const x=brewList().find(o=>o.id==id); if(!x) return "<p>This entry was deleted.</p>";
  const facts=x.kind=="item" ? [["Kind",x.type],["Counts as",x.base && x.base!="-" ? x.base+(+x.plus?" +"+x.plus:"") : ""],["Weight",lbOf(x) ? lb(lbOf(x))+" lb" : ""],["Attunement",x.att ? "Required" : ""]]
    : [["School",x.school],["Casting time",x.time],["Range",x.range],["Duration",x.dur],["Components",x.comp],["Damage",[x.dmg,x.dtype].filter(Boolean).join(" ")],["Extra per higher slot",x.up ? "+"+x.up : ""],["Classes",(x.cls||[]).map(capital).join(", ")],["Saving throw",x.save],["Attack roll",x.hit?"Yes":""],["Concentration",x.conc?"Yes":""],["Ritual",x.ritual?"Yes":""]];
  return cxFacts(facts)+(x.desc?`<p>${esc(x.desc)}</p>`:"")+(x.higher?`<p><b>${higherName(x.level)}.</b> ${esc(x.higher)}</p>`:"")+`<div class="cxacts"><button type="button" data-brew="edit" data-id="${esc(x.id)}">Edit</button>${camps.length>1?`<button type="button" data-brew="copy" data-id="${esc(x.id)}">Copy to campaign</button>`:""}</div>`; };
const brewTop = () => `<div class="cxnew"><button type="button" class="p" data-brew="item">New item</button><button type="button" class="p" data-brew="spell">New spell</button></div>
  <p class="hint">${CLOUD ? `Players in <b>${esc(camp.name)}</b> find these in Find items and Find spells, under Custom.` : "Saved in this browser with the campaign. Players see them only when you use accounts."}</p>`;
document.addEventListener("click", e => { const b=e.target.closest("[data-brew]"); if(!b) return; const {brew:what,id}=b.dataset, x=brewList().find(o=>o.id==id);
  if(what=="item" || what=="spell") brewBox(what); else if(x && what=="edit") brewBox(x.kind,x); else if(x) copyTo("custom",structuredClone(x)); });
