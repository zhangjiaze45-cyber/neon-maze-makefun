/* Core game logic: level setup, movement, pickups, win flow,
   hints and the requestAnimationFrame main loop. */
import { $, rand, DIRS } from "./utils.js";
import { DIFF, G, store } from "./state.js";
import { generateMaze, solve, distances } from "./maze.js";
import { SFX } from "./audio.js";
import { resize, draw, spawnParticles, getCellSize } from "./render.js";
import { syncHUD, toast, showSheet, hideOverlay, fmtTime,
         togglePause, setSheetHandlers } from "./ui.js";

function levelSize(){
  const d=DIFF[G.diff];
  const s = Math.min(d.base + (G.level-1)*d.growth, 41);
  return s % 2 === 0 ? s+1 : s;               // keep odd for aesthetics
}
export function newLevel(level){
  G.level = level;
  const size = levelSize(), d = DIFF[G.diff];
  G.maze = generateMaze(size, size, d.braid);
  G.goal = { x:size-1, y:size-1 };
  G.player = { x:0, y:0, px:0, py:0 };
  G.hasKey = false; G.steps = 0; G.elapsed = 0; G.startedAt = 0;
  G.running = false; G.paused = false; G.won = false;
  G.hintsLeft = d.hints; G.hintPath = []; G.moveQueue = [];
  G.visited = new Set(["0,0"]); G.trail = []; G.particles = [];

  const dist = distances(G.maze, 0, 0);
  const far = [...dist.entries()].sort((a,b)=>b[1]-a[1]);
  // key: a far cell that is not the goal (forces a detour)
  const keyCell = far.find(([k])=> k !== (size-1)*size+(size-1)) || far[0];
  G.keyPos = { x:keyCell[0]%size, y:Math.floor(keyCell[0]/size) };
  // stars: spread over mid/far cells, away from start/goal/key
  const pool = far.filter(([k,dd])=>{
    const x=k%size, y=Math.floor(k/size);
    return dd>size*0.55 && !(x===G.goal.x&&y===G.goal.y) && !(x===G.keyPos.x&&y===G.keyPos.y);
  }).map(([k])=>({x:k%size, y:Math.floor(k/size)}));
  G.stars = [];
  const want = Math.min(d.stars + Math.floor((level-1)/3), 8);
  while(G.stars.length<want && pool.length){
    const i = rand(pool.length), c = pool.splice(i,1)[0];
    if(G.stars.every(s=>Math.abs(s.x-c.x)+Math.abs(s.y-c.y) > size/3)) G.stars.push({...c, got:false});
  }
  G.starsGot = 0;
  // par = optimal route start -> key -> goal (stars are bonus)
  const p1 = solve(G.maze,0,0,G.keyPos.x,G.keyPos.y).length-1;
  const p2 = solve(G.maze,G.keyPos.x,G.keyPos.y,G.goal.x,G.goal.y).length-1;
  G.parSteps = p1+p2; G.parTime = Math.max(12, Math.round(G.parSteps*0.42));
  hideOverlay(); syncHUD(); resize();
  toast("Level "+level+" — find the key, unlock the portal!");
}

/* ---------------- Movement & game flow ---------------- */
export function tryMove(dir){
  if(G.paused || G.won) return;
  if(G.moveQueue.length<3) G.moveQueue.push(dir);
}
function stepMove(dir){
  const c = G.maze.at(G.player.x, G.player.y);
  if(c.walls[dir]){ SFX.bump(); shake(); return; }
  if(!G.running){ G.running=true; G.startedAt=performance.now()-G.elapsed*1000; }
  G.player.x += DIRS[dir].x; G.player.y += DIRS[dir].y;
  G.steps++; SFX.step();
  G.visited.add(G.player.x+","+G.player.y);
  G.trail.push({x:G.player.x,y:G.player.y});
  if(G.trail.length>60) G.trail.shift();
  const cx=(G.player.x+0.5)*getCellSize(), cy=(G.player.y+0.5)*getCellSize();
  // star pickup
  for(const st of G.stars){
    if(!st.got && st.x===G.player.x && st.y===G.player.y){
      st.got=true; G.starsGot++; SFX.star(G.starsGot);
      spawnParticles(cx,cy,"#ffd166",26,1.1);
      toast("★ Star "+G.starsGot+" / "+G.stars.length);
    }
  }
  // key pickup
  if(!G.hasKey && G.keyPos && G.keyPos.x===G.player.x && G.keyPos.y===G.player.y){
    G.hasKey=true; SFX.key(); spawnParticles(cx,cy,"#ffd166",40,1.4);
    toast("Key acquired — the portal is open!");
  }
  // goal
  if(G.player.x===G.goal.x && G.player.y===G.goal.y){
    if(G.hasKey) winLevel();
    else { SFX.locked(); toast("Locked — find the golden key first!"); }
  }
  syncHUD();
}
let shakeT=0;
function shake(){ shakeT=performance.now(); }

