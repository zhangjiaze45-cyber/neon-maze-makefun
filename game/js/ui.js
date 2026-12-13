/* DOM UI: mission HUD, overlay sheets (win/pause), toasts. */
import { $ } from "./utils.js";
import { DIFF, G, store } from "./state.js";
import { SFX } from "./audio.js";

/* Callbacks into game.js, registered once at boot so this
   module does not need to import game.js (no cycles). */
let sheetHandlers = {};
export function setSheetHandlers(handlers){ sheetHandlers = handlers; }

/* ---------------- HUD / overlay / toast ---------------- */
export function fmtTime(sec){
  const m=Math.floor(sec/60), s=sec-m*60;
  return m+":"+(s<10?"0":"")+s.toFixed(1);
}
export function syncHUD(){
  $("hud-level").textContent=G.level;
  $("hud-steps").textContent=G.steps;
  $("hud-stars").textContent=G.starsGot+" / "+G.stars.length;
  $("hint-left").textContent=G.hintsLeft;
  $("btn-hint").disabled=G.hintsLeft<=0;
  $("level-pill").textContent="LEVEL "+G.level+" · "+G.maze.cols+" × "+G.maze.rows+" · "+DIFF[G.diff].label.toUpperCase();
  $("par-steps").textContent=G.parSteps;
  $("par-time").textContent=fmtTime(G.parTime);
  const pct=Math.round(G.visited.size/(G.maze.cols*G.maze.rows)*100);
  $("explore-pct").textContent=pct+"%";
  $("explore-bar").style.width=pct+"%";
  const best=store.get("best:"+G.diff+":"+G.level,null);
  $("best-line").innerHTML="Best on this level: <b>"+
    (best? fmtTime(best.time)+" · "+best.steps+" steps" : "—")+
    "</b><br>Levels cleared: <b>"+store.get("cleared",0)+"</b>";
}
export function showSheet(html){
  $("sheet").innerHTML=html; $("overlay").classList.add("show");
  const next=$("btn-next"), replay=$("btn-replay"), fresh=$("btn-menu-new"), resume=$("btn-resume");
  if(next) next.onclick=()=>{ SFX.click(); sheetHandlers.next?.(); };
  if(replay) replay.onclick=()=>{ SFX.click(); sheetHandlers.replay?.(); };
  if(fresh) fresh.onclick=()=>{ SFX.click(); sheetHandlers.fresh?.(); };
  if(resume) resume.onclick=()=>sheetHandlers.resume?.();
}
export function hideOverlay(){ $("overlay").classList.remove("show"); }
let toastTimer=0;
export function toast(msg){
  const t=$("toast"); t.textContent=msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove("show"),2400);
}
export function togglePause(){
  if(G.won) return;
  G.paused=!G.paused; SFX.click();
  $("btn-pause").textContent=G.paused? "▶ Resume":"⏸ Pause";
  if(G.paused){
    if(G.running) G.elapsed=(performance.now()-G.startedAt)/1000;
    showSheet('<div class="trophy">⏸</div><h3>Paused</h3>'+
      '<p>Level '+G.level+' · '+fmtTime(G.elapsed)+' · '+G.steps+' steps</p>'+
      '<div style="height:10px"></div><button class="btn primary" id="btn-resume">▶ Resume</button>');
  } else {
    hideOverlay();
    if(G.running) G.startedAt=performance.now()-G.elapsed*1000;
  }
}
