// telefon: tabovi su traka na dnu ekrana; ono što ne stane otvara dugme More
const menu = open => { $("nav").classList.toggle("open",open); $("nav [data-more]")?.setAttribute("aria-expanded",open); };
document.addEventListener("click", e => {
  if(e.target.closest("nav [data-more]")){ e.stopPropagation(); menu(!$("nav").classList.contains("open")); return; }
  if(e.target.closest("nav button") || !e.target.closest("nav .more")) menu(false); }, true);
document.addEventListener("keydown", e => { if(e.key=="Escape" && $("nav").classList.contains("open")){ menu(false); $("nav [data-more]").focus(); } });
