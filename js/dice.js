// 3D kockice: crtaju se na canvasu i staju na stranu s dobijenim brojem
const P=(1+Math.sqrt(5))/2, Q=1/P;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>mul(a,1/Math.hypot(...a));
const mean=v=>mul(v.reduce((s,p)=>[s[0]+p[0],s[1]+p[1],s[2]+p[2]],[0,0,0]),1/v.length);
const signs=v=>v.reduce((out,x)=>out.flatMap(p=>x?[[...p,x],[...p,-x]]:[[...p,0]]),[[]]);
function solid(sides){
  let verts, faces;
  if(sides==10){
    const e=.105, c=Math.cos(Math.PI/5), h=e*(1+c)/(1-c);
    const ring=[...Array(10)].map((_,k)=>[Math.cos(k*Math.PI/5),Math.sin(k*Math.PI/5),k%2?-e:e]);
    faces=[...Array(10)].map((_,k)=>[[0,0,k%2?h:-h], ring[(k+9)%10], ring[k], ring[(k+1)%10]]);
  } else {
    const cube=signs([1,1,1]), octa=[...signs([1,0,0]),...signs([0,1,0]),...signs([0,0,1])], tetra=[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]];
    const dodeca=[...cube,...signs([0,Q,P]),...signs([Q,P,0]),...signs([P,0,Q])];
    const icosa=[...signs([0,P,1]),...signs([1,0,P]),...signs([P,1,0])];
    const [v,normals]={4:[tetra,tetra.map(p=>mul(p,-1))],6:[cube,octa],8:[octa,cube],12:[dodeca,icosa],20:[icosa,dodeca]}[sides];
    faces=normals.map(n=>{
      const max=Math.max(...v.map(p=>dot(p,n))), f=v.filter(p=>dot(p,n)>max-1e-6);
      const c=mean(f), x=unit(sub(f[0],c)), y=unit(cross(n,x));
      return f.sort((a,b)=>Math.atan2(dot(sub(a,c),y),dot(sub(a,c),x))-Math.atan2(dot(sub(b,c),y),dot(sub(b,c),x)));
    });
  }
  const R=Math.max(...faces.flat().map(p=>Math.hypot(...p)));
  return faces.map(f=>{
    const pts=f.map(p=>mul(p,1/R)), c=mean(pts);
    let n=unit(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0]))); if(dot(n,c)<0) n=mul(n,-1);
    let up=sub(sides==6 ? mean([pts[0],pts[1]]) : pts[0], c); up=unit(sub(up,mul(n,dot(up,n))));
    const inner=Math.min(...pts.map((p,i)=>{ const q=pts[(i+1)%pts.length], e=unit(sub(q,p)), w=sub(c,p); return Math.hypot(...sub(w,mul(e,dot(w,e)))); }));
    return {pts,c,n,up,right:cross(up,n),inner};
  });
}
const SOLIDS={}; [4,6,8,10,12,20].forEach(s=>SOLIDS[s]=solid(s));
// rotacija oko ose (Rodrigues)
const spin=(v,a,t)=>{ const c=Math.cos(t), s=Math.sin(t), x=cross(a,v), k=dot(a,v)*(1-c); return [v[0]*c+x[0]*s+a[0]*k, v[1]*c+x[1]*s+a[1]*k, v[2]*c+x[2]*s+a[2]*k]; };
let finishDice=null;
function throwDice(list, done){
  finishDice?.();
  const dice=list.filter(x=>SOLIDS[x.sides]).slice(0,20);
  if(!dice.length || matchMedia("(prefers-reduced-motion: reduce)").matches){ done(); return; }
  const box=document.createElement("div"); box.className="throw"; box.popover="manual";
  const cv=document.createElement("canvas"), W=innerWidth, H=innerHeight, k=devicePixelRatio||1;
  cv.width=W*k; cv.height=H*k; box.append(cv); document.body.append(box); box.showPopover?.();
  const g=cv.getContext("2d"), css=getComputedStyle(document.documentElement);
  const fill=css.getPropertyValue("--die").trim()||"#222", ink=css.getPropertyValue("--die-line").trim()||"#fff";
  const cols=Math.ceil(Math.sqrt(dice.length*W/H)), rows=Math.ceil(dice.length/cols);
  const size=Math.min(90, W/cols*.4, H/rows*.4);
  const state=dice.map((x,i)=>{
    const inRow=Math.min(cols, dice.length-Math.floor(i/cols)*cols);
    return {faces:SOLIDS[x.sides], value:x.value,
      x:W/2+(i%cols-(inRow-1)/2)*size*2.3, y:H/2+(Math.floor(i/cols)-(rows-1)/2)*size*2.3,
      axis:unit([Math.random()-.5,Math.random()-.5,Math.random()-.5]), turns:(3+Math.random()*2)*Math.PI*2, from:Math.random()<.5?-1:1};
  });
  let start=null, landed=false, raf, timer;
  function draw(t){
    const p=Math.min(1,t/1500), left=Math.pow(1-p,3);
    g.setTransform(k,0,0,k,0,0); g.clearRect(0,0,W,H);
    for(const s of state){
      const target=s.faces[s.value-1];
      // ciljni položaj (dobijena strana prema igraču) pa preostala rotacija preko njega
      const turn=v=>spin([dot(target.right,v),dot(target.up,v),dot(target.n,v)], s.axis, s.turns*left);
      const x=s.x+s.from*left*W*.45, y=s.y-Math.abs(Math.sin(p*Math.PI*3))*(1-p)*H*.22;
      const to=v=>[x+v[0]*size, y-v[1]*size];
      g.setTransform(k,0,0,k,0,0); g.fillStyle="rgba(0,0,0,.25)"; g.beginPath(); g.ellipse(x, s.y+size*1.05, size*.8*(1-left*.5), size*.14, 0,0,7); g.fill();
      s.faces.map((f,i)=>({f,i,n:turn(f.n)})).filter(o=>o.n[2]>0).sort((a,b)=>a.n[2]-b.n[2]).forEach(({f,i,n})=>{
        g.setTransform(k,0,0,k,0,0); g.beginPath();
        f.pts.forEach((v,j)=>g[j?"lineTo":"moveTo"](...to(turn(v)))); g.closePath();
        g.fillStyle=fill; g.fill();
        const light=dot(n,unit([-.4,.6,.7]));
        g.fillStyle=light>.75 ? `rgba(255,255,255,${(light-.75)*.6})` : `rgba(0,0,0,${(.75-Math.max(0,light))*.55})`; g.fill();
        g.strokeStyle=ink; g.lineWidth=1.5; g.lineJoin="round"; g.stroke();
        const o=to(turn(f.c)), r=turn(f.right), u=turn(f.up), z=size/100;
        g.setTransform(k*r[0]*z,-k*r[1]*z,-k*u[0]*z,k*u[1]*z,k*o[0],k*o[1]);
        g.fillStyle=ink; g.textAlign="center"; g.textBaseline="middle"; g.font=`bold ${Math.round(f.inner*100*(s.faces.length==6?1:1.05))}px Georgia,serif`;
        g.fillText(String(i+1),0,0);
        if(s.faces.length>6 && (i==5||i==8)) g.fillRect(-f.inner*25, f.inner*48, f.inner*50, f.inner*8); // 6 i 9 podvučeni
      });
    }
  }
  const land=()=>{ if(!landed){ landed=true; draw(1500); done(); } };
  const close=()=>{ cancelAnimationFrame(raf); clearTimeout(timer); land(); box.remove(); finishDice=null; };
  finishDice=close;
  const frame=now=>{
    start??=now; draw(now-start);
    if(now-start<1500) raf=requestAnimationFrame(frame);
    else { land(); timer=setTimeout(close,1300); }
  };
  draw(0); raf=requestAnimationFrame(frame);
}
