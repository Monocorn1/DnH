// prijava na obje stranice; ulogu i odobrenje uvijek određuje baza
let isAdmin=false, people=null, waitTimer=null;
// browser za prekinutu vezu javi samo "NetworkError" ili "Failed to fetch"
const netWords = async m => { if(!/networkerror|failed to fetch|load failed|fetch/i.test(m)) return m; await new Promise(r=>setTimeout(r,60));
  return blockedNet ? `This preview blocks the connection to your accounts. Download the file and open ${PLAYER?"player":"index"}.html in your browser.` : "Couldn't reach the server. Check your internet, or whether an ad blocker or firewall blocks supabase.co, then try again."; };
const OTHER = PLAYER ? "index.html" : "player.html";
const say = t => { $("#msg").textContent=t; };
const showOnly = id => { ["auth","pending","newpass"].forEach(x => $("#"+x).hidden = x!=id); $("#offline").hidden = id!="auth"; };
const setOffline = on => { stash("dmsto-offline", on ? "1" : null); location.hash = on ? "offline" : ""; location.reload(); };
const invite = () => stash("dmsto-invite") || "";
// zalijepljen link, za one koji aplikaciju koriste iz fajla
function askLink(){
  const box=document.createElement("dialog"); box.className="wbox"; box.setAttribute("aria-label","Connect with a link");
  box.innerHTML=`<form><h2>Connect with a link</h2><label class="fl"><textarea name="t" placeholder="https://…#join=…"></textarea><span>Paste your private link</span></label>${PLAYER?"":`<details><summary>I'm a DM with my own Supabase project</summary><label class="fl"><input name="u" placeholder="https://….supabase.co" autocomplete="off"><span>Project URL</span></label><label class="fl"><input name="k" placeholder="sb_publishable_…" autocomplete="off"><span>Publishable key, never the secret one</span></label></details>`}<p role="status"></p><div class="wend"><button type="button">Cancel</button><button class="p">Connect</button></div></form>`;
  const close=()=>{ box.close(); box.remove(); };
  box.addEventListener("submit", e=>{ e.preventDefault(); const f=box.firstChild.elements, own=f.u?.value.trim() && {u:f.u.value.trim().replace(/\/+$/,""),k:f.k.value.trim(),dm:1}, l=readLink(own ? "#join="+packLink(own) : f.t.value); if(!l){ box.querySelector("p").textContent=own ? "Check the project URL and the publishable key." : "That link isn't complete. Copy all of it and try again."; return; }
    const hash="#join="+packLink({u:l.u,k:l.k,...(l.i&&{i:l.i}),...(l.dm&&{dm:1})}); if(l.dm==PLAYER) location.href=OTHER+hash; else { location.hash=hash; location.reload(); } });
  box.addEventListener("click", e=>{ if(e.target.closest("button[type=button]")) close(); }); box.addEventListener("cancel", e=>{ e.preventDefault(); close(); }); box.addEventListener("keydown", e=>e.stopPropagation());
  document.body.append(box); box.showModal();
}
$("#gooff").onclick = () => setOffline(true);
async function enter(u, fresh){
  clearTimeout(waitTimer);
  const {data,error}=await sb.from("profiles").select("approved,denied,is_admin").eq("id",u.id).maybeSingle();
  if(error){ say("Couldn't check your account. "+await netWords(error.message)); showOnly("auth"); return; }
  if(!!data?.is_admin == PLAYER){ // pogrešna stranica za ovaj nalog
    if(!fresh && location.protocol!="file:"){ location.replace(OTHER); return; }
    await sb.auth.signOut(); showOnly("auth"); say(PLAYER ? "This is the DM account. Choose DM to log in." : "This is a player account. Choose Player to log in."); return;
  }
  const note=PLAYER ? await joinPending() : ""; if(note) data.approved=!!(await sb.from("profiles").select("approved").eq("id",u.id).maybeSingle()).data?.approved;
  if(!data.approved && !data.is_admin){ if(note) say(note); if(fresh) say(""); $("#who").textContent=u.email; showOnly("pending");
    $("#pending h2").textContent=data.denied ? "Your DM declined this account" : "Waiting for your DM"; $("#pwait").hidden=data.denied; $("#pdeny").hidden=!data.denied; waitTimer=setTimeout(()=>enter(u), 15000); return; }
  showOnly(""); say("Loading…"); isAdmin=!!data.is_admin; await begin(u); if(note) say(note);
}
// invite otvoren uz postojeći nalog: igrač ulazi u još jednu kampanju; vraća poruku za igrača
async function joinPending(){
  const code=invite(); if(!code) return "";
  const {data,error}=await sb.rpc("join_campaign",{invite_code:code});
  if(error && !/valid invite/i.test(error.message)) return "Couldn't use your invite: "+await netWords(error.message);
  stash("dmsto-invite",null);
  return error ? "This invite was already used or has expired. Ask your DM for a new link." : data.status=="approved" ? `You're already in ${data.name}.` : `You asked to join ${data.name}. Your DM has to approve it.`;
}
// igrač se na istom obrascu prijavljuje ili pravi nalog
let joining=false;
function setJoin(on){ joining=on; $("#nmrow").hidden=!on; $("#nm").required=on; $("#auth h2").textContent=on?"Create account":"Log in"; $("#in").textContent=on?"Create account":"Log in"; $("#up").textContent=on?"I already have an account":"Create account"; if($("#invited")) $("#invited").hidden=!on; $("#pw").autocomplete=on?"new-password":"current-password"; say(""); }
$("#auth").onsubmit = async e => {
  e.preventDefault(); say("One moment…"); $("#in").disabled=true;
  const email=$("#em").value.trim(), password=$("#pw").value;
  try{
    const {data,error} = joining ? await sb.auth.signUp({email, password, options:{data:{name:$("#nm").value.trim(), invite:invite()}}}) : await sb.auth.signInWithPassword({email, password});
    if(joining && !error) stash("dmsto-invite",null);
    if(error) say(joining && /saving new user|creating new user/i.test(error.message) ? "This invite was already used or has expired. Ask your DM for a new link." : error.message=="Invalid login credentials" ? "Wrong email or password." : await netWords(error.message));
    else if(data.session){ $("#pw").value=""; say(""); await enter(data.user, true); }
    else say("Confirm your account using the link in your email, then log in.");
  }catch(err){ say(await netWords(err.message)); }
  $("#in").disabled=false;
};
if($("#up")) $("#up").onclick = () => setJoin(!joining);
$("#again").onclick = async () => { const {data}=await sb.auth.getSession(); data.session ? enter(data.session.user) : location.reload(); };
$("#leave").onclick = async () => { await sb.auth.signOut(); location.reload(); };
async function loadPeople(){
  const here=camp; if(!here) return;
  const [m,p]=await Promise.all([sb.from("members").select("user_id,status").eq("campaign_id",here.id).order("created_at"), sb.from("profiles").select("id,email,name")]);
  if(camp!==here) return; // u međuvremenu otvorena druga kampanja
  if(m.error||p.error) say("Couldn't load users: "+(m.error||p.error).message);
  people=(m.data||[]).flatMap(x=>{ const who=(p.data||[]).find(o=>o.id==x.user_id); return who ? [{...who, approved:x.status=="approved", denied:x.status=="denied"}] : []; });
  loadParty(); if(!document.querySelector("dialog[open]") && !document.activeElement?.matches("input,textarea,select")) render();
}
tabName = t => { const n=t=="Users" && people ? people.filter(p=>!p.approved && !p.denied).length : 0; return n ? `${t} (${n})` : t; };
let invites=null;
const joinLink = (o,page) => { const base = location.protocol=="file:" ? SITE : location.href.replace(/[^/]*$/,"").split(/[?#]/)[0]; return base+page+"#join="+packLink({u:server.u,k:server.k,...o}); };
async function loadInvites(){ const here=camp, {data,error}=await sb.from("invites").select("code,note,expires_at,used_at,used_by").eq("campaign_id",here.id).order("created_at"); if(camp!==here) return; if(error) say("Couldn't load invites: "+error.message); invites=data||[]; const el=$("#invs"); if(el) el.innerHTML=inviteList(); }
function inviteList(){
  if(!invites) return "<p>Loading…</p>";
  const now=Date.now(), when=t=>{ const h=Math.round((new Date(t)-now)/36e5); return h>=48 ? `${Math.round(h/24)} days left` : h>=1 ? `${h} h left` : "less than an hour left"; };
  return invites.map(v => { const old=new Date(v.expires_at)<now, who=people?.find(p=>p.id==v.used_by);
    return `<div class="row user"><span><b>${esc(v.note||"Invite")}</b><br><small>${v.used_at ? "Used"+(who?" by "+esc(who.name||who.email):"") : old ? "Expired" : when(v.expires_at)}</small></span><div class="ubtns">${v.used_at||old ? "" : `<button type="button" class="p" data-icopy="${esc(v.code)}">Copy link</button>`}<button type="button" data-idel="${esc(v.code)}">${v.used_at||old?"Remove":"Cancel"}</button></div></div>`; }).join("") || "<p>No invites yet.</p>";
}
const inviteView = () => `<h2>Invites</h2><p class="hint">An invite is for <b>${esc(camp.name)}</b> only. A link works for one player and for 7 days, also for someone who already has an account. Send it privately; whoever has it can ask to join.</p>
  <form id="invf"><input id="invn" maxlength="60" placeholder="Who is it for?" aria-label="Who is it for?" autocomplete="off"><button class="p">Create invite</button></form><p id="imsg" role="status"></p><div id="invs">${inviteList()}</div>
  <button type="button" class="link" data-dmlink>Copy my own DM link, for my other devices</button>`;
async function copyLink(text, done){
  try{ await navigator.clipboard.writeText(text); $("#imsg").textContent=done; }
  catch{ const m=$("#imsg"); m.innerHTML=`Copy this link:<textarea readonly aria-label="Link"></textarea>`; const t=m.querySelector("textarea"); t.value=text; t.focus(); t.select(); }
}
document.addEventListener("submit", async e => { if(e.target.id!="invf") return; e.preventDefault(); const note=$("#invn").value.trim(), {data,error}=await sb.from("invites").insert({note, campaign_id:camp.id}).select("code").single();
  if(error){ $("#imsg").textContent="Couldn't create the invite: "+error.message; return; } $("#invn").value=""; await loadInvites(); copyLink(joinLink({i:data.code},"player.html"), `Link${note?" for "+note:""} copied. Paste it in a private message.`); });
document.addEventListener("click", async e => {
  const c=e.target.closest("[data-icopy]"), x=e.target.closest("[data-idel]");
  if(c) copyLink(joinLink({i:c.dataset.icopy},"player.html"),"Link copied. Paste it in a private message.");
  else if(e.target.closest("[data-dmlink]")) copyLink(joinLink({dm:1},"index.html"),"Your DM link is copied. Keep it to yourself; you still need your password.");
  else if(x){ x.disabled=true; const {error}=await sb.from("invites").delete().eq("code",x.dataset.idel); if(error) $("#imsg").textContent=error.message; loadInvites(); }
});
function usersView(){
  if(!people) return "<p>Loading…</p>";
  const btn=(p,to,text,main) => `<button type="button" class="${main?"p":""}" data-user="${esc(p.id)}" data-to="${to}">${text}</button>`;
  const row = (p,btns) => `<div class="row user"><span>${p.name?`<b>${esc(p.name)}</b><br>`:""}${esc(p.email)}</span><div class="ubtns">${btns(p)}</div></div>`;
  const waiting=people.filter(p=>!p.approved && !p.denied), ok=people.filter(p=>p.approved), no=people.filter(p=>p.denied);
  return inviteView()+`<h2>Waiting for approval (${waiting.length})</h2>${waiting.map(p=>row(p,p=>btn(p,"approve","Approve",1)+btn(p,"deny","Deny"))).join("")||"<p>No players are waiting.</p>"}
  <h2>Approved (${ok.length})</h2>${ok.map(p=>row(p,p=>btn(p,"revoke","Revoke"))).join("")||"<p>No players yet.</p>"}
  ${no.length?`<h2>Denied (${no.length})</h2>${no.map(p=>row(p,p=>btn(p,"approve","Approve"))).join("")}`:""}`;
}
document.addEventListener("click", async e => {
  const b=e.target.closest("button"); if(!b || !isAdmin) return;
  if(b.dataset.t=="Users"){ people=null; render(); loadPeople(); loadInvites(); return; }
  if(b.dataset.user){
    b.disabled=true;
    const {error}=await sb.from("members").update({status:{approve:"approved", deny:"denied", revoke:"waiting"}[b.dataset.to]}).eq("campaign_id",camp.id).eq("user_id",b.dataset.user);
    $("#msg").textContent = error ? "Couldn't update the user: "+error.message : "";
    loadPeople();
  }
});
$("#out").onclick = async () => { if(timer && !await write()){ $("#st").textContent="Your last change isn't saved yet, so you're still logged in. Check your internet and try again."; return; } await sb.auth.signOut(); location.reload(); };
// zaboravljena lozinka: email s linkom, pa nova lozinka
if($("#forgot")) $("#forgot").onclick = async () => {
  if(!$("#em").reportValidity() || !$("#em").value){ $("#msg").textContent="Type your email first, then click Forgot password."; return; }
  $("#msg").textContent="One moment…";
  const {error}=await sb.auth.resetPasswordForEmail($("#em").value, {redirectTo:location.origin+location.pathname});
  $("#msg").textContent = error ? error.message : "If that account exists, a reset link is on its way. Check your inbox and spam.";
};
$("#newpass").onsubmit = async e => {
  e.preventDefault();
  if($("#np").value!=$("#np2").value){ $("#msg").textContent="The passwords don't match."; return; }
  $("#msg").textContent="One moment…";
  const {error}=await sb.auth.updateUser({password:$("#np").value});
  if(error){ $("#msg").textContent=error.message; return; }
  $("#newpass").hidden=true; $("#msg").textContent="";
  const {data}=await sb.auth.getSession(); await enter(data.session.user);
};
if(!CLOUD){ // bez naloga: umjesto odjave stoji prijava, ili povezivanje linkom
  $("#swap").hidden=false; $("#out").textContent=HAS_SERVER ? "Log in" : "Connect with a link";
  $("#out").onclick=async () => { if(timer) await write(); HAS_SERVER ? setOffline(false) : askLink(); };
  begin().then(() => { if(badLink) say("That link isn't complete. Ask your DM to send it again."); });
}
else loadServer().then(() => sb.auth.getSession()).then(({data}) => {
  if(recovery){ if(data.session) showOnly("newpass"); else { showOnly("auth"); say("That reset link is no longer valid. Ask for a new one."); } }
  else if(data.session) enter(data.session.user);
  else { showOnly("auth"); if(PLAYER){ const can=!!invite(); $("#up").hidden=!can; $("#noinv").hidden=can; if(can) setJoin(true); } if(linkError) say(linkError+". Ask for a new link."); }
}).catch(() => { say("Couldn't load the login. Check your internet, or whether an ad blocker blocks cdn.jsdelivr.net, then refresh. You can also work offline."); $("#offline").hidden=false; });
