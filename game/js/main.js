/* NEON LABYRINTH entry point: start level 1, wire input,
   start the ambient starfield and the main loop. A ?seed=N URL
   reproduces a maze; ?shot=<scene> stages a screenshot scene. */
import { setSeed } from "./utils.js";
import { newLevel, tryMove, useHint, loop } from "./game.js";
import { togglePause } from "./ui.js";
import { initInput } from "./input.js";
import { initStarfield } from "./render.js";

const params = new URLSearchParams(location.search);
if(params.has("seed")) setSeed(Number(params.get("seed")) || 1);

initStarfield();
initInput({ tryMove, togglePause, useHint, newLevel });
newLevel(1);
requestAnimationFrame(loop);

if(params.has("shot")){
  const { stageShot } = await import("./shots.js");
  stageShot(params.get("shot"));
}
