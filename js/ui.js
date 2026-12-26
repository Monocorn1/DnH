// meni s tri crte (telefon)
const menu = open => { $("nav").classList.toggle("open",open); $(".burger").setAttribute("aria-expanded",open); };
$(".burger").onclick = e => { e.stopPropagation(); menu(!$("nav").classList.contains("open")); };
document.addEventListener("keydown", e => { if(e.key=="Escape" && $("nav").classList.contains("open")){ menu(false); $(".burger").focus(); } });
document.addEventListener("click", e => { if(e.target.closest("nav button") || !e.target.closest("nav,.burger")) menu(false); }, true);
document.addEventListener("keydown", e => { if(e.key=="Escape") menu(false); });
