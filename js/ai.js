(() => {
  "use strict";

  // AeroHost Quick Builder: deterministic template engine.
  // This file does not call an AI service, Worker endpoint, or external API.

  let generatedFiles = null;
  const $ = (selector) => document.querySelector(selector);
  const status = $("#ai-progress");
  const generateButton = $("#ai-generate-button");
  const saveButton = $("#ai-save-button");
  const preview = $("#ai-preview-frame");
  const resultLabel = $("#ai-result-label");

  function setStatus(message) {
    if (status) status.textContent = message;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function slugify(value) {
    return String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 36) || "my-website";
  }

  function detectKind(prompt) {
    const p = prompt.toLowerCase();
    if (/portfolio|resume|cv|personal website|showcase/.test(p)) return "portfolio";
    if (/restaurant|cafe|coffee|food|bakery|menu/.test(p)) return "restaurant";
    if (/shop|store|product|ecommerce|e-commerce/.test(p)) return "shop";
    if (/blog|journal|articles|news/.test(p)) return "blog";
    if (/school|class|course|education|learning/.test(p)) return "education";
    if (/game|gaming|arcade|play/.test(p)) return "game";
    if (/event|concert|festival|conference|party/.test(p)) return "event";
    return "landing";
  }

  function detectTheme(prompt) {
    const p = prompt.toLowerCase();
    if (/frutiger|aero|glass|cloud|bubble|ocean|water/.test(p)) return "aero";
    if (/dark|neon|cyber|space|tech/.test(p)) return "dark";
    if (/nature|plant|garden|eco|forest/.test(p)) return "nature";
    if (/pink|cute|pastel/.test(p)) return "pastel";
    return "blue";
  }

  function themeStyles(theme) {
    const themes = {
      aero: {
        bg: "linear-gradient(135deg,#c7efff 0%,#e8fbff 48%,#d5f4e8 100%)",
        ink: "#12466a", muted: "#527b91", accent: "#078bc7", accent2: "#42c9b5",
        panel: "rgba(255,255,255,.68)", border: "rgba(255,255,255,.9)"
      },
      dark: {
        bg: "radial-gradient(circle at 15% 10%,#233b72,#101629 58%,#090d18)",
        ink: "#f3f7ff", muted: "#aab8d4", accent: "#8c9eff", accent2: "#43d9d0",
        panel: "rgba(255,255,255,.08)", border: "rgba(255,255,255,.16)"
      },
      nature: {
        bg: "linear-gradient(135deg,#e7f4df,#f8f5e8 55%,#d8ead4)",
        ink: "#254b35", muted: "#66816b", accent: "#398452", accent2: "#a4bd68",
        panel: "rgba(255,255,255,.72)", border: "rgba(255,255,255,.95)"
      },
      pastel: {
        bg: "linear-gradient(135deg,#ffe5f0,#f3eaff 55%,#e2f4ff)",
        ink: "#563d68", muted: "#8a7598", accent: "#b36acb", accent2: "#ee91b5",
        panel: "rgba(255,255,255,.72)", border: "rgba(255,255,255,.95)"
      },
      blue: {
        bg: "linear-gradient(135deg,#e5f3ff,#f8fbff 55%,#e7f7ff)",
        ink: "#183e5c", muted: "#668198", accent: "#258dce", accent2: "#42b8b0",
        panel: "rgba(255,255,255,.8)", border: "rgba(255,255,255,.95)"
      }
    };
    return themes[theme] || themes.blue;
  }

  function buildSections(kind, title, prompt) {
    const p = prompt.toLowerCase();
    const features = [];
    if (/contact|email|message/.test(p)) features.push(["✉", "Get in touch", "Have a question or an idea? We'd love to hear from you."]);
    if (/gallery|photo|image/.test(p)) features.push(["▧", "A little gallery", "A collection of moments, ideas, and inspiration."]);
    if (/service|services/.test(p)) features.push(["✦", "What we offer", "Thoughtful solutions made around your needs."]);
    if (/about|story|team/.test(p)) features.push(["◎", "Our story", "A little introduction to the people and purpose behind this project."]);
    if (!features.length) {
      features.push(["✦", "Made with care", "A thoughtful experience, designed around your idea."], ["◈", "Easy to explore", "Clear sections help visitors find what matters."], ["☁", "Ready to grow", "Edit the files and make this website your own."]);
    }

    const presets = {
      portfolio: { tag:"PERSONAL PORTFOLIO", headline:"A place for ideas to take shape.", sub:"A simple showcase for projects, experiments, and the things I love creating.", button:"Explore my work" },
      restaurant: { tag:"FRESH · LOCAL · DELICIOUS", headline:"Good food. Good moments.", sub:"A welcoming place to discover our menu, learn our story, and plan your next visit.", button:"Explore the menu" },
      shop: { tag:"THE LITTLE ONLINE SHOP", headline:"Find something you'll love.", sub:"Explore a curated collection of useful, thoughtful, and delightful finds.", button:"Browse collection" },
      blog: { tag:"NOTES & STORIES", headline:"Ideas worth sharing.", sub:"A small corner for stories, discoveries, and thoughts from along the way.", button:"Read the latest" },
      education: { tag:"LEARN SOMETHING NEW", headline:"Curiosity starts here.", sub:"Explore lessons, helpful resources, and new ways to understand the world.", button:"Start exploring" },
      game: { tag:"READY PLAYER ONE", headline:"Your next adventure starts here.", sub:"A playful home for games, challenges, and high-score chasing.", button:"Let's play" },
      event: { tag:"SAVE THE DATE", headline:"Something special is happening.", sub:"Get the details, discover what's planned, and be part of the experience.", button:"Discover the event" },
      landing: { tag:"WELCOME TO " + title.toUpperCase(), headline:"Make room for something brilliant.", sub:"A bright new home for your idea. Tell your story, share what matters, and invite people in.", button:"Discover more" }
    };
    const preset = presets[kind] || presets.landing;
    return { preset, features };
  }

  function isShapeGame(prompt) {
    return /(drag|drop|spawn|3d|three[- ]?d|shape|cube|sphere|pyramid|object)/i.test(prompt) &&
      /(game|drag|drop|spawn|shape|object)/i.test(prompt);
  }

  function generateShapeGame(name) {
    const title = escapeHtml(name);
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} - Shape Lab 98</title><link rel="stylesheet" href="style.css">
</head>
<body>
<div class="desktop">
  <header class="topbar"><div class="brand"><span class="brand-icon">◆</span> ${title.toUpperCase()} <small>SHAPE LAB 98</small></div><div class="window-controls"><span>_</span><span>□</span><span>×</span></div></header>
  <main class="window">
    <div class="window-title"><span>▣  3D OBJECT PLAYGROUND</span><span>● READY</span></div>
    <section class="toolbar">
      <div class="tool-label">SPAWN OBJECT</div>
      <button data-spawn="cube">＋ CUBE</button><button data-spawn="sphere">＋ SPHERE</button><button data-spawn="pyramid">＋ PYRAMID</button><button data-spawn="torus">＋ RING</button>
      <span class="tool-divider"></span><button id="clear">CLEAR ALL</button><button id="reset">RESET VIEW</button>
    </section>
    <div class="workspace">
      <aside class="side-panel"><h2>OBJECTS</h2><p>CLICK + DRAG TO MOVE</p><div id="object-list" class="object-list"></div><div class="help-box"><b>HOW TO PLAY</b><p>• Pick a shape from the toolbar.</p><p>• Drag shapes around the grid.</p><p>• Move your cursor to explore.</p><p>• Spawn as many as you like!</p></div></aside>
      <section class="stage-wrap"><div class="stage-head"><span>◉ VIEWPORT / PERSPECTIVE</span><span id="count">OBJECTS: 0</span></div><div id="stage" class="stage" aria-label="3D shape playground"><div class="floor-grid"></div><div class="crosshair">+</div><div class="stage-hint" id="hint">SELECT A SHAPE TO BEGIN</div></div><div class="stage-foot"><span id="message">SYSTEM READY. LET'S PLAY.</span><span>MOUSE 1: DRAG</span></div></section>
    </div>
    <footer class="statusbar"><span>● ONLINE</span><span>SHAPE ENGINE 1.0</span><span>© 1998 - NOW</span></footer>
  </main>
  <div class="bottom-note">✦ AEROHOST RETRO INTERACTIVE LAB ✦</div>
</div>
<script src="script.js"></script>
</body></html>`;
    const css = `:root{--ink:#e7f6ff;--cyan:#52f3e5;--pink:#ff5dbb;--yellow:#ffe66d;--bg:#080b20}*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 50% 0%,#26346b 0,#101735 42%,#070916 100%);color:var(--ink);font-family:"Courier New",monospace}.desktop{max-width:1250px;margin:auto;padding:24px 22px}.topbar{height:52px;padding:0 15px;display:flex;align-items:center;justify-content:space-between;background:linear-gradient(90deg,#1b3e72,#326b9b);border:2px solid #75d7ed;box-shadow:4px 4px 0 #03040b}.brand{font-weight:bold;letter-spacing:2px}.brand-icon{color:var(--yellow);font-size:20px}.brand small{margin-left:12px;color:#a9efff;font-size:10px}.window-controls{display:flex;gap:5px}.window-controls span{width:25px;height:22px;text-align:center;color:#07152b;background:#b5efff;border:2px outset #e6ffff;font-weight:bold}.window{margin-top:12px;border:2px solid #6ee6f5;background:#10182f;box-shadow:7px 7px 0 #03040b}.window-title{display:flex;justify-content:space-between;padding:10px 13px;background:#213d70;color:#c8f7ff;font-size:12px;font-weight:bold;letter-spacing:1px}.window-title span:last-child{color:var(--cyan)}.toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px;background:#101c39;border-bottom:1px solid #385b8a}.tool-label{font-size:10px;color:#8eb6d8;letter-spacing:1px;margin-right:5px}.toolbar button{font: bold 11px "Courier New";color:#09213a;background:linear-gradient(#e5ffff,#8bd9ed);border:2px outset #eaffff;padding:9px 11px;cursor:pointer;text-shadow:0 1px white}.toolbar button:active{border-style:inset;transform:translate(1px,1px)}.tool-divider{height:26px;border-left:1px solid #42648d;margin:0 5px}.workspace{display:grid;grid-template-columns:220px 1fr;min-height:590px}.side-panel{padding:16px;background:#0c142b;border-right:1px solid #36547d}.side-panel h2{font-size:13px;color:var(--cyan);letter-spacing:2px}.side-panel>p{font-size:9px;color:#799cbd}.object-list{display:grid;gap:6px;margin-top:14px}.object-row{padding:8px;border:1px solid #2a4b72;background:#14213d;font-size:11px;color:#d7f4ff;display:flex;justify-content:space-between}.object-row.active{border-color:var(--yellow);color:var(--yellow)}.help-box{margin-top:28px;padding:12px;border:1px dashed #4b719c;background:#111e3a}.help-box b{font-size:10px;color:var(--yellow)}.help-box p{font-size:10px;line-height:1.6;color:#a5c4df}.stage-wrap{min-width:0;padding:13px;background:#0a1024}.stage-head,.stage-foot{display:flex;justify-content:space-between;gap:8px;padding:9px 10px;background:#14284b;color:#8ed9f0;font-size:10px;letter-spacing:1px}.stage{height:510px;position:relative;overflow:hidden;touch-action:none;cursor:crosshair;background:radial-gradient(ellipse at 50% 42%,#263d70 0,#111b3c 55%,#080e20 100%);perspective:900px}.floor-grid{position:absolute;left:-30%;right:-30%;bottom:-34%;height:78%;transform:rotateX(65deg);transform-origin:top center;background-image:linear-gradient(#3b78a0aa 1px,transparent 1px),linear-gradient(90deg,#3b78a0aa 1px,transparent 1px);background-size:38px 38px;mask-image:linear-gradient(to bottom,transparent,#000 18%,#000 80%,transparent)}.crosshair{position:absolute;left:50%;top:50%;color:#6fffe8;opacity:.35;pointer-events:none}.stage-hint{position:absolute;top:18px;left:50%;transform:translateX(-50%);font-size:10px;letter-spacing:2px;color:#89abc9;pointer-events:none;white-space:nowrap}.shape{position:absolute;width:76px;height:76px;left:calc(50% - 38px);top:calc(50% - 38px);cursor:grab;touch-action:none;transform-style:preserve-3d;filter:drop-shadow(0 12px 9px #0009);user-select:none}.shape:active{cursor:grabbing}.shape.selected{outline:1px dashed var(--yellow);outline-offset:13px}.cube{transform-style:preserve-3d;animation:turn 14s linear infinite}.cube .face{position:absolute;width:76px;height:76px;border:2px solid #b6ffffaa;background:linear-gradient(135deg,#39d9e7dd,#2454b9dd);box-shadow:inset 0 0 20px #b6ffff55}.cube .front{transform:translateZ(38px)}.cube .back{transform:rotateY(180deg) translateZ(38px)}.cube .right{transform:rotateY(90deg) translateZ(38px);background:#ff5dbbcc}.cube .left{transform:rotateY(-90deg) translateZ(38px);background:#4d6de0dd}.cube .top{transform:rotateX(90deg) translateZ(38px);background:#8cfff0dd}.cube .bottom{transform:rotateX(-90deg) translateZ(38px);background:#233c86dd}.sphere{border-radius:50%;background:radial-gradient(circle at 28% 22%,#fff 0 3%,#b7ffff 5%,#4bd9ed 18%,#3268c9 52%,#101d60 100%);box-shadow:inset -13px -14px 20px #070d38aa,inset 7px 7px 14px #ffffff88,0 0 22px #4ceaff66}.pyramid{width:0;height:0;border-left:43px solid transparent;border-right:43px solid transparent;border-bottom:82px solid #ff62b9;filter:drop-shadow(0 0 12px #ff62b988)}.torus{border:17px solid #62f5e2;border-radius:50%;box-shadow:inset 0 0 9px #fff,0 0 18px #43e8d899}.stage-foot{margin-top:1px;color:#9ab6d2}.statusbar{display:flex;justify-content:space-between;padding:10px 13px;background:#172b4b;border-top:1px solid #385b8a;color:#91c8e5;font-size:9px;letter-spacing:1px}.bottom-note{text-align:center;color:#5d86ad;font-size:10px;letter-spacing:3px;padding:22px}.shape-label{position:absolute;left:50%;top:calc(100% + 10px);transform:translateX(-50%);font-size:9px;color:#d9f8ff;white-space:nowrap;text-shadow:0 2px 4px #000}.shape.dragging{z-index:20;filter:drop-shadow(0 15px 12px #000b) brightness(1.2)}@keyframes turn{to{transform:rotateX(360deg) rotateY(360deg)}}@media(max-width:720px){.desktop{padding:10px 7px}.workspace{grid-template-columns:1fr}.side-panel{border-right:0;border-bottom:1px solid #36547d}.help-box{margin-top:12px}.stage{height:430px}.brand small{display:none}.toolbar{gap:6px}.toolbar button{font-size:9px;padding:8px}.tool-label{width:100%}.statusbar{font-size:8px}}`;
    const script = `(() => {
const stage=document.getElementById("stage"), list=document.getElementById("object-list"), count=document.getElementById("count"), message=document.getElementById("message"), hint=document.getElementById("hint");
let objects=[], nextId=1, selected=null, drag=null;
const names={cube:"CUBE",sphere:"SPHERE",pyramid:"PYRAMID",torus:"RING"};
function update(){count.textContent="OBJECTS: "+objects.length;list.innerHTML="";objects.forEach(o=>{const row=document.createElement("div");row.className="object-row"+(selected===o.id?" active":"");row.textContent="#"+o.id+"  "+names[o.type];row.addEventListener("click",()=>select(o.id));list.appendChild(row)});hint.style.display=objects.length?"none":"block"}
function select(id){selected=id;update()}
function spawn(type,x,y){const el=document.createElement("div");el.className="shape "+type;el.dataset.id=nextId; if(type==="cube")el.innerHTML='<i class="face front"></i><i class="face back"></i><i class="face right"></i><i class="face left"></i><i class="face top"></i><i class="face bottom"></i>';const label=document.createElement("span");label.className="shape-label";label.textContent=names[type]+" "+nextId;el.appendChild(label);const o={id:nextId++,type,el,x:x??stage.clientWidth/2+(Math.random()-.5)*150,y:y??stage.clientHeight/2+(Math.random()-.5)*110,rx:0,ry:0};objects.push(o);stage.appendChild(el);position(o);select(o.id);message.textContent=names[type]+" SPAWNED. DRAG IT AROUND!";return o}
function position(o){o.el.style.left=o.x+"px";o.el.style.top=o.y+"px";if(o.type==="cube")o.el.style.transform="rotateX("+o.rx+"deg) rotateY("+o.ry+"deg)";else if(o.type==="pyramid")o.el.style.transform="translateZ(20px) rotate("+o.ry+"deg)";else if(o.type==="torus")o.el.style.transform="rotateX(58deg) rotateY("+o.ry+"deg)";else o.el.style.transform="rotateY("+o.ry+"deg)"}
stage.addEventListener("pointerdown",e=>{const el=e.target.closest(".shape");if(!el)return;const o=objects.find(v=>v.id===Number(el.dataset.id));if(!o)return;select(o.id);const rect=stage.getBoundingClientRect();drag={o,dx:e.clientX-rect.left-o.x,dy:e.clientY-rect.top-o.y,startX:e.clientX,startY:e.clientY};el.classList.add("dragging");el.setPointerCapture(e.pointerId);message.textContent="DRAGGING OBJECT #"+o.id});
stage.addEventListener("pointermove",e=>{if(!drag)return;const rect=stage.getBoundingClientRect();drag.o.x=Math.max(0,Math.min(stage.clientWidth-76,e.clientX-rect.left-drag.dx));drag.o.y=Math.max(0,Math.min(stage.clientHeight-76,e.clientY-rect.top-drag.dy));drag.o.ry+=(e.clientX-drag.startX)*.7;drag.o.rx+=(e.clientY-drag.startY)*.45;drag.startX=e.clientX;drag.startY=e.clientY;position(drag.o)});
function endDrag(){if(!drag)return;drag.o.el.classList.remove("dragging");message.textContent="OBJECT PLACED. NICE MOVE!";drag=null}
stage.addEventListener("pointerup",endDrag);stage.addEventListener("pointercancel",endDrag);
document.querySelectorAll("[data-spawn]").forEach(b=>b.addEventListener("click",()=>spawn(b.dataset.spawn)));
document.getElementById("clear").addEventListener("click",()=>{objects.forEach(o=>o.el.remove());objects=[];selected=null;update();message.textContent="PLAYGROUND CLEARED."});
document.getElementById("reset").addEventListener("click",()=>{objects.forEach(o=>{o.x=stage.clientWidth/2-38;o.y=stage.clientHeight/2-38;o.rx=0;o.ry=0;position(o)});message.textContent="VIEW RESET."});
window.addEventListener("resize",()=>objects.forEach(position));
spawn("cube");spawn("sphere");spawn("pyramid");update();
})();`;
    return {"index.html":html,"style.css":css,"script.js":script};
  }

  function isRestaurantSim(prompt) {
    const p = prompt.toLowerCase();
    return /(serv(e|ing)|take|prepare|make|cook|deliver|hand).{0,45}(customer|order|food|burger|fries)|\b(customer|orders?)\b.{0,45}\b(serve|restaurant|mcdonald|burger|food)\b|mcdonald|fast[- ]?food simulator|restaurant simulator|work(ing)? at a restaurant/.test(p);
  }

  function generateRestaurantSim(name) {
    const title = escapeHtml(name);
    const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>`+title+` - Counter Shift</title><link rel="stylesheet" href="style.css"></head>
<body><main class="game">
<header><div><small>QUICK SERVICE SIMULATOR</small><h1>🍔 Counter Shift</h1></div><div class="stats"><span>💵 CASH <b id="cash">$0</b></span><span>⭐ SCORE <b id="score">0</b></span><span>🕒 SHIFT <b id="shift">1</b></span></div></header>
<section class="counter"><div class="counter-title"><span>ORDER COUNTER</span><span id="status">WAITING FOR CUSTOMERS</span></div><div class="customer"><div class="avatar" id="avatar">🙂</div><div class="speech"><small>CUSTOMER ORDER</small><h2 id="customer">Welcome! Can I get something?</h2><p id="order">Press Take Order to begin.</p></div></div>
<div class="actions"><button id="take">📋 TAKE ORDER</button><button id="serve" disabled>🛎️ SERVE ORDER</button><button id="next" disabled>➡ NEXT CUSTOMER</button></div></section>
<section class="kitchen"><div class="section-head"><h2>Kitchen station</h2><span>Prepare the items in the order</span></div><div class="stations"><button data-item="Burger">🍔<b>Make Burger</b><small>+1 item</small></button><button data-item="Fries">🍟<b>Cook Fries</b><small>+1 item</small></button><button data-item="Drink">🥤<b>Pour Drink</b><small>+1 item</small></button></div><div class="tray"><div><b>YOUR TRAY</b><p id="tray">Nothing prepared yet.</p></div><button class="clear" id="clear">Clear tray</button></div></section>
<section class="receipt"><h2>Recent activity</h2><ol id="log"><li>Your shift is ready. Take your first order!</li></ol></section>
<footer>TRAINING MODE · A FICTIONAL FAST-FOOD COUNTER SIMULATOR</footer></main><script src="script.js"></script></body></html>`;
    const css = `*{box-sizing:border-box}body{margin:0;padding:24px;background:linear-gradient(145deg,#f7d8a6,#fff3df 55%,#f5c6a8);font-family:system-ui,sans-serif;color:#422b22}.game{max-width:950px;margin:auto}header{display:flex;justify-content:space-between;align-items:center;gap:20px;background:#b52c25;color:white;padding:20px 24px;border-radius:20px;box-shadow:0 8px 0 #79201d}header small{letter-spacing:2px;font-weight:800;color:#ffd9a1}h1{margin:5px 0 0;font-size:clamp(25px,5vw,38px)}.stats{display:flex;gap:10px;flex-wrap:wrap}.stats span{background:#ffffff20;padding:10px 12px;border-radius:12px;font-size:11px}.stats b{display:block;font-size:19px}.counter,.kitchen,.receipt{margin-top:20px;padding:20px;background:#fffaf2;border:2px solid #e8c99d;border-radius:18px;box-shadow:0 5px 15px #75411b12}.counter-title,.section-head{display:flex;justify-content:space-between;align-items:center;gap:10px;color:#a3422b;font-size:12px;font-weight:850;letter-spacing:1px}.customer{display:flex;align-items:center;gap:18px;margin:20px 0}.avatar{width:85px;height:85px;display:grid;place-items:center;border-radius:50%;background:#ffe1b6;font-size:45px}.speech{flex:1;background:#fff0d9;padding:15px 18px;border-radius:15px}.speech small{color:#a3422b;font-weight:800;letter-spacing:1px}.speech h2{margin:5px 0;font-size:21px}.speech p{margin:0;color:#775c4d}.actions{display:flex;gap:10px;flex-wrap:wrap}button{border:0;border-radius:11px;padding:12px 16px;background:#b52c25;color:white;font-weight:800;cursor:pointer}button:hover:not(:disabled){filter:brightness(1.1);transform:translateY(-1px)}button:disabled{opacity:.4;cursor:not-allowed}.actions button:nth-child(2){background:#26764c}.actions button:nth-child(3){background:#426b91}.section-head h2,.receipt h2{margin:0;font-size:20px}.section-head span{font-size:12px;color:#94735e}.stations{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:16px 0}.stations button{display:flex;flex-direction:column;align-items:center;gap:5px;background:#fff0d9;color:#593b2b;border:2px solid #efd2a9;font-size:28px;padding:18px}.stations b{font-size:14px}.stations small{font-size:11px;color:#98745c}.tray{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px;background:#f6ead7;border-radius:12px}.tray p{margin:5px 0 0;color:#795b49}.clear{background:#84634e;font-size:11px}.receipt ol{padding-left:22px;color:#785d4c;font-size:13px;line-height:1.8}footer{text-align:center;padding:22px 8px;color:#97725b;font-size:10px;letter-spacing:1.5px}@media(max-width:650px){body{padding:10px}.game{width:100%}header{align-items:flex-start;flex-direction:column}.customer{align-items:flex-start}.stations{grid-template-columns:1fr}.counter,.kitchen,.receipt{padding:15px}.section-head{align-items:flex-start;flex-direction:column}}`;
    const script = `(() => {
const $=id=>document.getElementById(id);
const orders=[["Burger","Fries","Drink"],["Burger","Drink"],["Burger","Burger","Fries"],["Fries","Drink"],["Burger","Fries","Fries","Drink"]];
const people=[["🙂","Alex"],["😎","Jordan"],["😊","Taylor"],["🤠","Casey"],["😄","Riley"]];
let order=[],tray=[],cash=0,score=0,shift=1,active=false,customerIndex=0;
function log(t){const li=document.createElement("li");li.textContent=t;$("log").prepend(li)}
function update(){ $("tray").textContent=tray.length?tray.join(", "):"Nothing prepared yet."; $("cash").textContent="$"+cash; $("score").textContent=score; $("shift").textContent=shift}
function take(){const p=people[customerIndex%people.length];order=orders[customerIndex%orders.length].slice();tray=[];active=true;$("avatar").textContent=p[0];$("customer").textContent=p[1]+" is ready to order!";$("order").textContent="I'd like: "+order.join(", ");$("status").textContent="ORDER IN PROGRESS";$("take").disabled=true;$("serve").disabled=false;$("next").disabled=true;update();log(p[1]+" placed an order for "+order.join(", ")+".")}
document.querySelectorAll("[data-item]").forEach(b=>b.addEventListener("click",()=>{if(!active)return;tray.push(b.dataset.item);update();log("Prepared: "+b.dataset.item)}));
$("take").addEventListener("click",take);
$("serve").addEventListener("click",()=>{if(!active)return;const need=order.slice().sort().join("|"),made=tray.slice().sort().join("|");if(need!==made){$("status").textContent="ORDER DOESN'T MATCH";$("order").textContent="Check the order and your tray. You need exactly: "+order.join(", ")+". Remove extras with Clear tray.";log("Order not served: tray did not match.");return}cash+=order.length*5;score+=100;active=false;$("status").textContent="ORDER COMPLETE!";$("customer").textContent="Thank you! Have a great day!";$("order").textContent="Perfect order. You earned $"+(order.length*5)+"."; $("serve").disabled=true;$("next").disabled=false;log("Order served correctly. Earned $"+(order.length*5)+".");update()});
$("next").addEventListener("click",()=>{customerIndex++;shift++;$("take").disabled=false;$("next").disabled=true;$("status").textContent="READY FOR NEXT CUSTOMER";$("customer").textContent="The next customer is waiting."; $("order").textContent="Press Take Order when you're ready.";tray=[];order=[];update()});
$("clear").addEventListener("click",()=>{tray=[];update();log("Tray cleared.")});
update();
})();`;
    return {"index.html":html,"style.css":css,"script.js":script};
  }


  // Prompt Interpreter + Parametric Experience Engine.
  // It extracts a role, activity, object and setting, then configures a reusable
  // interactive experience. This is local deterministic NLP-lite, not an LLM.
  function interpretPrompt(prompt) {
    const p = prompt.toLowerCase().replace(/[’']/g, "");
    const has = (re) => re.test(p);
    const roleRules = [
      [/seagull|gull|seabird/, "seagull", "🕊️"],
      [/dragon/, "dragon", "🐉"],
      [/cat|kitten/, "cat", "🐱"],
      [/dog|puppy/, "dog", "🐶"],
      [/bird|eagle|owl|parrot/, "bird", "🐦"],
      [/astronaut|space explorer/, "astronaut", "🧑‍🚀"],
      [/robot|android/, "robot", "🤖"],
      [/farmer/, "farmer", "🧑‍🌾"],
      [/bus driver|driver/, "driver", "🚌"],
      [/fisher|fisherman|fisherwoman/, "fisher", "🎣"],
      [/mail carrier|postman|postwoman|mailman/, "mail carrier", "📮"],
      [/chef|cook/, "chef", "🧑‍🍳"],
      [/cashier/, "cashier", "🧑‍💼"]
    ];
    const activityRules = [
      [/deliver|delivery|mail|post office|letters?/, "delivery", "Deliver"],
      [/fly|flying|soar|glide/, "flight", "Fly"],
      [/catch|collect|gather|pick up|fishing|fish/, "collect", "Collect"],
      [/explor|discover|adventure|walk around|wander/, "explore", "Explore"],
      [/drive|driving|bus|passengers?|transport|ride/, "drive", "Drive"],
      [/grow|farm|plant|harvest|crops?/, "farm", "Grow"],
      [/serve|serving|customers?|orders?|restaurant|mcdonald/, "serve", "Serve"],
      [/build|construct|spawn|drag|place|shapes?/, "build", "Build"],
      [/manage|run|operat|station|business/, "manage", "Manage"]
    ];
    const objectRules = [
      [/mail|letter|parcel|package/, "mail", "✉️"],
      [/pizza/, "pizza", "🍕"],
      [/burger/, "burger", "🍔"],
      [/fish|fishing/, "fish", "🐟"],
      [/star|stars/, "stars", "⭐"],
      [/coin|coins|money/, "coins", "🪙"],
      [/crop|wheat/, "crops", "🌾"],
      [/passenger|people|customer/, "people", "🧍"],
      [/shape|cube|sphere|pyramid|object/, "shapes", "🔷"]
    ];
    const settingRules = [
      [/ocean|sea|beach|island/, "ocean", "🌊"],
      [/space|planet|galaxy|moon/, "space", "🌌"],
      [/forest|woods|jungle/, "forest", "🌲"],
      [/city|town|street|house|houses/, "town", "🏘️"],
      [/farm|field|garden/, "farm", "🌻"],
      [/restaurant|kitchen|mcdonald/, "restaurant", "🍟"]
    ];
    const first = (rules, fallback) => {
      for (const rule of rules) if (rule[0].test(p)) return {name:rule[1],icon:rule[2]};
      return fallback;
    };
    const role=first(roleRules,{name:"player",icon:"🧑"});
    const activity=first(activityRules,{name:"explore",label:"Explore"});
    const object=first(objectRules,{name:"items",icon:"✨"});
    const setting=first(settingRules,{name:"world",icon:"🌤️"});
    let engine="interactive_scene";
    if (has(/deliver|delivery|mail|postman|postwoman|mail carrier|fly|flying|soar|glide|drive|driving|bus driver|ride/)) engine="sky_delivery";
    else if (has(/catch|collect|gather|pick up|fishing|fish|harvest/)) engine="click_catcher";
    else if (has(/explor|discover|adventure|wander|talk to|interact|build|construct|spawn|drag|place|shapes?/)) engine="interactive_scene";
    else if (has(/serve|serving|customer|orders?|restaurant|mcdonald/)) engine="interactive_scene";
    return {engine,role,activity,object,setting,raw:prompt};
  }


  function generateSpaceExplorer(name, prompt) {
    const title=escapeHtml(name);
    const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} - Deep Space Explorer</title><link rel="stylesheet" href="style.css"></head><body><main class="app"><header><div><small>MISSION CONTROL / DEEP SPACE PROGRAM</small><h1>🧑‍🚀 Space Explorer</h1><p>${escapeHtml(prompt)}</p></div><div class="readout"><span>MISSION</span><b id="mission">Explore the planet</b><span>DISCOVERIES</span><b id="score">0 / 4</b></div></header><section class="hud"><span>SECTOR 07 · UNKNOWN PLANET</span><span id="message">LANDING COMPLETE. BEGIN EXPLORATION.</span><button id="reset">RESTART MISSION</button></section><div class="world" id="world"><canvas id="space" aria-label="Space exploration game"></canvas><div class="controls">MOVE: WASD / ARROW KEYS · INTERACT: E</div><div class="mobile"><button data-move="up">↑</button><div><button data-move="left">←</button><button data-move="down">↓</button><button data-move="right">→</button></div><button id="interact">INTERACT</button></div></div><footer><span>OXYGEN <b id="oxygen">100%</b></span><span>SUIT STATUS: NOMINAL</span><span>LOCAL GAME · NO AI TOKENS</span></footer></main><script src="script.js"></script></body></html>`;
    const css=`*{box-sizing:border-box}body{margin:0;min-height:100vh;padding:22px;background:radial-gradient(ellipse at top,#253b67,#080d1d 70%);font-family:system-ui,sans-serif;color:#e7f4ff}.app{max-width:1050px;margin:auto}header{display:flex;justify-content:space-between;gap:20px;align-items:center;padding:20px 4px}header small{color:#69e4e6;font-weight:800;letter-spacing:2px;font-size:10px}h1{font-size:clamp(30px,5vw,45px);margin:8px 0}header p{color:#a6bad2;margin:0}.readout{min-width:175px;padding:14px 17px;background:#152442;border:1px solid #41618c;border-radius:13px;display:grid;gap:5px}.readout span{font-size:9px;letter-spacing:1.5px;color:#82a9ca}.readout b{font-size:14px;color:#72f4e8;margin-bottom:5px}.hud{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 14px;background:#14233f;border:1px solid #36547b;border-bottom:0;color:#9bb9d8;font-size:10px;letter-spacing:1px}.hud button{border:1px solid #4b83a6;background:#1c4262;color:#dffaff;padding:8px 10px;border-radius:7px;font-weight:800;font-size:10px;cursor:pointer}.world{height:min(62vw,590px);min-height:390px;position:relative;border:1px solid #41678e;background:#080d1b;overflow:hidden;box-shadow:0 20px 60px #0007}canvas{width:100%;height:100%;display:block}.controls{position:absolute;left:14px;bottom:12px;padding:9px 12px;border-radius:7px;background:#091326d9;color:#b4d9ed;font:10px monospace;letter-spacing:1px}.mobile{display:none;position:absolute;right:12px;bottom:12px;gap:6px;align-items:center;flex-direction:column}.mobile div{display:flex;gap:5px}.mobile button{border:1px solid #78d8e7;background:#153b5cdd;color:#fff;padding:11px 14px;border-radius:9px;font-weight:900}footer{display:flex;justify-content:space-between;gap:10px;padding:13px 3px;color:#83a3c2;font-size:10px;letter-spacing:1px}footer b{color:#6df5df}@media(max-width:650px){body{padding:9px}header{align-items:flex-start;flex-direction:column}.readout{width:100%;grid-template-columns:1fr 1fr}.hud{align-items:flex-start;flex-direction:column}.world{min-height:460px}.controls{display:none}.mobile{display:flex}footer{flex-wrap:wrap}}`;
    const script=`(()=>{const canvas=document.getElementById("space"),ctx=canvas.getContext("2d"),world=document.getElementById("world");let w=0,h=0,px=0,py=0,score=0,keys={},near=null,done=new Set(),cameraX=0,cameraY=0;const sites=[{x:260,y:190,r:23,name:"Ancient signal beacon",kind:"beacon",color:"#66f4e4",desc:"You discovered an old signal beacon."},{x:610,y:340,r:28,name:"Crystal formation",kind:"crystal",color:"#b38cff",desc:"A strange crystal is glowing."},{x:970,y:180,r:24,name:"Research pod",kind:"pod",color:"#ffbf69",desc:"You found a research pod."},{x:1250,y:440,r:25,name:"Alien plant",kind:"plant",color:"#6ee78e",desc:"A new lifeform! Add it to your field notes."}];const stars=Array.from({length:150},(_,i)=>({x:(i*173)%1500,y:(i*97)%850,r:(i%3)+.5,a:.3+(i%6)/10}));function resize(){const r=world.getBoundingClientRect();canvas.width=Math.floor(r.width*devicePixelRatio);canvas.height=Math.floor(r.height*devicePixelRatio);ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);w=r.width;h=r.height;px=w/2;py=h/2}function roundRect(x,y,ww,hh,r){ctx.beginPath();ctx.roundRect(x,y,ww,hh,r);ctx.fill()}function draw(){ctx.clearRect(0,0,w,h);ctx.fillStyle="#080e20";ctx.fillRect(0,0,w,h);stars.forEach(s=>{ctx.globalAlpha=s.a;ctx.fillStyle="#d7f6ff";ctx.beginPath();ctx.arc((s.x-cameraX*.15)%(w+30), (s.y-cameraY*.12)%(h+30),s.r,0,Math.PI*2);ctx.fill()});ctx.globalAlpha=1;const planetX=w*.72-cameraX*.08,planetY=h*.2-cameraY*.05;const grad=ctx.createRadialGradient(planetX-25,planetY-30,8,planetX,planetY,100);grad.addColorStop(0,"#f1c7a0");grad.addColorStop(.65,"#b46e83");grad.addColorStop(1,"#392b59");ctx.fillStyle=grad;ctx.beginPath();ctx.arc(planetX,planetY,100,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#d7a2c8";ctx.lineWidth=13;ctx.beginPath();ctx.ellipse(planetX,planetY,145,35,-.25,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#26334a";ctx.fillRect(0,h*.72,w,h*.28);ctx.fillStyle="#33465b";for(let i=0;i<15;i++){let x=((i*113-cameraX*.6)%(w+120)+w+120)%(w+120)-40;let y=h*.74+(i%4)*24;ctx.beginPath();ctx.ellipse(x,y,25+(i%3)*8,8,0,0,Math.PI*2);ctx.fill()}sites.forEach((s,i)=>{let x=s.x-cameraX+w*.15,y=s.y-cameraY+h*.15;if(x<-60||x>w+60||y<-60||y>h+60)return;ctx.shadowColor=s.color;ctx.shadowBlur=done.has(i)?5:18;ctx.fillStyle=done.has(i)?"#52677b":s.color;ctx.beginPath();if(s.kind==="crystal"){ctx.moveTo(x,y-s.r);ctx.lineTo(x+s.r*.7,y);ctx.lineTo(x,y+s.r);ctx.lineTo(x-s.r*.7,y);ctx.closePath()}else ctx.arc(x,y,s.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle="#eaf7ff";ctx.font="11px system-ui";ctx.textAlign="center";ctx.fillText(done.has(i)?"SCANNED":s.name,x,y+s.r+17)});const ax=w/2,ay=h/2;ctx.save();ctx.translate(ax,ay);ctx.fillStyle="#e7f5ff";ctx.beginPath();ctx.arc(0,0,17,0,Math.PI*2);ctx.fill();ctx.fillStyle="#48a8ce";ctx.beginPath();ctx.arc(0,-2,11,Math.PI,Math.PI*2);ctx.fill();ctx.fillStyle="#e6a65e";ctx.fillRect(-12,12,24,7);ctx.fillStyle="#9edfff";ctx.fillRect(-19,-5,7,15);ctx.fillRect(12,-5,7,15);ctx.restore();near=null;let best=Infinity;sites.forEach((s,i)=>{const d=Math.hypot(s.x-(cameraX+w*.5),s.y-(cameraY+h*.5));if(d<best&&d<125&&!done.has(i)){best=d;near=i}});document.getElementById("message").textContent=near===null?"Explore the surface. Find glowing points of interest.":"Nearby: "+sites[near].name+" · Press E to investigate";requestAnimationFrame(draw)}function move(dx,dy){cameraX=Math.max(-w*.1,Math.min(1350-w*.6,cameraX+dx));cameraY=Math.max(-h*.1,Math.min(600-h*.5,cameraY+dy))}function interact(){if(near===null)return;done.add(near);score++;document.getElementById("score").textContent=score+" / 4";document.getElementById("mission").textContent=score===4?"Mission complete!":"Explore the planet";document.getElementById("message").textContent=sites[near].desc; if(score===4)document.getElementById("message").textContent="MISSION COMPLETE! You explored the planet."; }window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();keys[k]=true;if(k==="e")interact()});window.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);function tick(){if(keys.w||keys.arrowup)move(0,-4);if(keys.s||keys.arrowdown)move(0,4);if(keys.a||keys.arrowleft)move(-4,0);if(keys.d||keys.arrowright)move(4,0);requestAnimationFrame(tick)}document.querySelectorAll("[data-move]").forEach(b=>{const map={up:[0,-12],down:[0,12],left:[-12,0],right:[12,0]};b.addEventListener("click",()=>move(...map[b.dataset.move]))});document.getElementById("interact").addEventListener("click",interact);document.getElementById("reset").addEventListener("click",()=>{cameraX=0;cameraY=0;score=0;done.clear();document.getElementById("score").textContent="0 / 4";document.getElementById("mission").textContent="Explore the planet";document.getElementById("message").textContent="LANDING COMPLETE. BEGIN EXPLORATION."});window.addEventListener("resize",resize);resize();tick();draw()})();`;
    return {"index.html":html,"style.css":css,"script.js":script};
  }

  function generateExperience(name, prompt) {
    const c=interpretPrompt(prompt);
    if (c.setting.name === "space" || /astronaut|space explorer|exploring space/i.test(prompt)) return generateSpaceExplorer(name, prompt);
    const title=escapeHtml(name);
    const cfg=JSON.stringify(c).replace(/</g,"\\u003c");
    const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} - AeroHost Experience</title><link rel="stylesheet" href="style.css"></head><body><main class="shell"><header><div><small>AEROHOST EXPERIENCE ENGINE</small><h1 id="heading"></h1><p id="sub"></p></div><div class="score">SCORE <b id="score">0</b></div></header><section class="toolbar"><span id="instruction"></span><button id="restart">↻ RESTART</button></section><section class="playfield" id="playfield"><div class="sky"></div><div class="ground"></div><div id="actor" class="actor" role="img"></div><div id="items"></div><div id="toast" class="toast">Ready!</div></section><footer><span id="controls"></span><span>LOCAL EXPERIENCE · NO AI TOKENS</span></footer></main><script>window.EXPERIENCE_CONFIG=${cfg};</script><script src="script.js"></script></body></html>`;
    const css=`*{box-sizing:border-box}body{margin:0;min-height:100vh;padding:24px;background:linear-gradient(145deg,#b8e8ff,#e8f9ff 55%,#b9e9db);font-family:system-ui,sans-serif;color:#123c56}.shell{max-width:1000px;margin:auto;background:#ffffffb8;border:1px solid #fff;border-radius:24px;padding:22px;box-shadow:0 18px 55px #267ba322}header{display:flex;justify-content:space-between;align-items:center;gap:15px}header small{font-weight:850;letter-spacing:2px;color:#1689b5}h1{font-size:clamp(27px,5vw,44px);margin:7px 0}header p{color:#52778a;margin:0}.score{background:#e3f8ff;padding:13px 18px;border-radius:15px;font-size:11px;font-weight:800}.score b{display:block;font-size:25px;color:#087eaa}.toolbar{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:22px 0 12px;color:#32637b;font-size:13px;font-weight:700}button{border:0;border-radius:10px;padding:10px 14px;background:#087eaa;color:white;font-weight:800;cursor:pointer}.playfield{height:min(58vw,480px);min-height:320px;position:relative;overflow:hidden;border:3px solid #fff;border-radius:18px;background:linear-gradient(#65c9f3,#d5f5ff 75%);touch-action:manipulation}.sky{position:absolute;inset:0;background:radial-gradient(ellipse at 20% 20%,#fff9 0 5%,transparent 20%),radial-gradient(ellipse at 75% 30%,#fff8 0 4%,transparent 18%)}.ground{position:absolute;bottom:0;left:0;right:0;height:22%;background:linear-gradient(#72c98a,#399b70)}.actor{position:absolute;left:12%;top:42%;font-size:clamp(40px,7vw,65px);z-index:3;cursor:grab;user-select:none;touch-action:none;filter:drop-shadow(0 5px 3px #245b5b44)}.item{position:absolute;font-size:clamp(25px,4vw,38px);cursor:pointer;z-index:2;user-select:none;animation:bob 2s ease-in-out infinite alternate}.item:hover{transform:scale(1.2)}.toast{position:absolute;left:50%;top:12px;transform:translateX(-50%);padding:9px 13px;border-radius:999px;background:#ffffffd9;color:#17506b;font-size:12px;font-weight:750;white-space:nowrap;z-index:5}footer{display:flex;justify-content:space-between;gap:12px;padding:14px 3px 0;color:#66899b;font-size:10px;letter-spacing:.6px}@keyframes bob{to{translate:0 -10px}}@media(max-width:600px){body{padding:9px}.shell{padding:14px;border-radius:17px}header{align-items:flex-start}.score{padding:9px}.playfield{min-height:350px}footer{flex-direction:column}}`;
    const script=`(()=>{const c=window.EXPERIENCE_CONFIG||{};const $=id=>document.getElementById(id);let score=0,items=[],actorX=12,actorY=42,drag=false;const names={sky_delivery:"Delivery adventure",click_catcher:"Collecting challenge",interactive_scene:"Interactive world"};const objIcon=(c.object&&c.object.icon)||"✨";$("heading").textContent=(c.role?.icon||"🧑")+" "+(c.role?.name||"Player")+" · "+names[c.engine];$("sub").textContent=(c.raw||"Your interactive adventure")+" ";$("instruction").textContent=c.engine==="sky_delivery"?"Move your character and click the targets to complete deliveries.":c.engine==="click_catcher"?"Click the floating items to collect them.":"Explore your world: move around and click things to interact."; $("controls").textContent="DRAG YOUR CHARACTER · CLICK THE FLOATING OBJECTS";const actor=$("actor"),field=$("playfield");actor.textContent=c.role?.icon||"🧑";function position(){actor.style.left=actorX+"%";actor.style.top=actorY+"%"}function toast(t){$("toast").textContent=t}function addItems(){items.forEach(x=>x.el.remove());items=[];const icons=c.engine==="sky_delivery"?[objIcon,"🏠","📦","🏡","✉️"]:c.engine==="click_catcher"?[objIcon,objIcon,"⭐","🪙","✨","🐟"]:["🌳","🏠",objIcon,"🪨","🌼","📦"];icons.forEach((icon,i)=>{const el=document.createElement("button");el.className="item";el.type="button";el.textContent=icon;el.style.left=(18+(i%3)*27)+"%";el.style.top=(18+Math.floor(i/3)*28)+"%";el.setAttribute("aria-label","Interact with "+icon);el.addEventListener("click",()=>{score+=c.engine==="sky_delivery"?25:10;$("score").textContent=score;toast(c.engine==="sky_delivery"?"Delivery complete! +25":"Nice! +10 points");el.remove();items=items.filter(v=>v.el!==el);if(!items.length){toast("All done! Restart to play again.");}});field.appendChild(el);items.push({el})})}actor.addEventListener("pointerdown",e=>{drag=true;actor.setPointerCapture(e.pointerId)});actor.addEventListener("pointermove",e=>{if(!drag)return;const r=field.getBoundingClientRect();actorX=Math.max(0,Math.min(88,(e.clientX-r.left)/r.width*100));actorY=Math.max(5,Math.min(78,(e.clientY-r.top)/r.height*100));position()});actor.addEventListener("pointerup",()=>drag=false);actor.addEventListener("pointercancel",()=>drag=false);$("restart").addEventListener("click",()=>{score=0;actorX=12;actorY=42;$("score").textContent=0;position();addItems();toast("New round started!")});position();addItems()})();`;
    return {"index.html":html,"style.css":css,"script.js":script};
  }

  function generateSite(name, prompt) {
    if (isShapeGame(prompt)) return generateShapeGame(name);
    if (isRestaurantSim(prompt)) return generateRestaurantSim(name);
    if (/\b(i am|im|i\x27m|i am a|im a|i\x27m a|i am an|im an|i\x27m an)\b|\b(simulator|simulation|roleplay|role-play)\b/i.test(prompt) || /\b(deliver mail|collect|catch|explore|drive|grow crops|fly around)\b/i.test(prompt)) return generateExperience(name, prompt);
    const safeName = escapeHtml(name);
    const kind = detectKind(prompt);
    const theme = detectTheme(prompt);
    const t = themeStyles(theme);
    const { preset, features } = buildSections(kind, safeName, prompt);
    const aeroDecor = theme === "aero" ? '<div class="bubble bubble-one"></div><div class="bubble bubble-two"></div><div class="bubble bubble-three"></div><div class="cloud cloud-one"></div><div class="cloud cloud-two"></div>' : "";
    const cards = features.map(([icon, heading, copy]) =>
      '<article class="feature-card"><span class="feature-icon">' + icon + '</span><h3>' + heading + '</h3><p>' + copy + '</p></article>'
    ).join("\n");

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#eaf7ff">
  <title>${safeName}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  ${aeroDecor}
  <header class="site-header">
    <a class="brand" href="#"> <span class="brand-mark">✦</span> ${safeName}</a>
    <nav aria-label="Main navigation"><a href="#home">Home</a><a href="#discover">Discover</a><a href="#about">About</a></nav>
    <a class="nav-cta" href="#contact">Say hello</a>
  </header>
  <main>
    <section class="hero" id="home">
      <div class="hero-copy">
        <span class="eyebrow">${preset.tag}</span>
        <h1>${preset.headline}</h1>
        <p>${preset.sub}</p>
        <div class="hero-actions"><a class="primary-button" href="#discover">${preset.button} <span>↗</span></a><a class="secondary-link" href="#about">Learn more</a></div>
        <div class="hero-note"><span class="status-dot"></span> A fresh little corner of the internet</div>
      </div>
      <div class="hero-art" aria-label="Decorative illustration"><div class="art-orbit orbit-one"></div><div class="art-orbit orbit-two"></div><div class="art-core"><span>✦</span><strong>${safeName.slice(0, 1).toUpperCase()}</strong></div><span class="art-spark spark-one">✧</span><span class="art-spark spark-two">✦</span><span class="art-spark spark-three">✧</span></div>
    </section>
    <section class="intro" id="about"><span class="eyebrow">A LITTLE INTRODUCTION</span><h2>Welcome to ${safeName}.</h2><p>${escapeHtml(prompt).replace(/\n/g, " ")}</p></section>
    <section class="discover" id="discover"><div class="section-heading"><div><span class="eyebrow">TAKE A LOOK AROUND</span><h2>A few things to discover</h2></div><span class="section-mark">✦</span></div><div class="feature-grid">${cards}</div></section>
    <section class="contact" id="contact"><div><span class="eyebrow">YOUR NEXT STEP</span><h2>Let's make something happen.</h2><p>Thanks for stopping by. This is your website, so make it yours.</p></div><button class="primary-button" id="hello-button" type="button">Send a little hello <span>↗</span></button></section>
  </main>
  <footer><span>© <span id="year"></span> ${safeName}</span><span>Created with AeroHost <b>✦</b></span><a href="#home">Back to top ↑</a></footer>
  <script src="script.js"></script>
</body>
</html>`;

    const css = `:root{--ink:${t.ink};--muted:${t.muted};--accent:${t.accent};--accent2:${t.accent2};--panel:${t.panel};--line:${t.border};--page:${t.bg}}*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;min-height:100vh;background:var(--page);background-attachment:fixed;color:var(--ink);font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;overflow-x:hidden}a{color:inherit;text-decoration:none}.site-header{height:82px;max-width:1180px;margin:auto;padding:0 28px;display:flex;align-items:center;justify-content:space-between;position:relative;z-index:2}.brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:18px}.brand-mark{display:grid;place-items:center;width:34px;height:34px;border-radius:12px;background:linear-gradient(135deg,var(--accent),var(--accent2));color:white;box-shadow:0 7px 18px color-mix(in srgb,var(--accent) 25%,transparent)}nav{display:flex;gap:30px;color:var(--muted);font-size:13px;font-weight:650}nav a:hover,.secondary-link:hover,footer a:hover{color:var(--accent)}.nav-cta{padding:10px 17px;border:1px solid var(--line);border-radius:999px;background:var(--panel);font-size:13px;font-weight:700}.hero{max-width:1180px;min-height:570px;margin:auto;padding:70px 7%;display:grid;grid-template-columns:1.1fr .9fr;align-items:center;gap:35px;position:relative}.hero-copy{position:relative;z-index:1}.eyebrow{font-size:10px;font-weight:850;letter-spacing:2.2px;color:var(--accent)}h1{font-size:clamp(46px,6.5vw,78px);line-height:1.02;letter-spacing:-4px;max-width:680px;margin:20px 0} .hero-copy>p,.intro>p,.contact p{max-width:570px;color:var(--muted);font-size:16px;line-height:1.8}.hero-actions{display:flex;align-items:center;gap:24px;margin-top:30px}.primary-button{border:0;display:inline-flex;align-items:center;gap:22px;padding:15px 20px;border-radius:13px;background:linear-gradient(135deg,var(--accent),var(--accent2));color:white;font-weight:750;font-size:13px;box-shadow:0 10px 24px color-mix(in srgb,var(--accent) 24%,transparent);cursor:pointer}.primary-button span{font-size:18px}.secondary-link{font-size:13px;font-weight:750}.hero-note{margin-top:48px;color:var(--muted);font-size:11px}.status-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--accent2);margin-right:8px;box-shadow:0 0 0 4px color-mix(in srgb,var(--accent2) 15%,transparent)}.hero-art{height:390px;display:grid;place-items:center;position:relative}.art-orbit{position:absolute;border:1px solid color-mix(in srgb,var(--accent) 24%,transparent);border-radius:50%;transform:rotate(-25deg)}.orbit-one{width:320px;height:220px}.orbit-two{width:250px;height:330px;transform:rotate(55deg)}.art-core{width:190px;height:190px;border-radius:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;background:linear-gradient(145deg,rgba(255,255,255,.95),var(--panel));border:1px solid var(--line);box-shadow:0 30px 80px rgba(30,100,145,.16),inset 0 2px 3px white;transform:rotate(-8deg)}.art-core span{font-size:24px;color:var(--accent2)}.art-core strong{font-size:88px;line-height:1;color:var(--accent);text-shadow:0 5px 20px color-mix(in srgb,var(--accent) 20%,transparent)}.art-spark{position:absolute;color:var(--accent);font-size:30px}.spark-one{top:35px;right:55px}.spark-two{bottom:55px;left:25px;color:var(--accent2)}.spark-three{top:100px;left:35px}.intro,.discover,.contact{max-width:1060px;margin:0 auto;padding:75px 35px}.intro{text-align:center;border-top:1px solid var(--line)}.intro h2,.section-heading h2,.contact h2{font-size:clamp(30px,4vw,44px);letter-spacing:-1.8px;margin:13px 0}.intro>p{margin:0 auto}.section-heading{display:flex;align-items:end;justify-content:space-between;margin-bottom:28px}.section-mark{font-size:32px;color:var(--accent2)}.feature-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.feature-card{padding:25px;border:1px solid var(--line);border-radius:20px;background:var(--panel);box-shadow:0 12px 30px rgba(40,90,120,.06);backdrop-filter:blur(12px)}.feature-icon{width:42px;height:42px;display:grid;place-items:center;border-radius:14px;background:color-mix(in srgb,var(--accent) 12%,white);color:var(--accent);font-size:20px}.feature-card h3{margin:20px 0 8px;font-size:17px}.feature-card p{margin:0;color:var(--muted);font-size:13px;line-height:1.7}.contact{margin-top:25px;margin-bottom:55px;padding:42px 45px;border:1px solid var(--line);border-radius:26px;background:var(--panel);display:flex;align-items:center;justify-content:space-between;gap:25px;backdrop-filter:blur(12px)}.contact h2{font-size:32px}.contact p{font-size:13px;margin-bottom:0}footer{max-width:1180px;margin:auto;padding:25px 30px 35px;border-top:1px solid var(--line);display:flex;justify-content:space-between;gap:15px;color:var(--muted);font-size:11px}footer b{color:var(--accent)}.bubble{position:fixed;border:1px solid rgba(255,255,255,.9);border-radius:50%;background:linear-gradient(135deg,rgba(255,255,255,.55),rgba(90,205,235,.13));box-shadow:inset -8px -10px 18px rgba(54,160,205,.1),0 12px 30px rgba(50,140,180,.08);pointer-events:none}.bubble-one{width:65px;height:65px;top:22%;right:5%}.bubble-two{width:28px;height:28px;top:65%;left:4%}.bubble-three{width:42px;height:42px;bottom:12%;right:8%}.cloud{position:fixed;width:115px;height:36px;border-radius:50px;background:rgba(255,255,255,.42);filter:blur(1px);pointer-events:none}.cloud:before,.cloud:after{content:"";position:absolute;background:inherit;border-radius:50%}.cloud:before{width:50px;height:50px;left:18px;bottom:5px}.cloud:after{width:40px;height:40px;right:15px;bottom:4px}.cloud-one{top:18%;left:-35px}.cloud-two{bottom:22%;right:-45px}@media(max-width:760px){.site-header{height:70px;padding:0 18px}nav{gap:13px;font-size:11px}.nav-cta{display:none}.hero{min-height:auto;padding:65px 25px 35px;grid-template-columns:1fr}.hero-art{height:260px;grid-row:1}.art-core{width:145px;height:145px;border-radius:38px}.art-core strong{font-size:65px}.orbit-one{width:250px;height:170px}.orbit-two{width:190px;height:250px}h1{font-size:50px;letter-spacing:-2.5px}.hero-note{margin-top:30px}.intro,.discover,.contact{padding:55px 23px}.feature-grid{grid-template-columns:1fr}.contact{align-items:flex-start;flex-direction:column}footer{padding:22px;flex-wrap:wrap}footer span:nth-child(2){display:none}}@media(prefers-reduced-motion:no-preference){.art-core{animation:float 6s ease-in-out infinite}.bubble{animation:rise 12s ease-in-out infinite alternate}@keyframes float{50%{transform:translateY(-10px) rotate(-5deg)}}@keyframes rise{to{transform:translateY(-35px)}}}`;
    const script = `document.getElementById("year").textContent = new Date().getFullYear();\ndocument.getElementById("hello-button")?.addEventListener("click", () => { alert("Thanks for visiting! You can customize this button in script.js."); });\n`;
    return { "index.html": html, "style.css": css, "script.js": script };
  }

  function showPreview(files) {
    let html = files["index.html"];
    html = html.replace(/<link\b[^>]*href=["']style\.css["'][^>]*>/i, "<style>" + files["style.css"] + "</style>");
    html = html.replace(/<script\b[^>]*src=["']script\.js["'][^>]*><\/script>/i,
      "<script>" + files["script.js"].replace(/<\/script/gi, "<\\/script") + "</script>");
    preview.srcdoc = html;
  }

  generateButton?.addEventListener("click", () => {
    const description = $("#ai-prompt")?.value.trim() || "";
    const name = $("#ai-project-name")?.value.trim() || "My Website";
    if (!description) {
      setStatus("Please describe the website you want to create.");
      $("#ai-prompt")?.focus();
      return;
    }
    if (description.length > 1200) {
      setStatus("Please shorten your description to 1,200 characters or fewer.");
      return;
    }

    try {
      generatedFiles = generateSite(name.slice(0, 48), description);
      showPreview(generatedFiles);
      saveButton.disabled = false;
      if (resultLabel) resultLabel.textContent = "Your Quick Builder website is ready. Preview it, then add it to your projects.";
      setStatus("Website created locally. No AI model or tokens were used!");
    } catch (error) {
      generatedFiles = null;
      saveButton.disabled = true;
      setStatus(error.message || "Could not build the website.");
    }
  });

  saveButton?.addEventListener("click", () => {
    if (!generatedFiles || !window.AeroHost?.addGeneratedProject) {
      setStatus("Could not connect to the AeroHost project system. Refresh and try again.");
      return;
    }
    const name = $("#ai-project-name")?.value.trim() || "My Website";
    if (window.AeroHost.addGeneratedProject(name, generatedFiles)) {
      saveButton.disabled = true;
      if (resultLabel) resultLabel.textContent = "Saved to My projects!";
      setStatus("Saved! Your website is ready to edit or publish.");
    }
  });

  setStatus("Ready to build locally. No AI tokens required.");
})();