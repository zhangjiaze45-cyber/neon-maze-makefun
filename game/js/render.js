/* Canvas rendering: board, neon walls, portal, collectibles,
   fog of war, particles, minimap and the page starfield. */
import { $ } from "./utils.js";
import { G } from "./state.js";

/* ---------------- Rendering ---------------- */
const cv = $("game"), ctx = cv.getContext("2d");
const mm = $("minimap"), mmx = mm.getContext("2d");
let cell = 40, boardPx = 720;

export function resize(){
  const wrap = $("board-wrap");
  const cssW = Math.min(wrap.clientWidth || 720, 760);
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  boardPx = cssW;
  cv.width = Math.round(cssW*dpr); cv.height = Math.round(cssW*dpr);
  cv.style.height = cssW+"px";
  ctx.setTransform(dpr,0,0,dpr,0,0);
  cell = boardPx / G.maze.cols;
  const mpr = Math.min(window.devicePixelRatio || 1, 2);
  mm.width = 300*mpr; mm.height = 300*mpr; mmx.setTransform(mpr,0,0,mpr,0,0);
  $("map-size").textContent = G.maze.cols+"×"+G.maze.rows;
}
window.addEventListener("resize", ()=>{ if(G.maze) resize(); });

export function spawnParticles(cx, cy, color, n=22, power=1){
  for(let i=0;i<n;i++){
    const a=Math.random()*Math.PI*2, sp=(0.4+Math.random()*1.7)*power;
    G.particles.push({x:cx,y:cy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-0.5,
      life:1,decay:0.012+Math.random()*0.02,r:1.4+Math.random()*2.6,color});
  }
}
function drawStarShape(c,x,y,r,rot){
  c.beginPath();
  for(let i=0;i<10;i++){
    const ang=rot + i*Math.PI/5 - Math.PI/2, rr=i%2? r*0.45 : r;
    const px=x+Math.cos(ang)*rr, py=y+Math.sin(ang)*rr;
    i? c.lineTo(px,py) : c.moveTo(px,py);
  }
  c.closePath();
}

