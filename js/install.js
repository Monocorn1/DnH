// instalacija na home screen: Chrome, Edge i Samsung nude prozor, iPhone i Firefox samo kroz svoj meni
const WEB = /^https?:$/.test(location.protocol), UA = navigator.userAgent;
const IPHONE = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints>1), FOX_PHONE = /Android/.test(UA) && /Firefox/.test(UA);
const INSTALLED = matchMedia("(display-mode: standalone)").matches || navigator.standalone===true;
let askInstall=null;
if(WEB){
  // iPhone čuva adresu otvorene stranice samo kad nema manifesta; adresa mu nosi i vezu sa serverom, vidi installHelp
  if(!IPHONE){ const l=document.createElement("link"); l.rel="manifest"; l.href=PLAYER?"player.webmanifest":"dm.webmanifest"; document.head.append(l); }
  if(window.isSecureContext && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(()=>{});
}
const showInstall = () => { $("#install").hidden = !WEB || INSTALLED || !(askInstall || IPHONE || FOX_PHONE); };
addEventListener("beforeinstallprompt", e => { e.preventDefault(); askInstall=e; showInstall(); });
addEventListener("appinstalled", () => { askInstall=null; showInstall(); say("Installed. Open it from your home screen."); });
function installHelp(){
  const box=document.createElement("dialog"), clean=location.pathname+location.search; box.className="wbox"; box.setAttribute("aria-label","Install the app");
  const steps=IPHONE ? ["Tap the <b>Share</b> button in your browser.","Choose <b>Add to Home Screen</b>. You may have to scroll or tap More.","Leave <b>Open as Web App</b> on if you see it, and tap <b>Add</b>."] : ["Open the browser menu <b>⋮</b>.","Tap <b>Install</b> or <b>Add to Home screen</b>.","Confirm with <b>Add</b>."];
  box.innerHTML=`<h2>Install the app</h2><ol class="steps3">${steps.map(s=>`<li>${s}</li>`).join("")}</ol>${IPHONE ? `<p>${CLOUD ? "The app on your home screen asks you to log in once." : `On iPhone the app starts empty, because it doesn't share data with the browser. ${PLAYER?"Export your characters first, then import them in the app.":"Export your campaigns first, then import them in the app."}`}</p><p class="hint">Keep this window open while you do it.</p>` : ""}<div class="wend"><button type="button" class="p">Done</button></div>`;
  // iPhone: aplikacija s home screena ne dijeli podatke s browserom, pa joj adresa kaže na koji server ide; bez invitea
  if(IPHONE && CLOUD) history.replaceState(null,"",clean+"#join="+packLink({u:server.u,k:server.k,a:1,...(!PLAYER&&{dm:1})}));
  const close=()=>{ box.close(); box.remove(); if(IPHONE) history.replaceState(null,"",clean); };
  box.addEventListener("click", e=>{ if(e.target.closest("button")) close(); }); box.addEventListener("cancel", e=>{ e.preventDefault(); close(); }); box.addEventListener("keydown", e=>e.stopPropagation());
  document.body.append(box); box.showModal();
}
$("#install button").onclick = async () => { if(!askInstall){ installHelp(); return; } const p=askInstall; askInstall=null; p.prompt(); await p.userChoice.catch(()=>{}); showInstall(); };
showInstall();
