/* Central game state: difficulty presets, the mutable G object
   every module reads/writes, and the localStorage wrapper. */
/* ---------------- Game state ---------------- */
export const DIFF = {
  easy:   { base:9,  growth:2, stars:2, hints:5, braid:.16, label:"Easy"   },
  normal: { base:11, growth:2, stars:3, hints:3, braid:.10, label:"Normal" },
  hard:   { base:13, growth:3, stars:5, hints:2, braid:.05, label:"Hard"   }
};
export const G = {
  level:1, diff:"normal", maze:null,
  player:{x:0,y:0,px:0,py:0},        // grid pos + pixel-interpolated pos
  goal:{x:0,y:0}, keyPos:null, hasKey:false,
  stars:[], starsGot:0,
  steps:0, startedAt:0, elapsed:0, running:false, paused:false, won:false,
  hintsLeft:3, hintPath:[], hintUntil:0,
  visited:new Set(), trail:[], particles:[],
  parSteps:0, parTime:0, moveQueue:[], animT:0
};
export const store = {
  get(k,d){ try{ const v=localStorage.getItem("neon-maze:"+k); return v?JSON.parse(v):d; }catch(e){ return d; } },
  set(k,v){ try{ localStorage.setItem("neon-maze:"+k, JSON.stringify(v)); }catch(e){} }
};
