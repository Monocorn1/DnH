// samo odobreni računi ulaze; pravila u bazi to isto provjeravaju
let isAdmin=false, people=null;
async function enter(u){
  const {data,error}=await sb.from("profiles").select("approved,is_admin").eq("id",u.id).maybeSingle();
  $("#auth").hidden=true; $("#pending").hidden=true;
  if(error){ $("#msg").textContent="Couldn't check your account: "+error.message; $("#auth").hidden=false; return; }
  if(!data?.approved && !data?.is_admin){ $("#msg").textContent=""; $("#who").textContent=u.email; $("#pending").hidden=false; return; }
  isAdmin=!!data.is_admin; await open_(u);
}
async function login(method){
  if(!$("#auth").reportValidity()) return;
  $("#msg").textContent="One moment…";
  const {data,error} = await sb.auth[method]({email:$("#em").value, password:$("#pw").value});
  if(error) $("#msg").textContent=error.message;
  else if(data.session) await enter(data.user);
  else $("#msg").textContent="Confirm your account using the link in your email, then log in.";
}
$("#auth").onsubmit = e => { e.preventDefault(); login("signInWithPassword"); };
$("#up").onclick = () => login("signUp");
$("#again").onclick = async () => { const {data}=await sb.auth.getSession(); data.session ? enter(data.session.user) : location.reload(); };
$("#leave").onclick = async () => { await sb.auth.signOut(); location.reload(); };
async function loadPeople(){
  const {data,error}=await sb.from("profiles").select("id,email,approved,is_admin").order("created_at");
  if(error) $("#msg").textContent="Couldn't load users: "+error.message;
  people=data||[]; if(tab=="Users") render();
}
function usersView(){
  if(!people) return "<p>Loading…</p>";
  const row = p => `<div class="row user"><span>${esc(p.email)}</span>${p.is_admin?"<small>Admin</small>":`<button class="${p.approved?"":"p"}" data-user="${esc(p.id)}" data-ok="${p.approved?"":"1"}">${p.approved?"Revoke":"Approve"}</button>`}</div>`;
  const waiting=people.filter(p=>!p.approved && !p.is_admin), ok=people.filter(p=>p.approved || p.is_admin);
  return `<h2>Waiting for approval (${waiting.length})</h2>${waiting.map(row).join("")||"<p>No one is waiting.</p>"}<h2>Approved (${ok.length})</h2>${ok.map(row).join("")}`;
}
document.addEventListener("click", async e => {
  const b=e.target.closest("button"); if(!b || !isAdmin) return;
  if(b.dataset.t=="Users"){ people=null; render(); loadPeople(); return; }
  if(b.dataset.user){
    b.disabled=true;
    const {error}=await sb.from("profiles").update({approved:!!b.dataset.ok}).eq("id",b.dataset.user);
    $("#msg").textContent = error ? "Couldn't update the user: "+error.message : "";
    loadPeople();
  }
});
$("#out").onclick = async () => { if(timer) await write(); await sb.auth.signOut(); location.reload(); };
// zaboravljena lozinka: email s linkom, pa nova lozinka
$("#forgot").onclick = async () => {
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
if(sb && recovery) sb.auth.getSession().then(({data}) => { if(data.session) $("#newpass").hidden=false; else { $("#auth").hidden=false; $("#msg").textContent="That reset link is no longer valid. Ask for a new one."; } });
else if(sb) sb.auth.getSession().then(({data}) => { if(data.session) enter(data.session.user); else { $("#auth").hidden=false; if(linkError) $("#msg").textContent=linkError+". Ask for a new link."; } });
else { $("#out").hidden=true; open_(); }
