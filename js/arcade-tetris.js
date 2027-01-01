(()=>{"use strict";
const canvas=document.getElementById("tetris-canvas"),ctx=canvas.getContext("2d"),nextCanvas=document.getElementById("tetris-next"),nctx=nextCanvas.getContext("2d");
const W=10,H=20,S=30,colors=[null,"#55c8d7","#397bd5","#e69a42","#e5ca4c","#58bd83","#a875d5","#df6e79"];
const shapes=[[[1,1,1,1]],[[2,0,0],[2,2,2]],[[0,0,3],[3,3,3]],[[4,4],[4,4]],[[0,5,5],[5,5,0]],[[0,6,0],[6,6,6]],[[7,7,0],[0,7,7]]];
const $=id=>document.getElementById(id);let board,piece,next,score,lines,level,best=Number(localStorage.getItem("aerohost_tetris_best")||0),running=false,paused=false,over=false,last=0,drop=0,raf=0;
$("tetris-best").textContent=best;
function matrix(){return Array.from({length:H},()=>Array(W).fill(0))}
function randomPiece(){const i=Math.floor(Math.random()*shapes.length);return {m:shapes[i].map(r=>r.slice()),x:3,y:0}}
function collide(p,dx=0,dy=0,m=p.m){return m.some((row,y)=>row.some((v,x)=>v&&(board[p.y+y+dy]?.[p.x+x+dx]===undefined||board[p.y+y+dy][p.x+x+dx])))}
function merge(){piece.m.forEach((r,y)=>r.forEach((v,x)=>{if(v&&board[piece.y+y])board[piece.y+y][piece.x+x]=v}))}
function rotate(m){return m[0].map((_,x)=>m.map(r=>r[x]).reverse())}
function spawn(){piece=next;piece.x=3;piece.y=0;next=randomPiece();drawNext();if(collide(piece)){finish()}}
function updateStats(){ $("tetris-score").textContent=score;$("tetris-lines").textContent=lines;$("tetris-level").textContent=level;$("tetris-best").textContent=best}
function sound(k){if(window.AeroHostArcadeAudio)window.AeroHostArcadeAudio.play(k)}
function clearRows(){let count=0;for(let y=H-1;y>=0;y--){if(board[y].every(Boolean)){board.splice(y,1);board.unshift(Array(W).fill(0));count++;y++}}if(count){lines+=count;score+=[0,100,300,500,800][count]*level;level=1+Math.floor(lines/10);sound("level");if(window.AeroHostArcadeAchievements)window.AeroHostArcadeAchievements.record("tetris-lines",{lines,score})}}
function lock(){merge();clearRows();updateStats();spawn()}
function drawCell(c,x,y,size=S){if(!c)return;ctx.fillStyle=colors[c];ctx.fillRect(x*size+1,y*size+1,size-2,size-2);ctx.fillStyle="#ffffff35";ctx.fillRect(x*size+3,y*size+3,size-6,4);ctx.strokeStyle="#18344a35";ctx.strokeRect(x*size+1.5,y*size+1.5,size-3,size-3)}
function draw(){ctx.fillStyle="#101e30";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.strokeStyle="#ffffff0b";for(let x=0;x<=W;x++){ctx.beginPath();ctx.moveTo(x*S,0);ctx.lineTo(x*S,600);ctx.stroke()}for(let y=0;y<=H;y++){ctx.beginPath();ctx.moveTo(0,y*S);ctx.lineTo(300,y*S);ctx.stroke()}board.forEach((r,y)=>r.forEach((v,x)=>drawCell(v,x,y)));if(piece)piece.m.forEach((r,y)=>r.forEach((v,x)=>{if(v)drawCell(v,piece.x+x,piece.y+y)}))}
function drawNext(){nctx.fillStyle="#101e30";nctx.fillRect(0,0,120,120);const m=next.m,size=24,ox=(120-m[0].length*size)/2,oy=(120-m.length*size)/2;m.forEach((r,y)=>r.forEach((v,x)=>{if(v){nctx.fillStyle=colors[v];nctx.fillRect(ox+x*size+1,oy+y*size+1,size-2,size-2);nctx.fillStyle="#ffffff35";nctx.fillRect(ox+x*size+3,oy+y*size+3,size-6,3)}}))}
function move(dx,dy){if(!running||paused||over)return;if(!collide(piece,dx,dy)){piece.x+=dx;piece.y+=dy;if(dy)sound("move");draw();return true}if(dy>0){lock();draw()}return false}
function turn(){if(!running||paused||over)return;const m=rotate(piece.m);for(const kick of [0,-1,1,-2,2])if(!collide(piece,kick,0,m)){piece.m=m;piece.x+=kick;sound("rotate");draw();return}}
function hardDrop(){if(!running||paused||over)return;let d=0;while(!collide(piece,0,1)){piece.y++;d++}score+=d*2;lock();updateStats();sound("drop");draw()}
function finish(){running=false;over=true;cancelAnimationFrame(raf);if(score>best){best=score;localStorage.setItem("aerohost_tetris_best",best)}updateStats();$("tetris-status").textContent="GAME OVER";$("tetris-overlay-title").textContent="Game over!";$("tetris-overlay-text").textContent="You scored "+score+" points and cleared "+lines+" lines.";showOverlay(true);sound("lose");if(window.AeroHostArcadeAchievements)window.AeroHostArcadeAchievements.record("tetris-end",{score,lines})}
function showOverlay(v){$("tetris-overlay").classList.toggle("hidden",!v)}
function start(){cancelAnimationFrame(raf);board=matrix();score=0;lines=0;level=1;over=false;paused=false;running=true;piece=randomPiece();next=randomPiece();drop=0;last=0;updateStats();drawNext();$("tetris-status").textContent="PLAYING";$("tetris-pause").textContent="Pause";showOverlay(false);draw();raf=requestAnimationFrame(loop)}
function togglePause(){if(!running||over)return;paused=!paused;$("tetris-pause").textContent=paused?"Resume":"Pause";$("tetris-status").textContent=paused?"PAUSED":"PLAYING";if(!paused){last=0;raf=requestAnimationFrame(loop)}else cancelAnimationFrame(raf);draw()}
function loop(t){if(!running||paused)return;const dt=t-last;last=t;drop+=dt;if(drop>Math.max(90,800-(level-1)*65)){move(0,1);drop=0}draw();raf=requestAnimationFrame(loop)}
function key(e){const k=e.key;if(["ArrowLeft","ArrowRight","ArrowDown","ArrowUp"," ","a","A","d","D","s","S","w","W"].includes(k))e.preventDefault();if(k==="ArrowLeft"||k.toLowerCase()==="a")move(-1,0);else if(k==="ArrowRight"||k.toLowerCase()==="d")move(1,0);else if(k==="ArrowDown"||k.toLowerCase()==="s")move(0,1);else if(k==="ArrowUp"||k.toLowerCase()==="w")turn();else if(k===" ")hardDrop();else if(k.toLowerCase()==="p")togglePause()}
document.addEventListener("keydown",key);$("tetris-start").onclick=start;$("tetris-overlay-start").onclick=start;$("tetris-restart").onclick=start;$("tetris-pause").onclick=togglePause;
document.querySelectorAll("[data-tetris]").forEach(b=>b.addEventListener("click",()=>({left:()=>move(-1,0),right:()=>move(1,0),down:()=>move(0,1),rotate:turn,drop:hardDrop}[b.dataset.tetris]())));
board=matrix();piece=null;next=randomPiece();drawNext();draw();
})();