export function draw(now){
  if(!G.maze) return;
  const {cols,rows,cells} = G.maze, s = cell, W = boardPx;
  // backdrop
  const bg = ctx.createRadialGradient(W/2,W/2,W*0.1,W/2,W/2,W*0.75);
  bg.addColorStop(0,"#0b1030"); bg.addColorStop(0.6,"#070a1e"); bg.addColorStop(1,"#04050f");
  ctx.fillStyle = bg; ctx.fillRect(0,0,W,W);
  // checker tint + visited glow
  for(const c of cells){
    if((c.x+c.y)%2===0){ ctx.fillStyle="rgba(120,140,255,0.045)"; ctx.fillRect(c.x*s,c.y*s,s,s); }
    if(G.visited.has(c.x+","+c.y)){
      ctx.fillStyle="rgba(34,230,255,0.07)"; ctx.fillRect(c.x*s,c.y*s,s,s);
    }
  }
  // hint path (pulsing magenta ribbon)
  if(G.hintPath.length && now < G.hintUntil){
    const pulse = 0.55 + 0.45*Math.sin(now/160);
    ctx.save();
    ctx.strokeStyle = "rgba(255,61,242,"+(0.75*pulse)+")";
    ctx.lineWidth = Math.max(3, s*0.20); ctx.lineCap="round"; ctx.lineJoin="round";
    ctx.shadowColor = "#ff3df2"; ctx.shadowBlur = 16;
    ctx.beginPath();
    G.hintPath.forEach((p,i)=>{
      const x=(p.x+0.5)*s, y=(p.y+0.5)*s;
      i? ctx.lineTo(x,y) : ctx.moveTo(x,y);
    });
    ctx.stroke(); ctx.restore();
  }
  // trail
  if($("opt-trail").checked && G.trail.length>1){
    ctx.save(); ctx.lineCap="round"; ctx.lineJoin="round";
    for(let i=1;i<G.trail.length;i++){
      const a=G.trail[i-1], b=G.trail[i], t=i/G.trail.length;
      ctx.strokeStyle="rgba(34,230,255,"+(t*0.5)+")";
      ctx.lineWidth=Math.max(2,s*0.16*t);
      ctx.beginPath(); ctx.moveTo((a.x+0.5)*s,(a.y+0.5)*s); ctx.lineTo((b.x+0.5)*s,(b.y+0.5)*s); ctx.stroke();
    }
    ctx.restore();
  }
  // goal portal (rotating rings; locked = red, open = green)
  const gx=(G.goal.x+0.5)*s, gy=(G.goal.y+0.5)*s, open=G.hasKey;
  const pc = open? "#3dffa8" : "#ff5470";
  ctx.save(); ctx.translate(gx,gy);
  const pr = s*0.34*(1+0.07*Math.sin(now/240));
  const glow = ctx.createRadialGradient(0,0,0,0,0,s*0.75);
  glow.addColorStop(0, open? "rgba(61,255,168,.5)" : "rgba(255,84,112,.45)");
  glow.addColorStop(1,"rgba(0,0,0,0)");
  ctx.fillStyle=glow; ctx.beginPath(); ctx.arc(0,0,s*0.75,0,7); ctx.fill();
  for(let ring=0;ring<2;ring++){
    ctx.save(); ctx.rotate(now/(ring? -650:900) + ring*1.3);
    ctx.strokeStyle=pc; ctx.lineWidth=Math.max(2,s*0.07);
    ctx.shadowColor=pc; ctx.shadowBlur=14;
    ctx.setLineDash([s*0.22,s*0.13]);
    ctx.beginPath(); ctx.arc(0,0,pr-ring*s*0.11,0,7); ctx.stroke(); ctx.restore();
  }
  ctx.fillStyle="#fff"; ctx.shadowColor=pc; ctx.shadowBlur=16;
  if(open){
    ctx.font="700 "+Math.max(11,s*0.42)+"px sans-serif";
    ctx.textAlign="center"; ctx.textBaseline="middle";
    ctx.fillText("✦", 0, 1);
  } else {
    // padlock drawn as vector shapes (no emoji font needed)
    const u=Math.max(3,s*0.11);
    ctx.strokeStyle="#fff"; ctx.lineWidth=u*0.55;
    ctx.beginPath(); ctx.arc(0,-u*0.55,u*0.85,Math.PI,0); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-u*1.15,-u*0.55,u*2.3,u*1.9,u*0.35); ctx.fill();
    ctx.fillStyle=pc; ctx.beginPath(); ctx.arc(0,u*0.25,u*0.34,0,7); ctx.fill();
  }
  ctx.restore();
  // key (vector-drawn: bow ring, shaft, two teeth)
  if(!G.hasKey && G.keyPos){
    const kx=(G.keyPos.x+0.5)*s, ky=(G.keyPos.y+0.5)*s + Math.sin(now/300)*s*0.05;
    const u=Math.max(3.2,s*0.13);
    ctx.save(); ctx.translate(kx,ky); ctx.rotate(-0.7+Math.sin(now/500)*0.18);
    ctx.strokeStyle="#ffd166"; ctx.fillStyle="#ffd166";
    ctx.shadowColor="#ffb703"; ctx.shadowBlur=18; ctx.lineCap="round";
    ctx.lineWidth=u*0.62;
    ctx.beginPath(); ctx.arc(-u*1.15,0,u*0.95,0,7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-u*0.25,0); ctx.lineTo(u*1.9,0); ctx.stroke();
    ctx.lineWidth=u*0.55;
    ctx.beginPath();
    ctx.moveTo(u*1.25,0); ctx.lineTo(u*1.25,u*0.95);
    ctx.moveTo(u*1.9,0);  ctx.lineTo(u*1.9,u*1.25);
    ctx.stroke();
    ctx.restore();
  }
  // stars
  for(const st of G.stars){
    if(st.got) continue;
    const x=(st.x+0.5)*s, y=(st.y+0.5)*s + Math.sin(now/340+st.x)*s*0.045;
    ctx.save();
    const g2=ctx.createRadialGradient(x,y,0,x,y,s*0.55);
    g2.addColorStop(0,"rgba(255,209,102,.55)"); g2.addColorStop(1,"rgba(255,209,102,0)");
    ctx.fillStyle=g2; ctx.beginPath(); ctx.arc(x,y,s*0.55,0,7); ctx.fill();
    drawStarShape(ctx,x,y,s*0.30,now/1400);
    ctx.fillStyle="#ffd166"; ctx.shadowColor="#ffb703"; ctx.shadowBlur=16; ctx.fill();
    ctx.strokeStyle="rgba(255,255,255,.85)"; ctx.lineWidth=1; ctx.stroke();
    ctx.restore();
  }
  // walls — neon tubes with gradient + glow (drawn once per edge)
  ctx.save();
  ctx.lineCap="round";
  const grad = ctx.createLinearGradient(0,0,W,W);
  grad.addColorStop(0,"#22e6ff"); grad.addColorStop(0.5,"#7c4dff"); grad.addColorStop(1,"#ff3df2");
  ctx.strokeStyle=grad; ctx.shadowColor="rgba(124,77,255,.9)"; ctx.shadowBlur=Math.max(5,s*0.22);
  ctx.lineWidth=Math.max(2.4,s*0.11);
  ctx.beginPath();
  for(const c of cells){
    const x=c.x*s, y=c.y*s;
    if(c.walls.up)    { ctx.moveTo(x,y);       ctx.lineTo(x+s,y); }
    if(c.walls.left)  { ctx.moveTo(x,y);       ctx.lineTo(x,y+s); }
    if(c.y===rows-1 && c.walls.down)  { ctx.moveTo(x,y+s); ctx.lineTo(x+s,y+s); }
    if(c.x===cols-1 && c.walls.right) { ctx.moveTo(x+s,y); ctx.lineTo(x+s,y+s); }
  }
  ctx.stroke();
  ctx.shadowBlur=0; ctx.strokeStyle="rgba(255,255,255,.55)"; ctx.lineWidth=Math.max(1,s*0.035);
  ctx.stroke();                                    // hot core line
  ctx.restore();
  // fog of war
  if($("opt-fog").checked){
    const px=(G.player.px+0.5)*s, py=(G.player.py+0.5)*s;
    const fog=ctx.createRadialGradient(px,py,s*1.2,px,py,s*4.6);
    fog.addColorStop(0,"rgba(3,4,12,0)"); fog.addColorStop(0.55,"rgba(3,4,12,.55)");
    fog.addColorStop(1,"rgba(3,4,12,.97)");
    ctx.fillStyle=fog; ctx.fillRect(0,0,W,W);
  }
  // player orb
  const px=(G.player.px+0.5)*s, py=(G.player.py+0.5)*s;
  ctx.save();
  const halo=ctx.createRadialGradient(px,py,0,px,py,s*0.85);
  halo.addColorStop(0,"rgba(34,230,255,.65)"); halo.addColorStop(1,"rgba(34,230,255,0)");
  ctx.fillStyle=halo; ctx.beginPath(); ctx.arc(px,py,s*0.85,0,7); ctx.fill();
  const orb=ctx.createRadialGradient(px-s*0.1,py-s*0.12,s*0.03,px,py,s*0.30);
  orb.addColorStop(0,"#ffffff"); orb.addColorStop(0.35,"#9beaff");
  orb.addColorStop(0.75,"#22b8ff"); orb.addColorStop(1,"#5b3df0");
  ctx.fillStyle=orb; ctx.shadowColor="#22e6ff"; ctx.shadowBlur=22;
  ctx.beginPath(); ctx.arc(px,py,s*0.27*(1+0.05*Math.sin(now/200)),0,7); ctx.fill();
  ctx.shadowBlur=0; ctx.fillStyle="rgba(255,255,255,.95)";
  ctx.beginPath(); ctx.arc(px-s*0.09,py-s*0.10,s*0.07,0,7); ctx.fill();
  ctx.restore();
  // particles
  for(const p of G.particles){
    ctx.save(); ctx.globalAlpha=Math.max(0,p.life);
    ctx.fillStyle=p.color; ctx.shadowColor=p.color; ctx.shadowBlur=10;
    ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,7); ctx.fill(); ctx.restore();
  }
  drawMinimap();
}

