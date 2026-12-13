/* Player input (keyboard, touch swipe, on-screen d-pad) and
   control-deck wiring. Game actions arrive as callbacks. */
import { $ } from "./utils.js";
import { G } from "./state.js";
import { SFX } from "./audio.js";

export function initInput({ tryMove, togglePause, useHint, newLevel }){
/* ---------------- Input: keyboard / swipe / d-pad ---------------- */
const KEYMAP={ArrowUp:"up",KeyW:"up",ArrowDown:"down",KeyS:"down",
              ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right"};
const held=new Set();
addEventListener("keydown",e=>{
  if(KEYMAP[e.code]){ e.preventDefault(); SFX.ensure();
    if(!held.has(e.code)){ held.add(e.code); tryMove(KEYMAP[e.code]); } }
  else if(e.code==="Space"||e.code==="KeyP"){ e.preventDefault(); togglePause(); }
  else if(e.code==="KeyH") useHint();
  else if(e.code==="KeyR") newLevel(G.level);
});
addEventListener("keyup",e=>held.delete(e.code));
// hold-to-move repeat
setInterval(()=>{ if(held.size && !G.paused && !G.won){
  const code=[...held].pop(); tryMove(KEYMAP[code]); } },130);

let touchStart=null;
$("board-wrap").addEventListener("touchstart",e=>{
  const t=e.changedTouches[0]; touchStart={x:t.clientX,y:t.clientY}; SFX.ensure();
},{passive:true});
$("board-wrap").addEventListener("touchmove",e=>{
  if(!touchStart) return;
  const t=e.changedTouches[0], dx=t.clientX-touchStart.x, dy=t.clientY-touchStart.y;
  if(Math.max(Math.abs(dx),Math.abs(dy))>26){
    tryMove(Math.abs(dx)>Math.abs(dy)? (dx>0?"right":"left") : (dy>0?"down":"up"));
    touchStart={x:t.clientX,y:t.clientY};
  }
  e.preventDefault();
},{passive:false});
document.querySelectorAll("#dpad button").forEach(b=>{
  const fire=e=>{ e.preventDefault(); SFX.ensure(); tryMove(b.dataset.dir); };
  b.addEventListener("touchstart",fire,{passive:false});
  b.addEventListener("mousedown",fire);
});

/* ---------------- Controls wiring ---------------- */
$("btn-pause").onclick=togglePause;
$("btn-restart").onclick=()=>{ SFX.click(); newLevel(G.level); };
$("btn-new").onclick=()=>{ SFX.click(); newLevel(G.level); };
$("btn-hint").onclick=useHint;
$("diff-seg").addEventListener("click",e=>{
  const b=e.target.closest("button"); if(!b) return;
  document.querySelectorAll("#diff-seg button").forEach(x=>x.classList.toggle("on",x===b));
  G.diff=b.dataset.diff; SFX.click(); newLevel(1);
});
$("opt-sound").onchange=e=>{ SFX.enabled=e.target.checked; if(SFX.enabled) SFX.click(); };
$("opt-map").onchange=e=>{ $("map-box").style.display=e.target.checked? "":"none"; };
$("opt-fog").onchange=()=>SFX.click();
$("opt-trail").onchange=()=>SFX.click();
addEventListener("pointerdown",()=>SFX.ensure(),{once:true});
}
