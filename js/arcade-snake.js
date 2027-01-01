(function(){
  "use strict";
  const root=document.getElementById("snake-game");
  if(!root)return;
  const canvas=root.querySelector("#snake-canvas"),ctx=canvas.getContext("2d");
  const size=24,cell=20,total=size*cell;
  let snake,food,dir,nextDir,score,high=Number(localStorage.getItem("aerohost_snake_high")||0),timer=null,started=false,paused=false,over=false,speed=145;
  const scoreEl=root.querySelector("#snake-score"),highEl=root.querySelector("#snake-high"),status=root.querySelector("#snake-status"),overlay=root.querySelector("#snake-overlay"),overlayTitle=root.querySelector("#snake-overlay-title"),overlayText=root.querySelector("#snake-overlay-text"),startBtn=root.querySelector("#snake-start"),pauseBtn=root.querySelector("#snake-pause");
  highEl.textContent=high;
  function placeFood(){let p;do{p={x:Math.floor(Math.random()*size),y:Math.floor(Math.random()*size)}}while(snake.some(s=>s.x===p.x&&s.y===p.y));return p}
  function reset(){clearInterval(timer);snake=[{x:8,y:12},{x:7,y:12},{x:6,y:12}];dir={x:1,y:0};nextDir={x:1,y:0};score=0;speed=145;food=placeFood();started=false;paused=false;over=false;scoreEl.textContent="0";status.textContent="Ready";pauseBtn.textContent="Pause";overlay.hidden=false;overlayTitle.textContent="Ready to play?";overlayText.textContent="Collect the glowing fruit. Don't hit the walls or yourself.";draw()}
  function draw(){
    ctx.fillStyle="#071b24";ctx.fillRect(0,0,total,total);
    ctx.strokeStyle="#ffffff0a";ctx.lineWidth=1;
    for(let i=0;i<=size;i++){ctx.beginPath();ctx.moveTo(i*cell,0);ctx.lineTo(i*cell,total);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i*cell);ctx.lineTo(total,i*cell);ctx.stroke()}
    ctx.fillStyle="#ff6b6b";ctx.beginPath();ctx.arc((food.x+.5)*cell,(food.y+.5)*cell,cell*.36,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#ffb0a8";ctx.beginPath();ctx.arc((food.x+.38)*cell,(food.y+.36)*cell,cell*.1,0,Math.PI*2);ctx.fill();
    snake.forEach((p,i)=>{const pad=i?2:1;ctx.fillStyle=i?"#39c987":"#8af0b7";ctx.beginPath();ctx.roundRect(p.x*cell+pad,p.y*cell+pad,cell-pad*2,cell-pad*2,5);ctx.fill();if(!i){ctx.fillStyle="#063b2a";const ex=p.x*cell+(dir.x===1?14:dir.x===-1?5:dir.x===0?6:6),ey=p.y*cell+(dir.y===1?14:dir.y===-1?5:6);ctx.beginPath();ctx.arc(ex,ey,1.7,0,Math.PI*2);ctx.arc(ex+(dir.y?6:0),ey+(dir.x?6:0),1.7,0,Math.PI*2);ctx.fill()}});
  }
  function finish(){clearInterval(timer);timer=null;over=true;started=false;if(window.AeroHostArcadeAchievements)window.AeroHostArcadeAchievements.record("snake-end",{score});if(window.AeroHostArcadeAudio)window.AeroHostArcadeAudio.play("lose");status.textContent="Game over";overlay.hidden=false;overlayTitle.textContent="Game over!";overlayText.textContent="You scored "+score+". Ready for another round?";startBtn.textContent="Play again"}
  function tick(){dir=nextDir;const head={x:snake[0].x+dir.x,y:snake[0].y+dir.y};const eating=head.x===food.x&&head.y===food.y;const body=eating?snake:snake.slice(0,-1);if(head.x<0||head.x>=size||head.y<0||head.y>=size||body.some(p=>p.x===head.x&&p.y===head.y)){finish();return}snake.unshift(head);if(eating){score+=10;scoreEl.textContent=score;if(window.AeroHostArcadeAchievements)window.AeroHostArcadeAchievements.record("snake-food",{score});if(window.AeroHostArcadeAudio)window.AeroHostArcadeAudio.play("eat");food=placeFood();if(score>high){high=score;localStorage.setItem("aerohost_snake_high",String(high));highEl.textContent=high}if(speed>70){speed-=4;clearInterval(timer);timer=setInterval(tick,speed)}}else snake.pop();draw()}
  function start(){if(over)reset();if(started&&!paused)return;started=true;paused=false;overlay.hidden=true;status.textContent="Playing";pauseBtn.textContent="Pause";clearInterval(timer);timer=setInterval(tick,speed)}
  function pause(){if(!started)return;if(paused){start();return}paused=true;clearInterval(timer);timer=null;status.textContent="Paused";pauseBtn.textContent="Resume";overlay.hidden=false;overlayTitle.textContent="Paused";overlayText.textContent="Take your time. Your score is "+score+".";startBtn.textContent="Resume"}
  function turn(x,y){if(!started||paused||over)return;if(x===-dir.x&&y===-dir.y)return;nextDir={x,y}}
  document.addEventListener("keydown",e=>{const map={ArrowUp:[0,-1],w:[0,-1],W:[0,-1],ArrowDown:[0,1],s:[0,1],S:[0,1],ArrowLeft:[-1,0],a:[-1,0],A:[-1,0],ArrowRight:[1,0],d:[1,0],D:[1,0]};const v=map[e.key];if(v&&root.offsetParent!==null){e.preventDefault();turn(v[0],v[1])}if((e.key===" "||e.key==="Escape")&&root.offsetParent!==null){e.preventDefault();if(started)pause();else if(!over)start()}});
  root.querySelectorAll("[data-dir]").forEach(b=>b.addEventListener("click",()=>{const [x,y]=b.dataset.dir.split(",").map(Number);turn(x,y)}));
  startBtn.addEventListener("click",()=>{if(paused){start();return}start()});pauseBtn.addEventListener("click",pause);root.querySelector("#snake-restart").addEventListener("click",()=>{reset();start()});
  const backBtn=root.querySelector("#snake-back");
  if(backBtn)backBtn.addEventListener("click",()=>{clearInterval(timer);timer=null;root.hidden=true;const library=document.querySelector(".snake-library");if(library)library.hidden=false;});
  const launcher=document.querySelector("[data-launch-snake]");
  if(launcher)launcher.addEventListener("click",()=>{document.querySelector(".snake-library").hidden=true;root.hidden=false;reset();});
  reset();
})();