// izgled iz taba Options: veličina slova, font i tema. Pamti se u ovom browseru, pa telefon i računar imaju svaki svoje.
// učitava se u <head>, da stranica ne bljesne u starom izgledu
const LOOK = {size:100, font:"fantasy", theme:"tavern"}, SIZES = [80,90,100,110,120,130,140,150,160,170], BASE = .8, // 100 % je 0,8 veličina upisanih u CSS-u
  FONTS = {fantasy:"Fantasy", book:"Book", pen:"Fountain pen"}, THEMES = {tavern:"Tavern", wine:"Red wine", forest:"Old forest", night:"Night watch"};
function readLook(){
  let v={}; try{ v=JSON.parse(localStorage.getItem("dmsto-look"))||{}; }catch{}
  if(v.size && !v.v) v.size=v.size>100 ? Math.min(170, Math.round(v.size/BASE/10)*10) : 100; // probna verzija je imala veću osnovu
  Object.assign(LOOK, {size:SIZES.includes(v.size)?v.size:100, font:Object.hasOwn(FONTS,v.font)?v.font:"fantasy", theme:Object.hasOwn(THEMES,v.theme)?v.theme:"tavern"});
}
function showLook(){
  const h=document.documentElement; h.dataset.font=LOOK.font; h.dataset.theme=LOOK.theme; h.style.setProperty("--size", LOOK.size/100*BASE);
  const bar=getComputedStyle(h).getPropertyValue("--sheet").trim(); if(bar) document.querySelector("meta[name=theme-color]").content=bar;
}
readLook(); showLook();
