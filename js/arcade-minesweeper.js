(()=>{"use strict";
const root=document.getElementById("minesweeper");if(!root)return;
const grid=root.querySelector("#mine-grid"),status=root.querySelector("#mine-status"),timeEl=root.querySelector("#mine-time"),flagEl=root.querySelector("#mine-flags"),face=root.querySelector("#mine-face"),modeBtn=root.querySelector("#mine-flag-mode"),resetBtn=root.querySelector("#mine-reset"),levelSel=root.querySelector("#mine-level"),hintBtn=root.querySelector("#mine-hint");
const bestEl=root.querySelector("#mine-best"),streakEl=root.querySelector("#mine-streak"),progressEl=root.querySelector("#mine-progress"),progressLabel=root.querySelector("#mine-progress-label");
const presets={beginner:[9,9,10],intermediate:[16,16,40],expert:[16,30,99]};
let rows,cols,mines,board,revealed,flags,ended,started,seconds,timer,flagMode=false,hintTiles=new Map(),pressTimer=null,longPressed=false;
function readStats(){try{return JSON.parse(localStorage.getItem("aerohost_minesweeper_stats")||"{}")}catch(_){return {}}}
function writeStats(stats){try{localStorage.setItem("aerohost_minesweeper_stats",JSON.stringify(stats))}catch(_){}}
function fmtTime(n){return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0")}
function updateStats(){const st=readStats(),best=st.best&&st.best[levelSel.value];bestEl.textContent=best==null?"--:--":fmtTime(best);streakEl.textContent=(st.streak||0)+" 🔥"}
function updateProgress(){const total=rows*cols-mines,pct=Math.round(revealed/total*100);progressEl.style.width=pct+"%";progressLabel.textContent=pct+"%"}
function setup(){clearInterval(timer);[rows,cols,mines]=presets[levelSel.value];board=Array.from({length:rows*cols},()=>({mine:false,n:0,open:false,flag:false}));revealed=0;flags=0;ended=false;started=false;seconds=0;flagMode=false;grid.style.setProperty("--mine-cols",cols);grid.innerHTML="";grid.classList.toggle("wide",cols>12);grid.setAttribute("aria-label",rows+" by "+cols+" Minesweeper board");hintTiles.clear();status.textContent="Ready";updateProgress();updateStats();timeEl.textContent="000";flagEl.textContent=String(mines);face.textContent="🙂";modeBtn.classList.remove("active");modeBtn.textContent="⚑ Flag mode: off";
for(let i=0;i<board.length;i++){const b=document.createElement("button");b.type="button";b.className="mine-cell";b.dataset.i=i;b.setAttribute("aria-label","Hidden tile");b.addEventListener("click",()=>{if(!longPressed)tap(i);longPressed=false});b.addEventListener("contextmenu",e=>{e.preventDefault();toggleFlag(i)});b.addEventListener("pointerdown",e=>{if(e.pointerType==="touch"){longPressed=false;pressTimer=setTimeout(()=>{longPressed=true;toggleFlag(i)},480)}});b.addEventListener("pointerup",()=>clearTimeout(pressTimer));b.addEventListener("pointercancel",()=>clearTimeout(pressTimer));grid.appendChild(b)}}
function neighbors(i){const r=Math.floor(i/cols),c=i%cols,out=[];for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){if(!x&&!y)continue;const rr=r+y,cc=c+x;if(rr>=0&&rr<rows&&cc>=0&&cc<cols)out.push(rr*cols+cc)}return out}
function placeMines(safe){const excluded=new Set([safe,...neighbors(safe)]);let pool=board.map((_,i)=>i).filter(i=>!excluded.has(i));if(pool.length<mines)pool=board.map((_,i)=>i).filter(i=>i!==safe);for(let n=0;n<mines;n++){const k=Math.floor(Math.random()*pool.length),i=pool.splice(k,1)[0];board[i].mine=true}board.forEach((v,i)=>{if(!v.mine)v.n=neighbors(i).filter(j=>board[j].mine).length})}
function startClock(){if(started)return;started=true;status.textContent="Playing";timer=setInterval(()=>{seconds=Math.min(999,seconds+1);timeEl.textContent=String(seconds).padStart(3,"0")},1000)}
function paint(i){const b=grid.children[i],v=board[i];b.classList.toggle("open",v.open);b.classList.toggle("flagged",v.flag);b.classList.toggle("hint-safe",hintTiles.get(i)==="safe"&&!v.open);b.classList.toggle("hint-mine",hintTiles.get(i)==="mine"&&!v.open);b.classList.toggle("numbered",v.open&&v.n>0&&!v.mine);for(let n=1;n<=8;n++)b.classList.toggle("number-"+n,v.open&&v.n===n);b.textContent=v.flag?"🚩":v.open?(v.mine?"💣":v.n||""):"";b.disabled=ended;b.setAttribute("aria-label",v.flag?"Flagged tile":v.open?(v.mine?"Mine":v.n?v.n+" nearby mines":"Empty revealed tile"):"Hidden tile")}
function toggleFlag(i){if(ended||board[i].open)return;if(window.AeroHostArcadeAudio)window.AeroHostArcadeAudio.play("flag");hintTiles.clear();Array.from(grid.children).forEach((_,j)=>paint(j));const v=board[i];if(!v.flag&&flags>=mines)return;v.flag=!v.flag;flags+=v.flag?1:-1;flagEl.textContent=String(mines-flags);paint(i)}
function reveal(i){const v=board[i];if(v.open||v.flag||ended)return;if(window.AeroHostArcadeAudio)window.AeroHostArcadeAudio.play("reveal");v.open=true;revealed++;paint(i);updateProgress();if(v.n===0&&!v.mine)neighbors(i).forEach(j=>{if(!board[j].open&&!board[j].flag)reveal(j)})}
function finish(won){ended=true;clearInterval(timer);status.textContent=won?"Board cleared!":"Mine hit";face.textContent=won?"😎":"😵";const st=readStats();if(window.AeroHostArcadeAudio)window.AeroHostArcadeAudio.play(won?"win":"lose");if(won){if(window.AeroHostArcadeAchievements)window.AeroHostArcadeAchievements.record("minesweeper-win",{difficulty:levelSel.value,seconds});st.streak=(st.streak||0)+1;st.best=st.best||{};if(st.best[levelSel.value]==null||seconds<st.best[levelSel.value])st.best[levelSel.value]=seconds;status.textContent="🎉 Cleared in "+fmtTime(seconds)+"!";}else{st.streak=0;}writeStats(st);updateStats();if(!won){board.forEach((v,i)=>{if(v.mine){v.open=true;paint(i)}});const wrong=board.findIndex(v=>v.flag&&!v.mine);if(wrong>=0){grid.children[wrong].textContent="❌";grid.children[wrong].classList.add("wrong-flag")}}else{status.textContent="You won in "+seconds+" seconds!"}}
function chord(i){const v=board[i];if(!v.open||!v.n||ended)return;const near=neighbors(i),marked=near.filter(j=>board[j].flag).length;if(marked!==v.n){status.textContent="This number needs "+v.n+" flag"+(v.n===1?"":"s")+" around it before chord reveal.";return}const targets=near.filter(j=>!board[j].open&&!board[j].flag);for(const j of targets){if(board[j].mine){board[j].open=true;paint(j);finish(false);return}reveal(j)}if(revealed===board.length-mines)finish(true)}
function tap(i){if(ended)return;if(board[i].open){chord(i);return}hintTiles.clear();Array.from(grid.children).forEach((_,j)=>paint(j));if(flagMode){toggleFlag(i);return}if(board[i].flag)return;if(!started){placeMines(i);startClock()}if(board[i].mine){board[i].open=true;paint(i);finish(false);return}reveal(i);if(revealed===board.length-mines)finish(true)}

function getHints(){
 if(!started)return [];
 const hidden=board.map((v,i)=>!v.open&&!v.flag?i:-1).filter(i=>i>=0);
 const deductions=new Map();
 const add=(index,kind,why)=>{if(deductions.has(index)){if(deductions.get(index).kind!==kind)deductions.delete(index);return}deductions.set(index,{index,kind,why})};
 const constraints=[];
 for(let i=0;i<board.length;i++){
  const v=board[i];if(!v.open||!v.n)continue;
  const near=neighbors(i),unknown=near.filter(j=>!board[j].open&&!board[j].flag),marked=near.filter(j=>board[j].flag).length;
  const need=v.n-marked;
  if(unknown.length)constraints.push({cells:unknown,need,source:i});
  if(unknown.length&&need===0)unknown.forEach(j=>add(j,"safe","A nearby number has all its mines flagged, so this tile is safe."));
  if(unknown.length&&need===unknown.length)unknown.forEach(j=>add(j,"mine","A nearby number proves every one of these covered tiles is a mine."));
 }
 const remaining=mines-flags;
 if(hidden.length&&remaining===0)hidden.forEach(j=>add(j,"safe","Every mine is already accounted for by your flags. This tile is safe."));
 if(hidden.length&&remaining===hidden.length)hidden.forEach(j=>add(j,"mine","Every remaining covered tile must be a mine."));
 for(let a=0;a<constraints.length;a++)for(let b=0;b<constraints.length;b++){
  if(a===b)continue;
  const A=constraints[a],B=constraints[b],setA=new Set(A.cells);
  if(A.cells.length>=B.cells.length||!B.cells.every(x=>setA.has(x)))continue;
  const diff=A.cells.filter(x=>!B.cells.includes(x)),need=A.need-B.need;
  if(!diff.length)continue;
  if(need===0)diff.forEach(j=>add(j,"safe","Comparing two nearby number clues proves this tile is safe."));
  if(need===diff.length)diff.forEach(j=>add(j,"mine","Comparing two nearby number clues proves this tile is a mine."));
 }
 return [...deductions.values()];
}
function showHint(){
 if(ended){status.textContent="Start a new board to use hints.";return}
 if(!started){status.textContent="Reveal a tile first. Then I can analyze the clues.";return}
 const hints=getHints();
 hintTiles.clear();
 if(!hints.length){Array.from(grid.children).forEach((_,i)=>paint(i));status.textContent="No guaranteed moves yet. Reveal another area or flag a mine you have proved.";return}
 hints.forEach(h=>hintTiles.set(h.index,h.kind));
 Array.from(grid.children).forEach((_,i)=>paint(i));
 const safe=hints.filter(h=>h.kind==="safe").length,mine=hints.filter(h=>h.kind==="mine").length;
 const first=hints[0],cell=grid.children[first.index];
 cell.scrollIntoView({block:"nearest",inline:"nearest",behavior:"smooth"});
 status.textContent="Hints found: "+safe+" safe tile"+(safe===1?"":"s")+", "+mine+" mine"+(mine===1?"":"s")+". Green = safe. Red = mine to flag.";
}
hintBtn.addEventListener("click",showHint);face.addEventListener("click",setup);modeBtn.addEventListener("click",()=>{flagMode=!flagMode;modeBtn.classList.toggle("active",flagMode);modeBtn.textContent="⚑ Flag mode: "+(flagMode?"on":"off")});resetBtn.addEventListener("click",setup);levelSel.addEventListener("change",setup);setup();
})();