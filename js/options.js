// tab Options, isti na obje stranice
views.Options = () => `<div class="opts">
 <section><h2 id="o-size">Font size</h2><div class="osize" role="group" aria-labelledby="o-size"><button type="button" data-osize="-1" aria-label="Smaller text"><span style="font-size:18px">A</span></button><output aria-live="polite"></output><button type="button" data-osize="1" aria-label="Larger text"><span style="font-size:30px">A</span></button></div></section>
 <section><h2 id="o-font">Font</h2><div class="ofonts" role="group" aria-labelledby="o-font">${Object.entries(FONTS).map(([k,n])=>`<button type="button" class="f-${k}" data-look="font" value="${k}"><b>${n}</b><span>Roll 2d6 + 3 for initiative</span></button>`).join("")}</div></section>
 <section><h2 id="o-theme">Theme</h2><div class="othemes" role="group" aria-labelledby="o-theme">${Object.entries(THEMES).map(([k,n])=>`<button type="button" class="t-${k}" data-look="theme" value="${k}"><span class="odemo" aria-hidden="true"><i></i><i></i><em></em></span><b>${n}</b></button>`).join("")}</div></section>
 <p class="hint">Saved on this device only, so your phone and your computer can look different.</p>
 <button type="button" class="link" data-oreset>Reset to default</button></div>`;
function markLook(){
  const box=$(".opts"); if(!box) return;
  box.querySelectorAll("[data-look]").forEach(b=>b.setAttribute("aria-pressed", LOOK[b.dataset.look]==b.value));
  $(".osize output").textContent=LOOK.size+"%"; const [less,more]=box.querySelectorAll("[data-osize]");
  less.disabled=LOOK.size==SIZES[0]; more.disabled=LOOK.size==SIZES.at(-1);
}
const setLook = o => { Object.assign(LOOK,o); try{ localStorage.setItem("dmsto-look", JSON.stringify({...LOOK, v:2})); }catch{} showLook(); markLook(); };
document.addEventListener("click", e => {
  const s=e.target.closest("[data-osize]"), l=e.target.closest("[data-look]");
  if(s) setLook({size:SIZES[SIZES.indexOf(LOOK.size)+ +s.dataset.osize] ?? LOOK.size});
  else if(l) setLook({[l.dataset.look]:l.value});
  else if(e.target.closest("[data-oreset]")) setLook({size:100, font:"fantasy", theme:"tavern"});
});
new MutationObserver(markLook).observe($("#view"), {childList:true}); // poslije svakog crtanja taba
addEventListener("storage", e => { if(e.key=="dmsto-look"){ readLook(); showLook(); markLook(); } }); // druga otvorena stranica
