// instalirana aplikacija se otvara i bez interneta; s internetom uvijek uzima najnoviju verziju
const CACHE="dnh-2", PAGES=["index.html","player.html"], FONTS=/^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
const clean = url => { const u=new URL(url); u.search=""; u.hash=""; if(u.pathname.endsWith("/")) u.pathname+="index.html"; return u.href; };
const keep = async (key,res) => { if(res.ok || res.type=="opaque") await (await caches.open(CACHE)).put(key,res.clone()); return res; };
// browser inače drži skripte u memoriji nekoliko minuta, pa bi nova stranica dobila staru skriptu
const fresh = res => { if(!res.ok || res.redirected) return res; const h=new Headers(res.headers); h.set("Cache-Control","no-cache"); return new Response(res.body,{status:res.status,statusText:res.statusText,headers:h}); };
// pri instalaciji se spreme obje stranice i sve što učitavaju iz istog foldera
self.addEventListener("install", e => e.waitUntil((async()=>{
  for(const p of PAGES){ const url=new URL(p,self.registration.scope).href, res=await fetch(url,{cache:"no-cache"}), html=await res.clone().text(); await keep(url,res);
    const files=[...html.matchAll(/(?:src|href)="((?:js|css|icons)\/[^"]+)"/g)].map(m=>new URL(m[1],url).href); await Promise.all([...new Set(files)].map(async f=>keep(clean(f),await fetch(f,{cache:"no-cache"})))); }
  self.skipWaiting(); })()));
self.addEventListener("activate", e => e.waitUntil((async()=>{ for(const k of await caches.keys()) if(k.startsWith("dnh-") && k!=CACHE) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener("fetch", e => {
  const r=e.request, own=r.url.startsWith(self.registration.scope), font=FONTS.test(r.url); if(r.method!="GET" || !own && !font) return; // server i pretrage idu direktno
  const key=own ? clean(r.url) : r.url;
  e.respondWith((async()=>{
    if(font){ const old=await caches.match(key); if(old) return old; return keep(key,await fetch(r)); }
    try{ return fresh(await keep(key,await fetch(r.mode=="navigate" ? key : r.url,{cache:"no-cache"}))); }
    catch(err){ const old=await caches.match(key); if(old) return old; throw err; } })());
});
