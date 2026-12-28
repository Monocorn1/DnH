// Items tab igrača: lista predmeta u D.sheet.items i novac
const items = () => sheet().items ??= [];
const qtyOf = x => Math.max(0, numOf(x.qty) ?? 1);
const lbOf = x => { const n=parseFloat(String(x.lb??"").replace(",",".")); return n>0 ? n : 0; };
const lb = n => String(Math.round(n*100)/100);
const itemRow = (x,i) => { const q=qtyOf(x), name=esc(x.name||"Item");
  return `<div class="item ${q?"":"none"}"><button type="button" class="witem" data-t2="edit" data-i="${i}" aria-label="Edit ${name}"><b>${name}</b><span class="wnum">${lbOf(x)?lb(lbOf(x)*q)+" lb":""}</span>${x.desc?`<small class="wfx">${esc(x.desc)}</small>`:""}</button>
  <div class="iact"><button type="button" class="chip" data-t2="eq" data-i="${i}" aria-pressed="${!!x.eq}">Equipped</button>${x.att?`<button type="button" class="chip" data-t2="on" data-i="${i}" aria-pressed="${!!x.on}">Attuned</button>`:""}
  <div class="qty"><button type="button" data-t2="less" data-i="${i}" aria-label="One less ${name}">−</button><b aria-label="Quantity">${q}</b><button type="button" data-t2="more" data-i="${i}" aria-label="One more ${name}">+</button></div></div></div>`; };
// nosivost po pravilima: Strength × 15
function itemsBody(){
  const l=items(), all=l.reduce((n,x)=>n+lbOf(x)*qtyOf(x),0), max=(numOf(sheet().str)??10)*15, on=l.filter(x=>x.on).length;
  return (l.length ? `<p class="totals"><span class="${all>max?"warn":""}">Weight ${lb(all)} / ${max} lb</span>${l.some(x=>x.att)?`<span class="${on>3?"warn":""}">Attuned ${on} / 3</span>`:""}</p>` : `<p class="hint">No items yet.</p>`)+l.map(itemRow).join("");
}
const drawItems = () => { $("#ilist").innerHTML=itemsBody(); };
const check = (x,k,label) => `<label class="chk"><input type="checkbox" name="${k}" ${x[k]?"checked":""}> ${label}</label>`;
// polja dijele igrač i DM-ov custom predmet; DM nema količinu ni equipped, ali ima vrstu
const itemFields = (x,dm) => wf(x,"name","Item",`placeholder="Rope, 50 ft"`)+(dm ? wf(x,"type","Kind and rarity",`placeholder="Weapon, rare"`) : wf({qty:x.qty??"1"},"qty","Quantity",`inputmode="numeric" maxlength="5" data-num="u"`))+wf(x,"lb","Weight of one (lb)",`inputmode="decimal" maxlength="7" placeholder="0"`)
    +`<label class="fl w-fx"><textarea name="desc" placeholder="What it does, where it came from…">${esc(x.desc||"")}</textarea><span>Description (optional)</span></label>`+gearFields(x)+(dm?"":check(x,"eq","Equipped"))+check(x,"att","Requires attunement");
const readItem = (n,f,dm) => { n.att=f.elements.att.checked; if(dm) return; n.qty=String(qtyOf(n)); n.eq=f.elements.eq.checked; if(!n.att) n.on=false; };
const itemBox = i => entryBox({list:items(), i, what:"item", after:drawItems, body:x=>itemFields(x), read:(n,f)=>readItem(n,f)});
const itemsView = () => `<div class="sheet5 solo">
  ${part("money","Currency",`<div class="coins">${["cp","sp","ep","gp","pp"].map(c=>big(inp(c,c.toUpperCase(),`${digits} placeholder="0"`),c.toUpperCase())).join("")}</div>`)}
  ${part("items","Items",`<div class="two first"><button type="button" class="p" data-t2="find">Find items</button><button type="button" data-t2="new">Custom item</button></div><div id="ilist">${itemsBody()}</div>`)}
  </div>`;
