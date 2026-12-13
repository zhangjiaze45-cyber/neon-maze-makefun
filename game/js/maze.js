/* Maze generation (recursive backtracker + braiding) and
   BFS pathfinding used for par scores, hints and placement. */
import { rand, rngFloat, DIRS, OPP } from "./utils.js";

/* ---------------- Maze generation ----------------
   Cells carry wall flags; recursive backtracker carves a perfect
   maze, then "braiding" knocks out a few extra walls so there
   are loops (more fun to speed-run, fewer dead-end traps).     */
export function generateMaze(cols, rows, braid=0.10){
  const cells = [];
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++)
    cells.push({x,y,visited:false,walls:{up:true,down:true,left:true,right:true}});
  const at = (x,y)=> (x<0||y<0||x>=cols||y>=rows) ? null : cells[y*cols+x];
  const stack = [cells[0]]; cells[0].visited = true;
  while(stack.length){
    const cur = stack[stack.length-1];
    const opts = Object.keys(DIRS).filter(d=>{
      const n = at(cur.x+DIRS[d].x, cur.y+DIRS[d].y);
      return n && !n.visited;
    });
    if(!opts.length){ stack.pop(); continue; }
    const d = opts[rand(opts.length)];
    const nxt = at(cur.x+DIRS[d].x, cur.y+DIRS[d].y);
    cur.walls[d] = false; nxt.walls[OPP[d]] = false;
    nxt.visited = true; stack.push(nxt);
  }
  // braid: remove some dead-end walls to create loops
  for(const c of cells){
    const open = Object.values(c.walls).filter(w=>!w).length;
    if(open===1 && rngFloat()<braid){
      const closed = Object.keys(DIRS).filter(d=>{
        const n = at(c.x+DIRS[d].x, c.y+DIRS[d].y); return c.walls[d] && n;
      });
      if(closed.length){
        const d = closed[rand(closed.length)];
        c.walls[d] = false; at(c.x+DIRS[d].x, c.y+DIRS[d].y).walls[OPP[d]] = false;
      }
    }
  }
  return { cols, rows, cells, at };
}
/* BFS shortest path (used for par, hints, item placement) */
export function solve(maze, sx, sy, tx, ty){
  const key=(x,y)=>y*maze.cols+x, prev=new Map(), q=[[sx,sy]];
  prev.set(key(sx,sy), null);
  while(q.length){
    const [x,y]=q.shift();
    if(x===tx&&y===ty) break;
    const c=maze.at(x,y);
    for(const d of Object.keys(DIRS)){
      if(c.walls[d]) continue;
      const nx=x+DIRS[d].x, ny=y+DIRS[d].y;
      if(!prev.has(key(nx,ny))){ prev.set(key(nx,ny),[x,y]); q.push([nx,ny]); }
    }
  }
  if(!prev.has(key(tx,ty))) return [];
  const path=[]; let cur=[tx,ty];
  while(cur){ path.push({x:cur[0],y:cur[1]}); cur=prev.get(key(cur[0],cur[1])); }
  return path.reverse();
}
export function distances(maze, sx, sy){
  const dist=new Map(), q=[[sx,sy]]; dist.set(sy*maze.cols+sx,0);
  while(q.length){
    const [x,y]=q.shift(), d0=dist.get(y*maze.cols+x), c=maze.at(x,y);
    for(const d of Object.keys(DIRS)){
      if(c.walls[d]) continue;
      const nx=x+DIRS[d].x, ny=y+DIRS[d].y, k=ny*maze.cols+nx;
      if(!dist.has(k)){ dist.set(k,d0+1); q.push([nx,ny]); }
    }
  }
  return dist;
}
