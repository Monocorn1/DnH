// featovi na Character sheetu: lista u D.sheet.featList; polje "feats" je i dalje slobodan tekst
const FEAT_TYPES = ["Origin","General","Fighting Style","Epic Boon"];
const feats = () => sheet().featList ??= [];
const hasFeat = name => listOf(sheet().featList).some(f=>String(f.name||"").trim().toLowerCase()==name);
// oklop je obučen na tabu Items ili upisan rukom
const inArmor = () => !!armorOn() || (numOf(sheet().armor)??10)>10;
const featAc = () => hasFeat("defense") && inArmor() ? 1 : 0;
const featInit = () => hasFeat("alert") ? val("prof") : 0;
const featInfo = f => [f.type,f.pre].filter(Boolean).join(" · ");
const featRow = (f,i) => `<button type="button" class="witem" data-ft="edit" data-i="${i}" aria-label="Edit ${esc(f.name||"feat")}"><b>${esc(f.name||"Feat")}</b><span></span>${featInfo(f)?`<small>${esc(featInfo(f))}</small>`:""}${f.desc?`<small class="wfx">${esc(f.desc)}</small>`:""}</button>`;
const featList = () => listOf(sheet().featList).map(featRow).join("") || `<p class="hint">No feats yet.</p>`;
const drawFeats = () => { $("#flist").innerHTML=featList(); recalc(); };
const featPart = () => part("featlist","Feats",`<div class="two first"><button type="button" class="p" data-ft="find">Find feats</button><button type="button" data-ft="new">Custom feat</button></div><div id="flist">${featList()}</div>`);
const featBox = (i,then) => entryBox({list:feats(), i, what:"feat", after:()=>{ drawFeats(); then?.(); }, read:()=>{},
  body: f => wf(f,"name","Feat",`placeholder="Lucky"`)+`<label class="fl"><select name="type"><option value="">Other</option>${FEAT_TYPES.map(t=>`<option ${t==f.type?"selected":""}>${t}</option>`).join("")}</select><span>Type</span></label>`
    +wf(f,"pre","Prerequisite",`placeholder="Level 4+"`)+`<label class="fl w-fx"><textarea name="desc" class="tall" placeholder="What the feat does…">${esc(f.desc||"")}</textarea><span>Description</span></label>`});
// zapis s Open5e; feat bez "more than once" u opisu uzima se jednom
const fromFeat = f => ({key:f.key, name:f.name, type:f.type||"", pre:f.prerequisite||"", desc:plain([/^You gain the following benefits\.?$/.test(f.desc||"")?"":f.desc, ...(f.benefits||[]).map(b=>b.desc)].filter(Boolean).join("\n\n"))});
const featAgain = f => /this feat more than once/i.test(f.desc);
// šta lik još ne ispunjava; samo upozorenje, jer DM može dozvoliti
function featMissing(f){
  const out=[], lv=+(f.pre.match(/Level (\d+)/i)||[])[1], ab=f.pre.match(/((?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)(?:(?:, | or |, or )(?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma))*) (\d+)\+/i);
  if(lv>levelOf()) out.push("level "+lv); if(ab && !ABI.some(([a,n])=>ab[1].toLowerCase().includes(n.toLowerCase()) && (numOf(sheet()[a])??10)>=+ab[2])) out.push(ab[1]+" "+ab[2]);
  return out.join(" and ");
}
// level up sam zadaje vrstu feata; inače se pamti zadnji izbor lika
const myFeat = x => feats().findLast(f=>f.key==x.key);
const findFeats = (kind,then) => pickBox({title:"Find feats", what:"feats", site:"Open5e", value:kind ?? (FEAT_TYPES.includes(sheet().featPick) ? sheet().featPick : ""), chose:v=>{ if(kind===undefined){ sheet().featPick=v; save(); } },
  card: async x => { const f=x.feat, miss=featMissing(f); return cardFacts([["Type",f.type],["Prerequisite",f.pre||"None"]])+(miss && !myFeat(x) ? `<p><b>Your character doesn't have ${esc(miss)} yet.</b></p>` : "")+`<p class="pre">${esc(f.desc)}</p>`; },
  more: () => "Add again", drop: x => { const f=myFeat(x); if(!f) return ""; feats().splice(feats().indexOf(f),1); save(); return `${f.name} removed.`; }, after:()=>{ drawFeats(); save(); then?.(); },
  credit:`2024 rules. Feats from <a href="https://open5e.com" target="_blank" rel="noopener">Open5e</a>. SRD 5.2 content © Wizards of the Coast, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.`,
  filters:[["","All feats"],...FEAT_TYPES.map(t=>[t,t])],
  top: () => `<p class="hint">These are the free rules. Add other feats from your book with Custom feat.</p>`,
  load: async v => (await getJson(`${OPEN5E}feats/?${new URLSearchParams({document__key__in:RULES,limit:200})}`,true)).results.map(fromFeat).filter(f=>!v || f.type==v)
    .sort((a,b)=>FEAT_TYPES.indexOf(a.type)-FEAT_TYPES.indexOf(b.type) || a.name.localeCompare(b.name)).map(f=>({key:f.key, name:f.name, group:f.type||"Other", sub:f.pre||"No prerequisite", feat:f})),
  added: x => { const n=feats().filter(f=>f.key==x.key).length; return n && (featAgain(x.feat) ? "Have "+n : true); },
  pick: async x => { const miss=featMissing(x.feat); feats().push({...x.feat}); save(); return `${x.name} added.`+(miss ? ` Your character doesn't have ${miss} yet, so check with your DM.` : ""); }});
document.addEventListener("click", e => { const b=e.target.closest("[data-ft]"); if(!b) return; b.dataset.ft=="find" ? findFeats() : featBox(b.dataset.ft=="edit" ? +b.dataset.i : -1); });
