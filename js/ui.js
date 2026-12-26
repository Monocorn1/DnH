// izbor stila se pamti u ovom browseru
document.documentElement.classList.add("clean");
// izbor dizajna: bez izbora prati širinu ekrana
const narrow=matchMedia("(max-width:600px)");
let view=null; try{ view=localStorage.getItem("dmsto-view"); }catch{}
function layout(){
  const mobile = view ? view=="mobile" : narrow.matches;
  document.documentElement.classList.toggle("mobile", mobile);
  // "desktop" na telefonu: šira stranica umanjena na ekran
  document.querySelector("meta[name=viewport]").content = view=="desktop" && screen.width<600 ? "width=900" : "width=device-width,initial-scale=1";
  document.querySelectorAll(".modes button").forEach(b => b.setAttribute("aria-pressed", (b.dataset.mode=="mobile")==mobile));
}
document.querySelectorAll(".modes button").forEach(b => b.onclick = () => { view=b.dataset.mode; try{ localStorage.setItem("dmsto-view", view); }catch{} layout(); });
narrow.addEventListener("change", () => { if(!view) layout(); });
layout();
// meni s tri crte (telefon)
const menu = open => { $("nav").classList.toggle("open",open); $(".burger").setAttribute("aria-expanded",open); };
$(".burger").onclick = e => { e.stopPropagation(); menu(!$("nav").classList.contains("open")); };
document.addEventListener("keydown", e => { if(e.key=="Escape" && $("nav").classList.contains("open")){ menu(false); $(".burger").focus(); } });
document.addEventListener("click", e => { if(e.target.closest("nav button") || !e.target.closest("nav,.burger")) menu(false); }, true);
document.addEventListener("keydown", e => { if(e.key=="Escape") menu(false); });
