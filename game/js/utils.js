/* Shared constants and tiny helpers used across modules. */
export const $ = id => document.getElementById(id);
export const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
/* Seedable RNG (mulberry32) so a ?seed= URL reproduces the same
   maze — used by the screenshot scenes; unseeded play is random. */
let rngState = (Math.random()*4294967296) >>> 0;
export function setSeed(seed){ rngState = (seed>>>0) || 1; }
export function rngFloat(){
  rngState = (rngState + 0x6D2B79F5) >>> 0;
  let t = rngState;
  t = Math.imul(t ^ (t>>>15), t | 1);
  t ^= t + Math.imul(t ^ (t>>>7), t | 61);
  return ((t ^ (t>>>14)) >>> 0) / 4294967296;
}
export const rand  = n => Math.floor(rngFloat()*n);
export const DIRS  = { up:{x:0,y:-1}, down:{x:0,y:1}, left:{x:-1,y:0}, right:{x:1,y:0} };
export const OPP   = { up:"down", down:"up", left:"right", right:"left" };