function drawMinimap(){
  if(!$("opt-map").checked || !G.maze) return;
  const {cols,rows,cells}=G.maze, ms=300/cols;
  mmx.clearRect(0,0,300,300);
  mmx.fillStyle="#070a1e"; mmx.fillRect(0,0,300,300);
  for(const c of cells) if(G.visited.has(c.x+","+c.y)){
    mmx.fillStyle="rgba(34,230,255,.16)"; mmx.fillRect(c.x*ms,c.y*ms,ms,ms);
  }
  mmx.strokeStyle="rgba(150,165,255,.75)"; mmx.lineWidth=1.2; mmx.beginPath();
  for(const c of cells){
    const x=c.x*ms,y=c.y*ms;
    if(c.walls.up){mmx.moveTo(x,y);mmx.lineTo(x+ms,y);}
    if(c.walls.left){mmx.moveTo(x,y);mmx.lineTo(x,y+ms);}
    if(c.y===rows-1&&c.walls.down){mmx.moveTo(x,y+ms);mmx.lineTo(x+ms,y+ms);}
    if(c.x===cols-1&&c.walls.right){mmx.moveTo(x+ms,y);mmx.lineTo(x+ms,y+ms);}
  }
  mmx.stroke();
  const dot=(x,y,color,r)=>{ mmx.fillStyle=color; mmx.shadowColor=color; mmx.shadowBlur=8;
    mmx.beginPath(); mmx.arc((x+0.5)*ms,(y+0.5)*ms,r,0,7); mmx.fill(); mmx.shadowBlur=0; };
  G.stars.forEach(st=>{ if(!st.got) dot(st.x,st.y,"#ffd166",3); });
  if(!G.hasKey&&G.keyPos) dot(G.keyPos.x,G.keyPos.y,"#ffd166",4);
  dot(G.goal.x,G.goal.y,G.hasKey? "#3dffa8":"#ff5470",4.5);
  dot(G.player.x,G.player.y,"#22e6ff",4.5);
}

/* ambient starfield behind the page */
export function initStarfield(){
  const c=$("stars"), x=c.getContext("2d"); let stars=[];
  function size(){ c.width=innerWidth; c.height=innerHeight;
    stars=Array.from({length:150},()=>({x:Math.random()*c.width,y:Math.random()*c.height,
      r:Math.random()*1.5+0.3,p:Math.random()*7,s:0.4+Math.random()})); }
  size(); addEventListener("resize",size);
  (function tick(t){
    x.clearRect(0,0,c.width,c.height);
    for(const st of stars){
      x.globalAlpha=0.25+0.55*Math.abs(Math.sin(t/1400*st.s+st.p));
      x.fillStyle="#bcd2ff"; x.beginPath(); x.arc(st.x,st.y,st.r,0,7); x.fill();
    }
    x.globalAlpha=1; requestAnimationFrame(tick);
  })(0);
}

/* Current cell size in CSS pixels (for particle spawn points). */
export function getCellSize(){ return cell; }
