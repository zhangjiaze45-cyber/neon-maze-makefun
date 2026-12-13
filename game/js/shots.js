/* Screenshot scenes behind ?shot=cover|fog|win|hard&seed=N.
   Each scene starts a real level from the seed and walks the orb
   along the true BFS route (collecting whatever it passes), so the
   frame is exactly what mid-game play looks like — the same seed
   always stages the same frame. Used to take the entry screenshots
   listed in shots.json; normal play never loads this module. */
import { $ } from "./utils.js";
import { G } from "./state.js";
import { solve } from "./maze.js";
import { newLevel, useHint, winLevel } from "./game.js";
import { syncHUD } from "./ui.js";

/* Walk the orb along `path` (array of cells), updating visited,
   trail, steps and pickups exactly as step-by-step play would. */
function walk(path){
  for(const cell of path){
    G.player.x = cell.x; G.player.y = cell.y;
    G.player.px = cell.x; G.player.py = cell.y;
    G.visited.add(cell.x+","+cell.y);
    G.trail.push({x:cell.x, y:cell.y});
    if(G.trail.length>60) G.trail.shift();
    for(const st of G.stars)
      if(!st.got && st.x===cell.x && st.y===cell.y){ st.got=true; G.starsGot++; }
    if(!G.hasKey && G.keyPos && G.keyPos.x===cell.x && G.keyPos.y===cell.y)
      G.hasKey = true;
  }
  G.steps = Math.max(0, path.length-1);
  G.elapsed = G.steps*0.42;
  G.running = true;
  G.startedAt = performance.now() - G.elapsed*1000;
}

function setDifficulty(diff){
  G.diff = diff;
  document.querySelectorAll("#diff-seg button")
    .forEach(b=>b.classList.toggle("on", b.dataset.diff===diff));
}

export function stageShot(name){
  if(name==="hard"){
    // Deep into a Hard run: big maze, long trail, minimap filled in.
    setDifficulty("hard");
    newLevel(8);
    const toKey = solve(G.maze, 0, 0, G.keyPos.x, G.keyPos.y);
    walk(toKey.slice(0, Math.floor(toKey.length*0.72)));
  } else if(name==="fog"){
    // Fog of war: only the orb's neighbourhood is lit.
    setDifficulty("normal");
    newLevel(5);
    $("opt-fog").checked = true;
    const toKey = solve(G.maze, 0, 0, G.keyPos.x, G.keyPos.y);
    walk(toKey.slice(0, Math.floor(toKey.length*0.55)));
  } else if(name==="win"){
    // Full clear: key route then portal route, real win sheet.
    setDifficulty("normal");
    newLevel(2);
    const toKey  = solve(G.maze, 0, 0, G.keyPos.x, G.keyPos.y);
    const toGoal = solve(G.maze, G.keyPos.x, G.keyPos.y, G.goal.x, G.goal.y);
    walk([...toKey, ...toGoal.slice(1)]);
    G.elapsed = G.parTime*0.9;
    G.startedAt = performance.now() - G.elapsed*1000;
    winLevel();
  } else {
    // cover: mid-run on level 3 with the hint path revealed.
    setDifficulty("normal");
    newLevel(3);
    const toKey = solve(G.maze, 0, 0, G.keyPos.x, G.keyPos.y);
    walk(toKey.slice(0, Math.floor(toKey.length*0.58)));
    useHint();
  }
  syncHUD();
  // Let particles/portal animation settle, then signal the shooter.
  setTimeout(()=>{ window.__shotReady = true; }, 900);
}