export function winLevel(){
  G.won=true; G.running=false;
  G.elapsed=(performance.now()-G.startedAt)/1000;
  SFX.win();
  const cx=(G.goal.x+0.5)*getCellSize(), cy=(G.goal.y+0.5)*getCellSize();
  ["#3dffa8","#22e6ff","#ff3df2","#ffd166"].forEach((c,i)=>
    setTimeout(()=>spawnParticles(cx,cy,c,42,1.8), i*130));
  // star rating: time + steps vs par, plus collectibles
  let score=1;
  if(G.elapsed<=G.parTime*1.6 && G.steps<=G.parSteps*1.8) score=2;
  if(G.elapsed<=G.parTime && G.steps<=G.parSteps*1.25 && G.starsGot===G.stars.length) score=3;
  // persist best + cleared count
  const bk="best:"+G.diff+":"+G.level, prev=store.get(bk,null);
  const isBest=!prev || G.elapsed<prev.time;
  if(isBest) store.set(bk,{time:+G.elapsed.toFixed(1),steps:G.steps,stars:G.starsGot});
  store.set("cleared", store.get("cleared",0)+1);
  const starsHtml=[1,2,3].map(i=>'<span class="'+(i<=score?"":"off")+'">★</span>').join("");
  setTimeout(()=>showSheet(
    '<div class="trophy">🏆</div><h3>Level '+G.level+' cleared!</h3>'+
    '<div class="stars-row">'+starsHtml+'</div>'+
    '<p>'+(isBest? "New personal best! 🎉" : "The labyrinth bows to you.")+
    ' Stars collected: '+G.starsGot+' / '+G.stars.length+'</p>'+
    '<div class="score-grid">'+
      '<div class="stat"><div class="k">Time</div><div class="v cyan">'+fmtTime(G.elapsed)+'</div></div>'+
      '<div class="stat"><div class="k">Steps</div><div class="v mag">'+G.steps+'</div></div>'+
      '<div class="stat"><div class="k">Par</div><div class="v gold">'+G.parSteps+'</div></div>'+
    '</div>'+
    '<button class="btn primary" id="btn-next">Next level →</button>'+
    '<div class="btnrow"><button class="btn" id="btn-replay">↻ Replay</button>'+
    '<button class="btn" id="btn-menu-new">⟡ New maze</button></div>'
  ), 650);
  syncHUD();
}
export function useHint(){
  if(G.paused||G.won) return;
  if(G.hintsLeft<=0){ toast("No hints left this level"); SFX.locked(); return; }
  const target = G.hasKey? G.goal : G.keyPos;
  G.hintPath = solve(G.maze, G.player.x, G.player.y, target.x, target.y);
  G.hintUntil = performance.now()+4200;
  G.hintsLeft--; SFX.hint(); syncHUD();
  toast(G.hasKey? "✦ Path to the portal revealed" : "✦ Path to the key revealed");
}

/* ---------------- Main loop (smooth movement) ---------------- */
let lastFrame=0, moveCooldown=0;
export function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min(50, now-(lastFrame||now)); lastFrame=now;
  // consume queued moves at a steady cadence
  moveCooldown-=dt;
  if(G.moveQueue.length && moveCooldown<=0 && !G.paused && !G.won){
    stepMove(G.moveQueue.shift()); moveCooldown=95;
  }
  // interpolate player orb toward grid cell
  const k=1-Math.pow(0.0001, dt/1000);           // frame-rate independent easing
  G.player.px+=(G.player.x-G.player.px)*Math.min(1,k*1.6);
  G.player.py+=(G.player.y-G.player.py)*Math.min(1,k*1.6);
  // particles physics
  G.particles=G.particles.filter(p=>p.life>0);
  for(const p of G.particles){
    p.x+=p.vx*dt/16.7; p.y+=p.vy*dt/16.7; p.vy+=0.035*dt/16.7; p.life-=p.decay*dt/16.7;
  }
  // timer
  if(G.running && !G.paused) G.elapsed=(performance.now()-G.startedAt)/1000;
  $("hud-time").textContent=fmtTime(G.elapsed);
  // screen shake on wall bump
  const wrap=$("board-wrap"), age=now-shakeT;
  wrap.style.transform = age<220 ? "translateX("+(Math.sin(age/18)*3*(1-age/220))+"px)" : "";
  draw(now);
}

/* Wire overlay-sheet buttons back into the game flow. */
setSheetHandlers({
  next:   () => newLevel(G.level + 1),
  replay: () => newLevel(G.level),
  fresh:  () => newLevel(G.level),
  resume: togglePause
});
