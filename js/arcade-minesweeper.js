(()=>{"use strict";
const root=document.getElementById("minesweeper");if(!root)return;
const grid=root.querySelector("#mine-grid"),status=root.querySelector("#mine-status"),timeEl=root.querySelector("#mine-time"),flagEl=root.querySelector("#mine-flags"),face=root.querySelector("#mine-face"),modeBtn=root.querySelector("#mine-flag-mode"),resetBtn=root.querySelector("#mine-reset"),levelSel=root.querySelector("#mine-level"),hintBtn=root.querySelector("#mine-hint");
const presets={beginner:[9,9,10],intermediate:[16,16,40],expert:[16,30,99]};
let rows,cols,mines,board,revealed,flags,ended,started,seconds,timer,flagMode=false,hintIndex=-1;
function setup(){clearInterval(timer);[rows,cols,mines]=presets[levelSel.value];board=Array.from({length:rows*cols},()=>({mine:false,n:0,open:false,flag:false}));revealed=0;flags=0;ended=false;started=false;seconds=0;flagMode=false;grid.style.setProperty("--mine-cols",cols);grid.innerHTML="";grid.classList.toggle("wide",cols>12);grid.setAttribute("aria-label",rows+" by "+cols+" Minesweeper board");hintIndex=-1;status.textContent="Ready";timeEl.textContent="000";flagEl.textContent=String(mines);face.textContent="🙂";modeBtn.classList.remove("active");modeBtn.textContent="⚑ Flag mode: off";
for(let i=0;i<board.length;i++){const b=document.createElement("button");b.type="button";b.className="mine-cell";b.dataset.i=i;b.setAttribute("aria-label","Hidden tile");b.addEventListener("click",()=>tap(i));b.addEventListener("contextmenu",e=>{e.preventDefault();toggleFlag(i)});grid.appendChild(b)}}
function neighbors(i){const r=Math.floor(i/cols),c=i%cols,out=[];for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){if(!x&&!y)continue;const rr=r+y,cc=c+x;if(rr>=0&&rr<rows&&cc>=0&&cc<cols)out.push(rr*cols+cc)}return out}
function placeMines(safe){const excluded=new Set([safe,...neighbors(safe)]);let pool=board.map((_,i)=>i).filter(i=>!excluded.has(i));if(pool.length<mines)pool=board.map((_,i)=>i).filter(i=>i!==safe);for(let n=0;n<mines;n++){const k=Math.floor(Math.random()*pool.length),i=pool.splice(k,1)[0];board[i].mine=true}board.forEach((v,i)=>{if(!v.mine)v.n=neighbors(i).filter(j=>board[j].mine).length})}
function startClock(){if(started)return;started=true;status.textContent="Playing";timer=setInterval(()=>{seconds=Math.min(999,seconds+1);timeEl.textContent=String(seconds).padStart(3,"0")},1000)}
function paint(i){const b=grid.children[i],v=board[i];b.classList.toggle("open",v.open);b.classList.toggle("flagged",v.flag);b.classList.toggle("hint-safe",i===hintIndex&&v.open===false);b.classList.toggle("numbered",v.open&&v.n>0&&!v.mine);for(let n=1;n<=8;n++)b.classList.toggle("number-"+n,v.open&&v.n===n);b.textContent=v.flag?"🚩":v.open?(v.mine?"💣":v.n||""):"";b.disabled=v.open||ended;b.setAttribute("aria-label",v.flag?"Flagged tile":v.open?(v.mine?"Mine":v.n?v.n+" nearby mines":"Empty revealed tile"):"Hidden tile")}
function toggleFlag(i){if(ended||board[i].open)return;const v=board[i];if(!v.flag&&flags>=mines)return;v.flag=!v.flag;flags+=v.flag?1:-1;flagEl.textContent=String(mines-flags);paint(i)}
function reveal(i){const v=board[i];if(v.open||v.flag||ended)return;v.open=true;revealed++;paint(i);if(v.n===0&&!v.mine)neighbors(i).forEach(j=>{if(!board[j].open&&!board[j].flag)reveal(j)})}
function finish(won){ended=true;clearInterval(timer);status.textContent=won?"Board cleared!":"Mine hit";face.textContent=won?"😎":"😵";if(!won){board.forEach((v,i)=>{if(v.mine){v.open=true;paint(i)}});const wrong=board.findIndex(v=>v.flag&&!v.mine);if(wrong>=0){grid.children[wrong].textContent="❌";grid.children[wrong].classList.add("wrong-flag")}}else{status.textContent="You won in "+seconds+" seconds!"}}
function tap(i){if(ended||board[i].open)return;if(flagMode){toggleFlag(i);return}if(board[i].flag)return;if(!started){placeMines(i);startClock()}if(board[i].mine){board[i].open=true;paint(i);finish(false);return}reveal(i);if(revealed===board.length-mines)finish(true)}

function getHint(){
 if(!started)return null;
 const hidden=board.map((v,i)=>!v.open&&!v.flag?i:-1).filter(i=>i>=0);
 const constraints=[];
 for(let i=0;i<board.length;i++){
  const v=board[i];if(!v.open||!v.n)continue;
  const near=neighbors(i),unknown=near.filter(j=>!board[j].open&&!board[j].flag),marked=near.filter(j=>board[j].flag).length;
  const need=v.n-marked;if(unknown.length)constraints.push({cells:unknown,need,source:i});
  if(unknown.length&&need===0)return {index:unknown[0],kind:"safe",why:"This number already has all its mines flagged, so its other covered neighbors are safe."};
  if(unknown.length&&need===unknown.length)return {index:unknown[0],kind:"mine",why:"Every covered neighbor of this number must be a mine. Flag this tile."};
 }
 const remaining=mines-flags;
 if(hidden.length&&remaining===0)return {index:hidden[0],kind:"safe",why:"All mines are already accounted for by your flags. The remaining covered tiles are safe."};
 if(hidden.length&&remaining===hidden.length)return {index:hidden[0],kind:"mine",why:"Every remaining covered tile must contain a mine."};
 for(let a=0;a<constraints.length;a++)for(let b=0;b<constraints.length;b++){
  if(a===b)continue;
  const A=constraints[a],B=constraints[b],setA=new Set(A.cells);
  if(A.cells.length>=B.cells.length||!B.cells.every(x=>setA.has(x)))continue;
  const diff=A.cells.filter(x=>!B.cells.includes(x)),need=A.need-B.need;
  if(diff.length&&need===0)return {index:diff[0],kind:"safe",why:"Comparing two nearby number clues shows this tile cannot contain a mine."};
  if(diff.length&&need===diff.length)return {index:diff[0],kind:"mine",why:"Comparing two nearby number clues shows this tile must contain a mine."};
 }
 return null;
}
function showHint(){
 if(ended){status.textContent="Start a new board to use hints.";return}
 if(!started){status.textContent="Reveal a tile first. Then I can analyze the clues.";return}
 const hint=getHint();
 if(!hint){status.textContent="No guaranteed move found. Try flagging confirmed mines or revealing another area.";return}
 hintIndex=hint.index;Array.from(grid.children).forEach((_,i)=>{if(i===hintIndex)paint(i)});
 const cell=grid.children[hintIndex];cell.scrollIntoView({block:"nearest",inline:"nearest",behavior:"smooth"});
 status.textContent=(hint.kind==="safe"?"✓ SAFE TILE: ":"⚑ LIKELY MINE: ")+hint.why;
}
hintBtn.addEventListener("click",showHint);face.addEventListener("click",setup);modeBtn.addEventListener("click",()=>{flagMode=!flagMode;modeBtn.classList.toggle("active",flagMode);modeBtn.textContent="⚑ Flag mode: "+(flagMode?"on":"off")});resetBtn.addEventListener("click",setup);levelSel.addEventListener("change",setup);setup();
})();