document.addEventListener("click", e => {
  const b=e.target.closest("[data-t2]"); if(!b) return;
  const {t2,i}=b.dataset, x=items()[i];
  if(t2=="find"){ findItems(); return; }
  if(t2=="new"){ itemBox(-1); return; }
  if(t2=="edit"){ itemBox(+i); return; }
  if(t2=="eq" || t2=="on") x[t2]=!x[t2]; else x.qty=String(Math.max(0, qtyOf(x)+(t2=="more"?1:-1)));
  drawItems(); $(`[data-t2="${t2}"][data-i="${i}"]`).focus({preventScroll:true}); save();
});
const ownItem = x => ({key:"hb-"+x.id, name:x.name, qty:"1", lb:x.lb||"", desc:[x.type,x.desc].filter(Boolean).join("\n"), eq:false, att:!!x.att, on:false, base:x.base||"", plus:x.plus||""});
const itemFull = async x => x.own ? ownItem(x.own) : fromOpen5e(await getJson(OPEN5E+x.key+"/",true));
const myItem = x => items().find(o=>o.key && x.key.endsWith("/"+o.key)) || oldCopy(items(),x.key.split("/")[1]);
const itemCard = (n,x) => cardFacts([["Kind",x.own ? "" : x.group.replace(/^Magic: /,"")],["Weight",lbOf(n) ? lb(lbOf(n))+" lb" : ""],["Attunement",n.att ? "Required" : ""]])+(n.desc ? `<p class="pre">${esc(n.desc)}</p>` : "<p>No description.</p>");
const ITEM_LISTS = [["","All items"],["items","Equipment"],["magicitems","Magic items"]];
const findItems = () => pickBox({title:"Find items", what:"items", site:"Open5e", value:[...ITEM_LISTS,...customFilter("items")].some(f=>f[0]===sheet().itemPick) ? sheet().itemPick : "", chose:v=>{ sheet().itemPick=v; save(); },
  card: async x => itemCard(await itemFull(x),x), more:(x,a)=>/^Have/.test(a) ? "Add another" : a, dropAsk:x=>{ const q=qtyOf(myItem(x)||{}); return q>1 ? `Remove all ${q}?` : "Sure?"; },
  drop: x => { const o=myItem(x); if(!o) return ""; items().splice(items().indexOf(o),1); save(); return `${o.name} removed.`; }, after:()=>{ drawItems(); save(); },
  credit:`2024 rules. Items from <a href="https://open5e.com" target="_blank" rel="noopener">Open5e</a>. SRD 5.2 content © Wizards of the Coast, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.`,
  filters:[...ITEM_LISTS,...customFilter("items")],
  none: customNone("items"),
  load: async v => { const own=(await customList("item")).map(x=>({key:"custom/hb-"+x.id, name:x.name, group:"Custom items", sub:x.type||"Custom", own:x}));
    return v=="custom" ? own : [...own, ...await itemLists(v?[v]:["items","magicitems"])]; },
  added: x => { const it=items().find(o=>o.key && x.key.endsWith("/"+o.key)); return it ? "Have "+qtyOf(it) : oldCopy(items(),x.key.split("/")[1]) ? "Update to 2024" : ""; },
  pick: async x => { const have=items().find(o=>o.key && x.key.endsWith("/"+o.key)); if(have){ have.qty=String(qtyOf(have)+1); save(); return `${have.name}: you now have ${have.qty}.`; }
    const n=await itemFull(x), old=oldCopy(items(),n.key);
    if(old){ Object.assign(old,{key:n.key, name:n.name, lb:n.lb, desc:n.desc, base:n.base, att:n.att, on:n.att && !!old.on}); save(); return `${n.name} updated to the 2024 rules.`; }
    items().push(n); save(); return `${n.name} added.`; }});
