(()=>{"use strict";
const KEY="aerohost_arcade_achievements";
const defs=[
{id:"tetris-first-line",game:"Tetris",name:"Line Clear!",icon:"🧩",desc:"Clear your first Tetris line.",test:s=>s.tetrisLines>=1},
{id:"tetris-stack-master",game:"Tetris",name:"Stack Master",icon:"🏗️",desc:"Clear 10 lines in Tetris.",test:s=>s.tetrisLines>=10},
{id:"tetris-century",game:"Tetris",name:"Triple Digits",icon:"💯",desc:"Score 100 points in Tetris.",test:s=>s.tetrisBest>=100},
{id:"first-move",game:"Chess",name:"First Move",icon:"♟",desc:"Make your first chess move.",test:s=>s.chessMoves>=1},
{id:"opening-book",game:"Chess",name:"Getting Serious",icon:"📖",desc:"Make 10 chess moves.",test:s=>s.chessMoves>=10},
{id:"snake-snack",game:"Snake",name:"First Snack",icon:"🐍",desc:"Eat your first fruit.",test:s=>s.snakeFood>=1},
{id:"snake-centurion",game:"Snake",name:"Centurion",icon:"💯",desc:"Reach a Snake score of 100.",test:s=>s.snakeBest>=100},
{id:"mine-sweeper",game:"Minesweeper",name:"Mine Sweeper",icon:"💣",desc:"Win a Minesweeper game.",test:s=>s.mineWins>=1},
{id:"intermediate",game:"Minesweeper",name:"Stepping Up",icon:"🧠",desc:"Win on Intermediate difficulty.",test:s=>s.mineIntermediate>=1},
{id:"expert",game:"Minesweeper",name:"Expert Solver",icon:"🏆",desc:"Win on Expert difficulty.",test:s=>s.mineExpert>=1},
{id:"brick-breaker",game:"Brick Breaker",name:"Brick by Brick",icon:"🧱",desc:"Break your first brick.",test:s=>s.bricks>=1},
{id:"brick-master",game:"Brick Breaker",name:"Brick Master",icon:"✨",desc:"Reach a Brick Breaker score of 100.",test:s=>s.brickBest>=100},
{id:"arcade-regular",game:"Arcade",name:"Arcade Regular",icon:"🎮",desc:"Finish 10 game rounds across the arcade.",test:s=>s.rounds>=10}
];
function fresh(){return {tetrisBest:0,tetrisLines:0,chessMoves:0,snakeFood:0,snakeBest:0,mineWins:0,mineIntermediate:0,mineExpert:0,bricks:0,brickBest:0,rounds:0,unlocked:{}}}
function load(){try{const x=JSON.parse(localStorage.getItem(KEY)||"null");return x&&typeof x==="object"?Object.assign(fresh(),x,{unlocked:x.unlocked||{}}):fresh()}catch(_){return fresh()}}
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s))}catch(_){}}
function check(s){const newly=[];defs.forEach(d=>{if(!s.unlocked[d.id]&&d.test(s)){s.unlocked[d.id]=Date.now();newly.push(d)}});return newly}
function record(type,data={}){const s=load();if(type==="tetris-lines"){s.tetrisLines=Math.max(s.tetrisLines,Number(data.lines)||0);s.tetrisBest=Math.max(s.tetrisBest,Number(data.score)||0)}if(type==="tetris-end"){s.tetrisBest=Math.max(s.tetrisBest,Number(data.score)||0);s.tetrisLines=Math.max(s.tetrisLines,Number(data.lines)||0);s.rounds++}if(type==="chess-move")s.chessMoves++;if(type==="snake-food"){s.snakeFood++;s.snakeBest=Math.max(s.snakeBest,Number(data.score)||0)}if(type==="snake-end"){s.snakeBest=Math.max(s.snakeBest,Number(data.score)||0);s.rounds++}if(type==="minesweeper-win"){s.mineWins++;if(data.difficulty==="intermediate")s.mineIntermediate++;if(data.difficulty==="expert")s.mineExpert++;s.rounds++}if(type==="brick-break"){s.bricks++}if(type==="brick-end"){s.brickBest=Math.max(s.brickBest,Number(data.score)||0);s.rounds++}if(type==="brick-level")s.brickBest=Math.max(s.brickBest,Number(data.score)||0);const newly=check(s);save(s);newly.forEach(d=>{window.dispatchEvent(new CustomEvent("aero-achievement-unlocked",{detail:d}))});return newly}
function showToast(d){
 let host=document.getElementById("arcade-achievement-toasts");
 if(!host){host=document.createElement("div");host.id="arcade-achievement-toasts";host.className="arcade-achievement-toasts";host.setAttribute("aria-live","polite");host.setAttribute("aria-atomic","false");document.body.appendChild(host);}
 const toast=document.createElement("div");toast.className="arcade-achievement-toast";
 const emblem=document.createElement("div");emblem.className="arcade-achievement-toast-icon";emblem.textContent=d.icon;
 const copy=document.createElement("div");copy.className="arcade-achievement-toast-copy";
 const eyebrow=document.createElement("div");eyebrow.className="arcade-achievement-toast-eyebrow";eyebrow.textContent="ACHIEVEMENT UNLOCKED";
 const name=document.createElement("strong");name.textContent=d.name;
 const desc=document.createElement("span");desc.textContent=d.desc;
 copy.append(eyebrow,name,desc);toast.append(emblem,copy);host.appendChild(toast);
 requestAnimationFrame(()=>toast.classList.add("visible"));
 if(window.AeroHostArcadeAudio)window.AeroHostArcadeAudio.play("achievement");
 setTimeout(()=>{toast.classList.remove("visible");toast.classList.add("leaving");setTimeout(()=>toast.remove(),420);},3900);
}
window.addEventListener("aero-achievement-unlocked",e=>showToast(e.detail));
function state(){const s=load();return {stats:s,definitions:defs,unlockedCount:defs.filter(d=>s.unlocked[d.id]).length,total:defs.length}}
window.AeroHostArcadeAchievements={record,state};
})();