(() => {
  "use strict";

  // AeroHost Game Component Library: lightweight 2D movement and physics.
  // Browser-native JavaScript only. No API, model, GPU, or external dependency.
  const GameComponents = (() => {
    class PhysicsWorld {
      constructor(options = {}) {
        this.gravity = Number.isFinite(options.gravity) ? options.gravity : 0.55;
        this.friction = Number.isFinite(options.friction) ? options.friction : 0.84;
        this.maxVelocity = Number.isFinite(options.maxVelocity) ? options.maxVelocity : 12;
        this.bodies = [];
        this.keys = Object.create(null);
        this.boundKeys = false;
      }
      createBody(options = {}) {
        const body = {
          x: options.x || 0, y: options.y || 0,
          width: options.width || 32, height: options.height || 32,
          vx: 0, vy: 0, speed: options.speed || 3,
          jumpStrength: options.jumpStrength || 10,
          gravityScale: options.gravityScale ?? 1,
          grounded: false, flying: !!options.flying,
          controls: options.controls !== false,
          onGround: typeof options.onGround === "function" ? options.onGround : null
        };
        this.bodies.push(body);
        return body;
      }
      bindKeyboard(target = window) {
        if (this.boundKeys || !target?.addEventListener) return;
        this.boundKeys = true;
        target.addEventListener("keydown", event => {
          const key = event.key.toLowerCase();
          if (["arrowup","arrowdown","arrowleft","arrowright"," "].includes(key)) event.preventDefault();
          this.keys[key] = true;
        }, { passive: false });
        target.addEventListener("keyup", event => { this.keys[event.key.toLowerCase()] = false; });
        target.addEventListener("blur", () => { this.keys = Object.create(null); });
      }
      jump(body, strength = body.jumpStrength) {
        if (body.grounded || body.flying) {
          body.vy = -Math.abs(strength);
          body.grounded = false;
          return true;
        }
        return false;
      }
      move(body, dx, dy = 0) {
        body.vx += dx;
        body.vy += dy;
      }
      update(platforms = [], bounds = null) {
        for (const body of this.bodies) {
          if (body.controls) {
            const left = this.keys.arrowleft || this.keys.a;
            const right = this.keys.arrowright || this.keys.d;
            const up = this.keys.arrowup || this.keys.w;
            const down = this.keys.arrowdown || this.keys.s;
            if (left) body.vx -= body.speed * 0.22;
            if (right) body.vx += body.speed * 0.22;
            if (body.flying) {
              if (up) body.vy -= body.speed * 0.22;
              if (down) body.vy += body.speed * 0.22;
            } else if ((up || this.keys[" "]) && body.grounded) this.jump(body);
          }
          if (!body.flying) body.vy += this.gravity * body.gravityScale;
          body.vx = Math.max(-this.maxVelocity, Math.min(this.maxVelocity, body.vx));
          body.vy = Math.max(-this.maxVelocity, Math.min(this.maxVelocity, body.vy));
          body.x += body.vx;
          body.y += body.vy;
          body.vx *= this.friction;
          if (body.flying) body.vy *= this.friction;
          body.grounded = false;
          for (const p of platforms) {
            const overlapsX = body.x < p.x + p.width && body.x + body.width > p.x;
            const wasAbove = body.y - body.vy + body.height <= p.y + 2;
            if (overlapsX && wasAbove && body.y + body.height >= p.y && body.vy >= 0) {
              body.y = p.y - body.height;
              body.vy = 0;
              body.grounded = true;
            }
          }
          if (bounds) {
            if (body.x < bounds.x) { body.x = bounds.x; body.vx = 0; }
            if (body.y < bounds.y) { body.y = bounds.y; body.vy = 0; }
            if (body.x + body.width > bounds.x + bounds.width) {
              body.x = bounds.x + bounds.width - body.width; body.vx = 0;
            }
            if (body.y + body.height > bounds.y + bounds.height) {
              body.y = bounds.y + bounds.height - body.height; body.vy = 0; body.grounded = true;
            }
          }
          if (body.grounded && body.onGround) body.onGround(body);
        }
      }
      overlaps(a, b) {
        return a.x < b.x + b.width && a.x + a.width > b.x &&
          a.y < b.y + b.height && a.y + a.height > b.y;
      }
      removeBody(body) {
        const index = this.bodies.indexOf(body);
        if (index >= 0) this.bodies.splice(index, 1);
      }
      clear() { this.bodies.length = 0; this.keys = Object.create(null); }
    }
    return Object.freeze({ PhysicsWorld, version: "1.0.0" });
  })();
  window.AeroHostGameComponents = Object.assign(window.AeroHostGameComponents || {}, {
    movement: GameComponents
  });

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
    const p = String(prompt || "").toLowerCase();
    const shapeIntent = /\b(shape|shapes|cube|cubes|sphere|spheres|pyramid|torus)\b/.test(p);
    const manipulationIntent = /\b(drag|drop|spawn|move|arrange|playground|sandbox)\b/.test(p);
    return (shapeIntent && (manipulationIntent || /\b(playground|sandbox|3d|three[- ]?d)\b/.test(p))) ||
      /\b(3d shape playground|object playground|shape sandbox)\b/.test(p);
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
<footer>TRAINING MODE · A FICTIONAL FAST-FOOD COUNTER SIMULATOR</footer></main><script>window.AEROHOST_BUILD_SPEC=${builderSpec};</script><script src="script.js"></script></body></html>`;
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


  // AeroHost Prompt Interpreter v3: deterministic phrase and event-frame parser.
  // Local-only: no model, API, network request, or external dependency.
  function interpretPrompt(prompt) {
    const raw = String(prompt || "").trim();
    const normalized = raw.normalize("NFKC").toLowerCase()
      .replace(/[’']/g, "'")
      .replace(/[^a-z0-9\s'-]/g, " ")
      .replace(/\s+/g, " ").trim();
    const words = normalized.split(" ").filter(Boolean);
    // Compromise adds lightweight part-of-speech analysis. If its CDN script
    // is unavailable, the existing deterministic interpreter still works.
    const languageAnalysis = (() => {
      try {
        if (typeof window.nlp !== "function") {
          return { available:false, nouns:[], verbs:[], adjectives:[] };
        }
        const doc = window.nlp(raw);
        return {
          available:true,
          nouns:doc.nouns().out("array").slice(0,12),
          verbs:doc.verbs().out("array").slice(0,12),
          adjectives:doc.adjectives().out("array").slice(0,12)
        };
      } catch (_) {
        return { available:false, nouns:[], verbs:[], adjectives:[] };
      }
    })();
    const matchFirst = (patterns) => {
      for (const item of patterns) {
        const match = normalized.match(item.pattern);
        if (match) return { value:item.value, evidence:match[0], index:match.index, length:match[0].length };
      }
      return null;
    };
    const roles = [
      {pattern:/\btoy robot\b/,name:"toy robot",icon:"🤖"},
      {pattern:/\b(seagull|sea gull|gull)\b/,name:"seagull",icon:"🕊️"},
      {pattern:/\b(dragon|wyvern)\b/,name:"dragon",icon:"🐉"},
      {pattern:/\b(fox|foxes)\b/,name:"fox",icon:"🦊"},
      {pattern:/\b(cat|kitten|feline)\b/,name:"cat",icon:"🐱"},
      {pattern:/\b(dog|puppy|canine)\b/,name:"dog",icon:"🐶"},
      {pattern:/\b(eagle|owl|parrot|bird)\b/,name:"bird",icon:"🐦"},
      {pattern:/\b(astronaut|space explorer)\b/,name:"astronaut",icon:"🧑‍🚀"},
      {pattern:/\b(robot|android)\b/,name:"robot",icon:"🤖"},
      {pattern:/\b(farmer|rancher|gardener)\b/,name:"farmer",icon:"🧑‍🌾"},
      {pattern:/\b(bus driver|taxi driver|truck driver|driver)\b/,name:"driver",icon:"🚌"},
      {pattern:/\b(mail carrier|postman|postwoman|mailman|postal worker)\b/,name:"mail carrier",icon:"📮"},
      {pattern:/\b(chef|cook)\b/,name:"chef",icon:"🧑‍🍳"},
      {pattern:/\b(cashier|shopkeeper|store clerk)\b/,name:"cashier",icon:"🧑‍💼"},
      {pattern:/\b(waiter|waitress|server)\b/,name:"server",icon:"🧑‍🍳"}
    ];
    const roleMatches = [];
    for (const item of roles) {
      const match = normalized.match(item.pattern);
      if (match) roleMatches.push({name:item.name,icon:item.icon,evidence:match[0],index:match.index});
    }
    roleMatches.sort((a,b)=>a.index-b.index);
    const actionPatterns = [
      {pattern:/\b(deliver(?:s|ed|ing)?|make deliveries)\b/,value:"delivery"},
      {pattern:/\b(fly|flies|flying|soar(?:s|ing)?|glid(?:e|es|ing))\b/,value:"flight"},
      {pattern:/\b(swim|swims|swimming|swam)\b/,value:"swimming"},
      {pattern:/\b(bak(?:e|es|ed|ing))\b/,value:"baking"},
      {pattern:/\b(cook(?:s|ed|ing)?|prepar(?:e|es|ed|ing) food)\b/,value:"cooking"},
      {pattern:/\b(plant(?:s|ed|ing)?|harvest(?:s|ed|ing)?|farm(?:s|ed|ing)?)\b/,value:"farming"},
      {pattern:/\b(driv(?:e|es|en|ing)|steer(?:s|ed|ing)?)\b/,value:"driving"},
      {pattern:/\b(build(?:s|ing)?|construct(?:s|ed|ing)?|spawn(?:s|ed|ing)?|craft(?:s|ed|ing)?)\b/,value:"building"},
      {pattern:/\b(collect(?:s|ed|ing)?|gather(?:s|ed|ing)?|pick(?:s|ed|ing)? up)\b/,value:"collecting"},
      {pattern:/\b(serve(?:s|d|ing)?|help(?:s|ed|ing)? customers)\b/,value:"serving"},
      {pattern:/\b(manag(?:e|es|ed|ing)|operat(?:e|es|ed|ing))\b/,value:"management"},
      {pattern:/\b(explor(?:e|es|ed|ing)|ventur(?:e|es|ed|ing)|wander(?:s|ed|ing)?|discover(?:s|ed|ing)?)\b/,value:"exploration"},
      {pattern:/\b(run(?:s|ning)?|walk(?:s|ed|ing)?|jump(?:s|ed|ing)?)\b/,value:"movement"}
    ];
    const actionMatches = [];
    for (const item of actionPatterns) {
      const match = normalized.match(item.pattern);
      if (match) actionMatches.push({value:item.value,evidence:match[0],index:match.index,length:match[0].length});
    }
    actionMatches.sort((a,b)=>a.index-b.index);
    const negationBefore = (index) => {
      const prefix = normalized.slice(Math.max(0,index-42),index);
      return /\b(?:not|never|don't|do not|doesn't|does not|without|cannot|can't)\s+(?:(?:really|actually|currently|ever)\s+)?(?:\w+(?:\s+|$)){0,2}$/.test(prefix);
    };
    const activeActions = actionMatches.filter(item=>!negationBefore(item.index));
    const primaryAction = activeActions[0] || null;
    const negatedActions = actionMatches.filter(item=>negationBefore(item.index));
    const action = primaryAction?.value || (negatedActions.length ? "unspecified" : "unspecified");
    const actionIndex = primaryAction?.index ?? -1;

    const actorMatch = roleMatches.find(item =>
      actionIndex < 0 || item.index < actionIndex
    ) || null;
    const recipientMatch = roleMatches.find(item =>
      primaryAction && item.index > actionIndex &&
      /\b(?:to|for|toward|towards)\s+(?:a|an|the)?\s*$/.test(normalized.slice(Math.max(0,item.index-24),item.index))
    ) || null;
    const genericRecipientMatch = primaryAction ? normalized.match(
      /\b(?:to|for|toward|towards)\s+(?:a|an|the)?\s*(children|kids|customers|clients|passengers|visitors|guests|residents|neighbors|neighbours|students|patients|families|people|villagers|citizens|tourists|workers|teachers|friends|animals|pets)\b/
    ) : null;
    const recipientValue = recipientMatch?.name || genericRecipientMatch?.[1] || "unspecified";
    const role = actorMatch
      ? {name:actorMatch.name,icon:actorMatch.icon}
      : {name:"player",icon:"🧑"};

    const locationPatterns = [
      /\b(?:inside|within|around|through|across|in|at|on)\s+(?:a|an|the)\s+([a-z][a-z0-9' -]{1,42}?)(?=\s+(?:while|where|with|and|but|that|who|which|to|for)\b|[,.!?]|$)/,
      /\b(?:inside|within|around|through|across|in|at)\s+([a-z][a-z0-9' -]{1,42}?)(?=\s+(?:while|where|with|and|but|that|who|which|to|for)\b|[,.!?]|$)/
    ];
    let locationMatch = null;
    for (const pattern of locationPatterns) {
      const match = normalized.match(pattern);
      if (match) {
        locationMatch = {value:match[1].trim(),evidence:match[0],index:match.index};
        break;
      }
    }
    if (!locationMatch && primaryAction) {
      const exploredPlace = normalized.match(/\b(?:explor(?:e|es|ed|ing)|ventur(?:e|es|ed|ing)|wander(?:s|ed|ing)?)(?:\s+(?:into|around|through|in))?\s+(?:a|an|the)?\s*([a-z][a-z0-9' -]{1,42}?)(?=\s+(?:while|where|with|and|but|that|who|which|to|for)\b|[,.!?]|$)/);
      if (exploredPlace) locationMatch = {value:exploredPlace[1].trim(),evidence:exploredPlace[0],index:exploredPlace.index};
    }
    const destinationMatch = primaryAction
      ? normalized.match(/\b(?:to|toward|towards)\s+(?:a|an|the)\s+([a-z][a-z0-9' -]{1,35}?)(?=\s+(?:while|where|with|and|but)\b|[,.!?]|$)/)
      : null;
    let object = "";
    if (primaryAction) {
      const tail = normalized.slice(primaryAction.index + primaryAction.length);
      const beginsWithRelation = /^\s+(?:in|inside|around|through|across|within|at|on|to|toward|towards)\b/.test(tail);
      const objectMatch = !beginsWithRelation
        ? tail.match(/^\s+(?:the |a |an )?([a-z][a-z0-9' -]{1,35}?)(?=\s+(?:in|inside|around|at|on|to|toward|towards|with|for|while|and|but)\b|[,.!?]|$)/)
        : null;
      if (objectMatch) object = objectMatch[1].trim();
    }
    if (recipientValue !== "unspecified" && object === recipientValue) object = "";
    if (locationMatch && object === locationMatch.value) object = "";

    const moodMatch = matchFirst([
      {pattern:/\b(cozy|cosy|warm|sleepy|calm|serene)\b/,value:"cozy"},
      {pattern:/\b(chaotic|wild|crazy|energetic)\b/,value:"energetic"},
      {pattern:/\b(dreamy|magical|whimsical)\b/,value:"dreamy"},
      {pattern:/\b(retro|pixel|vintage|nostalgic)\b/,value:"retro"},
      {pattern:/\b(spooky|scary|eerie|haunted)\b/,value:"spooky"},
      {pattern:/\b(dark|moody)\b/,value:"dark"}
    ]);
    const dimensionMatch = matchFirst([
      {pattern:/\b(2d|two dimensional|two-dimensional)\b/,value:"2D"},
      {pattern:/\b(3d|three dimensional|three-dimensional)\b/,value:"3D"}
    ]);
    const perspectiveMatch = matchFirst([
      {pattern:/\b(top[- ]down|overhead)\b/,value:"top-down"},
      {pattern:/\b(side[- ]view|side scrolling|side-scrolling)\b/,value:"side-view"},
      {pattern:/\b(first[- ]person)\b/,value:"first-person"},
      {pattern:/\b(third[- ]person)\b/,value:"third-person"}
    ]);
    const dimensionDecision = (() => {
      if (dimensionMatch) return { value:dimensionMatch.value, source:"explicit", confidence:1, reason:"The prompt explicitly names a dimension." };
      if (perspectiveMatch?.value === "first-person" || perspectiveMatch?.value === "third-person") {
        return { value:"3D", source:"inferred", confidence:0.82, reason:"First-person and third-person viewpoints usually imply a 3D world." };
      }
      if (perspectiveMatch?.value === "top-down" || perspectiveMatch?.value === "side-view" ||
          /\b(pixel art|pixel game|sprite|2d platformer|side scroller|side-scroller|top down game|top-down game)\b/.test(normalized)) {
        return { value:"2D", source:"inferred", confidence:0.9, reason:"The requested visual style or camera is commonly implemented in 2D." };
      }
      if (/\b(3d model|3d world|3d environment|three dimensional world|immersive 3d|realistic 3d|walk around in 3d|3d objects)\b/.test(normalized)) {
        return { value:"3D", source:"inferred", confidence:0.86, reason:"The prompt describes a spatial 3D environment or objects." };
      }
      return { value:"2D", source:"default", confidence:0.55, reason:"2D is the lightweight default for AeroHost's currently implemented game engines." };
    })();
    const features = ["gallery","guestbook","music player","timer","shop","journal","inventory","map","leaderboard"]
      .filter(word=>normalized.includes(word));
    const websiteIntent = /\b(website|web site|landing page|portfolio|homepage|blog|online store)\b/.test(normalized);
    const explicitGameIntent = /\b(game|gaming|platformer|simulator|simulation|playable|gameplay|interactive game)\b/.test(normalized);
    const roleAsPlayer = !!actorMatch && /\b(i am|i'm|im|play as|pretend to be|act as|you are|become)\b/.test(normalized);
    const intent = websiteIntent && !explicitGameIntent ? "website" :
      explicitGameIntent || roleAsPlayer || (!!primaryAction && !!actorMatch) ? "interactive_experience" : "website";

    const engineByAction = {
      delivery:"delivery",flight:"flight",baking:"bake",cooking:"cook",farming:"farm",
      driving:"drive",building:"build",collecting:"collect",serving:"serve",
      management:"manage",exploration:"explore",movement:"movement"
    };
    const engine = engineByAction[action] || "explore";
    const source = (match, fallback) => match ? "explicit" : fallback;
    const eventFrames = (primaryAction ? [{
      actor:role.name,
      action:primaryAction.value,
      object:object || "unspecified",
      recipient:recipientValue,
      destination:destinationMatch?.[1]?.trim() || "unspecified",
      negated:false,
      evidence:primaryAction.evidence
    }] : []).concat(negatedActions.map(item=>({
      actor:role.name,action:item.value,object:"unspecified",recipient:"unspecified",
      destination:"unspecified",negated:true,evidence:item.evidence
    })));
    const slots = {
      subject:{value:role.name,source:source(actorMatch,"unknown"),evidence:actorMatch?.evidence || "No clear player character found"},
      action:{value:action,source:primaryAction?"explicit":negatedActions.length?"negated":"unknown",evidence:primaryAction?.evidence || negatedActions[0]?.evidence || "No clear activity phrase found"},
      object:{value:object || "unspecified",source:object?"explicit":"unknown",evidence:object || "No clear action object found"},
      recipient:{value:recipientValue,source:recipientMatch || genericRecipientMatch?"explicit":"unknown",evidence:recipientMatch?.evidence || genericRecipientMatch?.[0] || "No clear recipient found"},
      destination:{value:destinationMatch?.[1]?.trim() || "unspecified",source:destinationMatch?"explicit":"unknown",evidence:destinationMatch?.[0] || "No clear destination found"},
      location:{value:locationMatch?.value || "unspecified",source:locationMatch?"explicit":"unknown",evidence:locationMatch?.evidence || "No clear location phrase found"},
      mood:{value:moodMatch?.value || "neutral",source:moodMatch?"explicit":"default",evidence:moodMatch?.evidence || "No mood word found"},
      features
    };
    return {
      raw,normalized,intent,
      role,activity:{name:engine,label:action},
      object:{name:object || "items",icon:"✨"},
      setting:locationMatch?{name:locationMatch.value,icon:"📍"}:{name:"world",icon:"🌤️"},
      slots,eventFrames,languageAnalysis,
      dimension:dimensionDecision.value,
      dimensionDecision,
      perspective:perspectiveMatch?.value || "undetermined",
      negated:!primaryAction && negatedActions.length>0,
      engine,
      parser:{version:"3.3.0",languageHelper:languageAnalysis.available?"Compromise.js":"built-in fallback",tokens:words.length,recognizedActions:actionMatches.length,activeActions:activeActions.length}
    };
  }

  function buildPromptPlan(interpreted) {
    const compiled = compileExperienceBlueprint(interpreted);
    const blueprint = compiled.blueprint;
    const dimensionDecision = interpreted.dimensionDecision || {
      value:interpreted.dimension || "2D", source:"default", confidence:0.55,
      reason:"2D is the lightweight default."
    };
    const perspective = interpreted.perspective !== "undetermined" ? interpreted.perspective :
      (interpreted.engine === "platformer" ? "side-view" : "top-down");
    const components = [...new Set([
      "movement",
      ...(interpreted.engine === "platformer" ? ["physics","collision"] : []),
      ...(interpreted.engine === "flight" ? ["flight-controls"] : []),
      ...(interpreted.engine === "bake" || interpreted.engine === "cook" ? ["ingredient-collection","task-sequencing"] : []),
      ...(interpreted.engine === "delivery" ? ["pickup","delivery-targets"] : []),
      ...(interpreted.engine === "collect" ? ["collectibles","inventory"] : []),
      ...(interpreted.engine === "build" ? ["object-spawning","drag-and-drop"] : []),
      ...(interpreted.engine === "serve" ? ["customer-orders","task-state"] : []),
      "camera","interaction"
    ])];
    return {
      projectType:interpreted.intent,
      dimension:dimensionDecision.value,
      dimensionSource:dimensionDecision.source,
      dimensionConfidence:dimensionDecision.confidence,
      dimensionReason:dimensionDecision.reason,
      perspective,character:interpreted.role.name,setting:interpreted.setting.name,
      activity:interpreted.slots.action.value,object:interpreted.object.name,
      mood:interpreted.slots.mood.value,
      controls:{forward:"W",left:"A",backward:"S",right:"D",interact:"E"},
      components:[...new Set([...components,...blueprint.components])],
      engineId:blueprint.engineId,engineStatus:blueprint.engineStatus,
      eventFrames:interpreted.eventFrames || [],
      objective:blueprint.objective,gameplayLoop:blueprint.gameplayLoop,
      mechanics:blueprint.mechanics,winCondition:blueprint.winCondition,
      progression:blueprint.progression,
      builderInstructions:blueprint.builderInstructions,
      gameDesign:blueprint.gameDesign,
      blueprintVersion:blueprint.version
    };
  }

  function renderPromptReport(interpreted, plan) {
    let panel=document.getElementById("ai-interpretation-report");
    if(!panel){
      panel=document.createElement("section");
      panel.id="ai-interpretation-report";
      panel.style.cssText="margin-top:16px;padding:16px;border:1px solid #c8e7f3;border-radius:16px;background:linear-gradient(135deg,#f5fcff,#eaf8ff);color:#174764;font:13px/1.5 system-ui,sans-serif";
      document.getElementById("ai-progress")?.insertAdjacentElement("afterend",panel);
    }
    const row=(label,value)=>"<div style='display:flex;justify-content:space-between;gap:12px;padding:5px 0;border-bottom:1px solid #d8edf5'><span style='color:#648398'>"+escapeHtml(label)+"</span><strong style='text-align:right'>"+escapeHtml(value)+"</strong></div>";
    const formatList=(value,separator=", ")=>{
      if(value==null)return "Not specified";
      if(Array.isArray(value))return value.map(item=>typeof item==="object"&&item!==null?Object.values(item).filter(v=>v!=null).join(": "):String(item)).join(separator)||"None";
      if(typeof value==="object")return Object.entries(value).map(([key,item])=>key+": "+(Array.isArray(item)?item.join(" / "):String(item??""))).join(separator)||"None";
      return String(value);
    };
    const slot=(label,item)=>row(label,(item?.value??"unspecified")+" · "+(item?.source??"unknown"));
    panel.innerHTML="<h3 style='margin:0 0 10px;font-size:15px'>Prompt Interpreter Report</h3>"+
      row("Intent",interpreted.intent)+slot("Character",interpreted.slots.subject)+
      slot("Activity",interpreted.slots.action)+slot("Object",interpreted.slots.object)+
      slot("Recipient",interpreted.slots.recipient || {value:"unspecified",source:"unknown"})+
      slot("Destination",interpreted.slots.destination || {value:"unspecified",source:"unknown"})+
      slot("Location",interpreted.slots.location)+slot("Mood",interpreted.slots.mood)+
      row("Detected event frames",String(plan.eventFrames.length))+
      row("Selected engine",plan.engineId || "None available")+
      row("Engine status",plan.engineStatus || "not selected")+
      row("Blueprint version",String(plan.blueprintVersion || "unknown"))+
      row("Game genre",plan.gameDesign?.genre || "Not determined")+
      row("Player fantasy",plan.gameDesign?.playerFantasy || "Not determined")+
      row("Design pillars",(plan.gameDesign?.designPillars || []).join(" · "))+
      row("Core player verbs",(plan.gameDesign?.coreVerbs || []).join(", "))+
      row("Challenge design",plan.gameDesign?.challengeModel?.source || "Not determined")+
      row("World landmarks",(plan.gameDesign?.worldPlan?.landmarks || []).join(", "))+
      row("Language helper",interpreted.languageAnalysis?.available?"Compromise.js loaded":"Built-in fallback")+
      row("NLP nouns",(interpreted.languageAnalysis?.nouns || []).join(", ") || "None detected")+
      row("NLP verbs",(interpreted.languageAnalysis?.verbs || []).join(", ") || "None detected")+
      row("Selected dimension",plan.dimension+" · "+plan.dimensionSource+" · "+Math.round((plan.dimensionConfidence||0)*100)+"% confidence")+
      row("Dimension reasoning",plan.dimensionReason || "No reason recorded")+
      row("Perspective",plan.perspective)+
      row("Controls","W forward · A left · S backward · D right · E interact")+
      row("Components",formatList(plan.components,", "))+
      "<h3 style='margin:13px 0 6px;font-size:14px'>Instructions sent to Builder</h3>"+
      row("Player fantasy",plan.builderInstructions?.playerFantasy || "Not defined")+
      row("World dimension",plan.builderInstructions?.dimension || plan.dimension)+
      row("Dimension guidance",plan.builderInstructions?.dimensionReason || plan.dimensionReason)+
      row("Builder directive",plan.builderInstructions?.implementationDirective || "Not defined")+
      row("Required details",(plan.builderInstructions?.requiredDetails || []).join(" · "))+
      row("Unspecified details",(plan.builderInstructions?.unknowns || []).join(" · ") || "None")+
      "<h3 style='margin:13px 0 6px;font-size:14px'>Prompt Builder Blueprint</h3>"+
      row("Objective",plan.objective)+row("Gameplay loop",formatList(plan.gameplayLoop," → "))+
      row("Mechanics",formatList(plan.mechanics,", "));
  }

  function shouldGenerateExperience(prompt) {
    return interpretPrompt(prompt).intent==="interactive_experience";
  }

  // Game Designer Engine v1: turns extracted prompt meaning into a playable
  // design brief before any experience code is generated.
  function designGame(interpreted) {
    const c = interpreted || {};
    const role = c.role?.name || 'player';
    const activity = c.slots?.action?.value || c.activity?.name || 'explore';
    const setting = c.setting?.name || 'world';
    const object = c.object?.name && c.object.name !== 'items' ? c.object.name : 'unspecified';
    const recipient = c.slots?.recipient?.value || 'unspecified';
    const destination = c.slots?.destination?.value || 'unspecified';
    const mood = c.slots?.mood?.value || 'neutral';
    const dimension = c.dimension || '2D';
    const perspective = c.perspective && c.perspective !== 'undetermined' ? c.perspective : (dimension === '3D' ? 'third-person' : 'top-down');
    const designs = {
      delivery:{genre:'delivery adventure',verbs:['navigate','pick up','carry','deliver'],loop:['Find a delivery','Collect the item','Choose a route','Reach the recipient','Deliver and see the result'],objective:'Deliver items to '+(recipient!=='unspecified'?recipient:'people in the world')+(destination!=='unspecified'?' at '+destination:''),challenge:'Route choices, recognizable destinations, and varied delivery situations.',primary:['pickup and carrying','destination matching','route navigation'],secondary:['optional shortcuts','landmarks','delivery bonuses'],props:['delivery item','pickup point','recipient locations','route markers'],landmarks:['pickup point','recipient homes or stations','route landmarks'],progression:['Farther destinations','Optional route challenges','New delivery areas'],win:'Complete the requested deliveries.'},
      flight:{genre:'flight adventure',verbs:['take off','steer','change altitude','navigate'],loop:['Take off','Read the environment','Navigate the airspace','Respond to obstacles','Reach the destination'],objective:'Explore and navigate the airspace around '+setting+'.',challenge:'Momentum, altitude, turning, and obstacle spacing make flight distinct.',primary:['flight movement','altitude control','air navigation'],secondary:['wind zones','route markers','landing zones'],props:['takeoff area','air markers','obstacles','landing area'],landmarks:['launch point','air route markers','landing area'],progression:['More complex routes','Environmental conditions','New flight areas'],win:'Reach the destination or complete the flight route.'},
      driving:{genre:'driving adventure',verbs:['accelerate','steer','brake','navigate'],loop:['Receive a route','Drive through the environment','React to road features','Reach a stop','Complete the route'],objective:'Drive through '+setting+(destination!=='unspecified'?' toward '+destination:'')+'.',challenge:'Vehicle momentum, turning space, and safe stopping matter.',primary:['vehicle steering','acceleration and braking','route navigation'],secondary:['road conditions','route choices','checkpoints'],props:['vehicle','road network','route signs','checkpoints'],landmarks:['starting point','road junctions','route stops'],progression:['Longer routes','New road layouts','Handling challenges'],win:'Reach the final destination and complete required stops.'},
      swimming:{genre:'underwater exploration',verbs:['swim','dive','surface','discover'],loop:['Enter the water','Explore an area','Find points of interest','Navigate currents','Reach a destination'],objective:'Explore the underwater world of '+setting+'.',challenge:'Buoyancy, depth, and currents make movement feel aquatic.',primary:['swimming movement','depth or buoyancy','underwater discovery'],secondary:['currents','hidden discoveries','safe resting areas'],props:['underwater landmarks','plants or coral','discoverable objects'],landmarks:['water entry','reef structures','deeper discovery areas'],progression:['New underwater sections','New discoveries','Optional challenges'],win:'Discover the important places or objects.'},
      baking:{genre:'creative baking simulation',verbs:['choose','gather','prepare','combine','bake'],loop:['Choose a recipe','Gather ingredients','Prepare the mixture','Bake','Present the result'],objective:'Create a baked item through choices and preparation steps.',challenge:'Ingredient choices and step order affect the final result.',primary:['ingredient selection','preparation','recipe sequencing'],secondary:['quality scoring','recipe variations','kitchen tools'],props:['ingredients','mixing tools','oven','recipe instructions'],landmarks:['ingredient station','preparation counter','oven','serving area'],progression:['New recipes','More combinations','Advanced steps'],win:'Complete the recipe and present the result.'},
      cooking:{genre:'creative cooking simulation',verbs:['choose','prepare','cook','plate','serve'],loop:['Choose a dish','Gather ingredients','Prepare ingredients','Cook','Plate and serve'],objective:'Prepare a dish that matches the requested result.',challenge:'Ingredient selection and cooking method change the result.',primary:['ingredient selection','food preparation','cooking actions'],secondary:['recipe quality','kitchen equipment','customer preferences'],props:['ingredients','cooking stations','utensils','serving plates'],landmarks:['pantry','preparation counter','cooking station','serving counter'],progression:['New dishes','More ingredients','Complex methods'],win:'Prepare and serve the requested dish.'},
      farming:{genre:'farming simulation',verbs:['prepare soil','plant','water','tend','harvest'],loop:['Choose a plot','Prepare soil','Plant a crop','Care for it','Harvest the result'],objective:'Build a thriving farm in '+setting+'.',challenge:'Growth responds to care, time, and resource choices.',primary:['plot interaction','planting','crop growth','harvesting'],secondary:['weather','soil quality','crop variety'],props:['farm plots','seeds','water source','growing crops'],landmarks:['farmhouse','planting plots','water source','harvest area'],progression:['New crops','More plots','New farm goals'],win:'Grow and harvest the requested crops.'},
      building:{genre:'creative construction sandbox',verbs:['choose parts','place','move','rotate','combine'],loop:['Choose a piece','Place it','Adjust it','Combine pieces','Inspect the creation'],objective:'Construct a creation that expresses the players idea.',challenge:'Spatial placement and combining pieces invite experimentation.',primary:['object placement','transform and rotation','piece combination'],secondary:['snap points','material choices','optional goals'],props:['build pieces','placement surface','selection controls'],landmarks:['build area','parts area','inspection area'],progression:['More pieces','Optional construction goals','Complex structures'],win:'Complete a construction goal or create freely.'},
      collecting:{genre:'exploration and collection adventure',verbs:['explore','spot','approach','collect','organize'],loop:['Explore an area','Notice an object','Reach and collect it','Update the collection','Unlock more exploration'],objective:'Discover and collect meaningful objects throughout '+setting+'.',challenge:'Clues, optional routes, and hidden areas reward curiosity.',primary:['world exploration','object discovery','inventory'],secondary:['hidden areas','collection sets','environmental clues'],props:['collectibles','discovery clues','inventory','hidden spots'],landmarks:['starting area','exploration routes','hidden spaces'],progression:['New areas','Themed collection sets','Hidden discoveries'],win:'Complete the collection or discover the main secrets.'},
      serving:{genre:'service simulation',verbs:['greet','listen','prepare','check','serve'],loop:['Meet a customer','Understand the request','Prepare the items','Check the result','Serve and receive a response'],objective:'Help '+(recipient!=='unspecified'?recipient:'customers')+' by completing requests accurately.',challenge:'Requests vary and require understanding, preparation, and checking.',primary:['customer interaction','request matching','preparation and serving'],secondary:['request variety','service quality','task sequencing'],props:['customers','request cards','preparation stations','service counter'],landmarks:['entrance','queue','preparation area','service counter'],progression:['More varied requests','New items','More simultaneous tasks'],win:'Complete the shift requests accurately.'},
      exploration:{genre:'character-driven exploration adventure',verbs:['move','look','inspect','interact','discover'],loop:['Enter an area','Notice something interesting','Approach and interact','Discover information or an item','Use the discovery to explore further'],objective:'Experience being '+role+' in '+setting+' through meaningful exploration.',challenge:'Curiosity is rewarded through landmarks, interactive objects, and optional discoveries.',primary:['character movement','world interaction','discovery'],secondary:['environmental storytelling','optional paths','hidden points of interest'],props:['interactive objects','landmarks','environmental details','discovery markers'],landmarks:['starting point','main point of interest','optional discovery areas'],progression:['New areas','New interactions','Optional discoveries'],win:'Discover the main points of interest.'}
    };
    const key = activity === 'explore' || activity === 'movement' ? 'exploration' : activity;
    const plan = designs[key] || designs.exploration;
    const focusObject = object !== 'unspecified' ? object : (plan.props[0] || 'objects');
    const objective = activity === 'delivery' ? 'Deliver '+focusObject+' to '+(recipient !== 'unspecified' ? recipient : 'people in the world')+(destination !== 'unspecified' ? ' at '+destination : '.') : activity === 'collecting' ? 'Find and collect '+focusObject+' throughout '+setting+'.' : plan.objective;
    const playerFantasy = 'Play as '+role+' in '+setting+', where the player can '+plan.verbs.slice(0,4).join(', ')+(object !== 'unspecified' ? ' using or handling '+object : '')+(recipient !== 'unspecified' ? ' for '+recipient : '')+'.';
    const designPillars = ['Make the role feel real through actions that fit '+role+'.','Make '+setting+' feel like a place with recognizable landmarks and useful objects.','Make player choices produce visible consequences.'];
    const worldPlan = {setting,dimension,perspective,mood,focusObject,recipient,destination,landmarks:plan.landmarks,interactiveObjects:plan.props,ambientDetails:mood==='cozy'?['warm lighting','gentle ambient motion','welcoming details']:mood==='spooky'?['low visibility','subtle environmental movement','mysterious landmarks']:mood==='dreamy'?['soft lighting','floating details','unusual silhouettes']:['ambient movement','environmental decoration','distinct visual landmarks']};
    return {version:2,title:role+' - '+plan.genre,genre:plan.genre,playerFantasy,designPillars,coreVerbs:plan.verbs,gameplayLoop:plan.loop,objective,challengeModel:{source:plan.challenge,earlyChallenge:'Teach the main action clearly in a safe situation.',laterChallenge:'Combine familiar actions in a new situation instead of only increasing speed or quantity.'},worldPlan,mechanics:{primary:plan.primary,secondary:plan.secondary},props:plan.props,controls:['Use WASD or arrow keys to move where movement is relevant.','Use E or a clear on-screen action to interact.','Use pointer or touch for selection and object manipulation.'],winCondition:plan.win,progression:plan.progression,feedback:{action:'Every important action produces immediate feedback.',progress:'Show what changed and what remains.',success:'Celebrate meaningful milestones without interrupting play.'},qualityRequirements:['The main player fantasy appears in actual gameplay, not only the title.','Support at least three meaningful player verbs where the concept requires them.','World objects have distinct purposes and respond to player actions.','The core loop includes meaningful interaction or choice.','Challenge develops through new situations, not only larger score targets.','Give immediate feedback and visible progress.','Provide a complete start, playable middle, and satisfying completion or open-ended mode.']};
  }
  // AeroHost Builder v2 foundation: explicit schema and honest engine capabilities.
  const BUILDER_BLUEPRINT_SCHEMA = Object.freeze({
    id: "aerohost.experience-blueprint",
    version: 3,
    required: ["projectType","character","activity","setting","dimension","objective","gameplayLoop","mechanics","controls","winCondition","progression","engineId","components"]
  });

  const EXPERIENCE_ENGINE_REGISTRY = Object.freeze({
    space_exploration: {
      id: "space_exploration", label: "Space Exploration", status: "available",
      match: c => c.dimension !== "3D" && (c.setting?.name === "space" || c.role?.name === "astronaut"),
      renderer: "generateSpaceExplorer",
      capabilities: ["walking","space-environment","scanning","collecting-samples","mission-progress"]
    },
    toy_robot_exploration: {
      id: "toy_robot_exploration", label: "Toy Robot Room Exploration", status: "available",
      match: c => c.dimension !== "3D" && c.role?.name === "toy robot" && c.engine === "explore",
      renderer: "generateToyRobotRoom",
      capabilities: ["top-down-movement","proximity-interaction","room-discovery"]
    },
    canvas_adventure_2d: {
      id:"canvas_adventure_2d", label:"2D Canvas Adventure", status:"available",
      match: c => c.dimension !== "3D" && ["delivery","flight","driving","collect","explore","movement","swimming"].includes(c.engine),
      renderer:"generateCanvasAdventure",
      capabilities:["camera-follow","keyboard-and-touch-controls","collision-events","collectibles","mission-progress","particles","pause-and-restart"]
    },
    flight: { id:"flight", label:"Flight", status:"planned", capabilities:["flight-controls","altitude","air-obstacles"] },
    delivery: { id:"delivery", label:"Delivery", status:"planned", capabilities:["pickup","destination-matching","delivery-progress"] },
    driving: { id:"driving", label:"Driving", status:"planned", capabilities:["vehicle-physics","steering","route-stops"] },
    farming: { id:"farming", label:"Farming", status:"planned", capabilities:["planting","watering","growth","harvesting"] },
    cooking: { id:"cooking", label:"Cooking and Service", status:"planned", capabilities:["ingredients","recipes","task-sequencing","orders"] },
    building: { id:"building", label:"Creative Sandbox", status:"planned", capabilities:["object-spawning","drag-and-drop","placement"] },
    collecting: { id:"collecting", label:"Collection Quest", status:"planned", capabilities:["collectibles","inventory","progress"] }
  });

  function compileExperienceBlueprint(interpreted) {
    const design = designGame(interpreted);
    const selected = Object.values(EXPERIENCE_ENGINE_REGISTRY).find(engine =>
      engine.status === "available" && engine.match(interpreted)
    ) || null;
    const character = interpreted.role?.name || "player";
    const activity = interpreted.slots?.action?.value || "unspecified";
    const setting = interpreted.setting?.name || "world";
    const object = interpreted.object?.name || "unspecified";
    const recipient = interpreted.slots?.recipient?.value || "unspecified";
    const destination = interpreted.slots?.destination?.value || "unspecified";
    const knownDetails = [
      "Player character: " + character,
      "Main activity: " + activity,
      "Environment: " + setting,
      ...(object !== "items" && object !== "unspecified" ? ["Action object: " + object] : []),
      ...(recipient !== "unspecified" ? ["Recipient: " + recipient] : []),
      ...(destination !== "unspecified" ? ["Destination: " + destination] : [])
    ];
    const builderInstructions = {
      version: "1.1",
      dimension: interpreted.dimension || "2D",
      dimensionReason: interpreted.dimensionDecision?.reason || "Defaulted to 2D.",
      playerFantasy: "The user is portraying " + character + " who is " + activity + " in " + setting + ".",
      scenario: interpreted.raw,
      role: { character, purpose: activity },
      world: { setting, relevantObject: object, destination, dimension: interpreted.dimension || "2D" },
      target: recipient,
      objective: design.objective,
      gameplayLoop: design.gameplayLoop,
      mechanics: design.mechanics,
      controls: design.controls,
      successCondition: design.winCondition,
      progression: design.progression,
      implementationDirective: "Build an interactive experience that lets the player act as " + character + ", perform " + activity + ", and pursue this objective: " + design.objective,
      requiredDetails: knownDetails,
      unknowns: [
        ...(object === "items" || object === "unspecified" ? ["Specific action object was not identified; choose a sensible in-world object only if the selected engine requires one."] : []),
        ...(recipient === "unspecified" ? ["No recipient was explicitly identified."] : []),
        ...(destination === "unspecified" ? ["No destination was explicitly identified."] : [])
      ],
      sourceEventFrames: interpreted.eventFrames || [],
      designBrief: design
    };
    const blueprint = {
      gameDesign: design,
      schema: BUILDER_BLUEPRINT_SCHEMA.id,
      version: BUILDER_BLUEPRINT_SCHEMA.version,
      projectType: interpreted.intent,
      character, activity, setting, object, recipient, destination,
      dimension: interpreted.dimension || "2D",
      dimensionDecision: interpreted.dimensionDecision || null,
      objective: design.objective,
      gameplayLoop: design.gameplayLoop,
      mechanics: design.mechanics,
      controls: design.controls,
      winCondition: design.winCondition,
      progression: design.progression,
      engineId: selected?.id || null,
      engineStatus: selected ? "available" : "unsupported",
      components: selected?.capabilities || [],
      eventFrames: interpreted.eventFrames || [],
      builderInstructions,
      qualityRequirements: design.qualityRequirements || []
    };
    return { blueprint, engine:selected, validation:validateGameBlueprint(blueprint) };
  }

  function selectExperienceEngine(interpreted) {
    return Object.values(EXPERIENCE_ENGINE_REGISTRY).find(engine =>
      engine.status === "available" && engine.match(interpreted)
    ) || null;
  }

  function validateGameBlueprint(blueprint) {
    const required = BUILDER_BLUEPRINT_SCHEMA.required;
    const missing = required.filter(key => {
      const value = blueprint?.[key];
      return value === undefined || value === null || value === "" ||
        (Array.isArray(value) && value.length === 0);
    });
    const errors = [];
    if (blueprint?.schema !== BUILDER_BLUEPRINT_SCHEMA.id) errors.push("Unknown blueprint schema");
    if (blueprint?.version !== BUILDER_BLUEPRINT_SCHEMA.version) errors.push("Unsupported blueprint version");
    if (blueprint?.engineStatus !== "available" || !blueprint?.engineId) errors.push("No compatible implemented engine");
    return { valid: missing.length === 0 && errors.length === 0, missing, errors };
  }

  function generateSpaceExplorer(name, prompt, blueprint = null) {
    const title = escapeHtml(name);
    const builderSpec = JSON.stringify(blueprint || {}).replace(/</g, "\\u003c");
    const html = String.raw`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} - Orbital Frontier</title><link rel="stylesheet" href="style.css"></head><body>
    <main class="game"><header><div><small>AEROHOST DEEP SPACE PROGRAM · SECTOR 07</small><h1>ORBITAL FRONTIER</h1><p>${escapeHtml(prompt)}</p></div><div class="mission"><span>MISSION LOG</span><b id="mission">Find the 3 research samples</b><small id="progress">0 / 3 SAMPLES</small></div></header>
    <section class="stats"><div>OXYGEN <b id="oxygen">100%</b><i><em id="oxygenbar"></em></i></div><div>SUIT SHIELD <b id="shield">100%</b><i><em id="shieldbar"></em></i></div><div>SHIP FUEL <b id="fuel">100%</b><i><em id="fuelbar"></em></i></div><div>MODE <b id="mode">ON FOOT</b></div></section>
    <section class="toolbar"><span id="message">Landing complete. Explore the surface.</span><button id="scan">⌖ SCAN AREA</button><button id="mapbtn">MAP: ON</button><button id="restart">RESTART</button></section>
    <div class="viewport"><canvas id="space" aria-label="Interactive space exploration game"></canvas><div class="crosshair">+</div><div class="map" id="map"><b>SECTOR MAP</b><canvas id="minimap" width="180" height="120"></canvas><small>YOU ARE HERE · ◇ SAMPLES · ▲ SHIP</small></div><div class="hint" id="hint">WASD MOVE · SHIFT BOOST · E INTERACT · Q SCAN</div><div class="mobile"><div><button data-move="up">▲</button></div><div><button data-move="left">◀</button><button data-move="down">▼</button><button data-move="right">▶</button></div><button id="interact">INTERACT</button></div><div class="toast" id="toast"></div></div>
    <footer><span>SHIP: WAYFINDER · MODEL WF-03</span><span id="objective">OBJECTIVE: LOCATE THE RESEARCH SAMPLES</span><span>LOCAL GAME · NO AI TOKENS</span></footer></main><script>window.AEROHOST_BUILD_SPEC=${builderSpec};</script><script src="script.js"></script></body></html>`;
    const css = String.raw`*{box-sizing:border-box}body{margin:0;min-height:100vh;padding:18px;background:radial-gradient(ellipse at 50% 0,#263c69,#080d1b 72%);color:#e8f6ff;font-family:system-ui,sans-serif}.game{max-width:1120px;margin:auto}header{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:12px 2px 18px}header small{font:800 10px monospace;letter-spacing:2px;color:#62e8e5}h1{font-size:clamp(27px,4vw,43px);letter-spacing:3px;margin:7px 0}header p{margin:0;color:#91acc8;font-size:12px}.mission{min-width:205px;padding:13px 16px;background:#132541;border:1px solid #35577d;border-radius:12px;display:grid;gap:5px}.mission span,.mission small{font:10px monospace;letter-spacing:1px;color:#8eb4d4}.mission b{color:#73f4df;font-size:13px}.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;margin-bottom:10px}.stats>div{background:#12223c;border:1px solid #29496d;border-radius:10px;padding:10px 12px;font:10px monospace;color:#8fb0ce}.stats b{display:block;color:#e5faff;font-size:15px;margin:4px 0 6px}.stats i{height:5px;display:block;background:#263b56;border-radius:9px;overflow:hidden}.stats em{height:100%;display:block;width:100%;background:linear-gradient(90deg,#49d9d4,#a0ffe1)}.toolbar{display:flex;align-items:center;gap:9px;padding:10px 12px;background:#142744;border:1px solid #315276;border-bottom:0;font:10px monospace;color:#a5c6df}.toolbar span{flex:1}.toolbar button,.mobile button{border:1px solid #4a86a5;background:#164365;color:#e8fbff;border-radius:7px;padding:9px 11px;font-weight:800;font-size:10px;cursor:pointer}.viewport{height:min(62vw,620px);min-height:420px;position:relative;overflow:hidden;border:1px solid #42678e;background:#050a16;box-shadow:0 18px 55px #0008}canvas#space{width:100%;height:100%;display:block}.crosshair{position:absolute;left:50%;top:50%;color:#a6fff1;opacity:.28;pointer-events:none}.hint{position:absolute;left:12px;bottom:11px;padding:8px 10px;background:#071326d9;border:1px solid #345474;border-radius:6px;color:#b9d9ed;font:10px monospace;letter-spacing:.5px}.map{position:absolute;right:12px;top:12px;width:200px;padding:8px;background:#071326dc;border:1px solid #3a6285;border-radius:8px;color:#a9d4e8;font:9px monospace}.map b,.map small{display:block;letter-spacing:1px}.map canvas{width:180px;height:120px;margin:5px 0}.map small{font-size:8px;color:#81a8c6}.toast{position:absolute;left:50%;top:15px;transform:translateX(-50%);background:#e4fbff;color:#0a263b;padding:9px 14px;border-radius:8px;font-size:12px;font-weight:800;opacity:0;transition:opacity .2s;pointer-events:none;white-space:nowrap}.toast.show{opacity:1}.mobile{display:none;position:absolute;right:12px;bottom:12px;flex-direction:column;align-items:center;gap:5px}.mobile>div{display:flex;gap:5px}.mobile button{font-size:14px;padding:11px 14px;background:#103d5bdc}footer{display:flex;justify-content:space-between;gap:10px;padding:12px 2px;color:#7699b8;font:9px monospace;letter-spacing:.5px}@media(max-width:680px){body{padding:8px}header{align-items:flex-start;flex-direction:column}.mission{width:100%}.stats{grid-template-columns:repeat(2,1fr)}.viewport{min-height:500px}.map{width:150px;transform:scale(.85);transform-origin:top right}.map canvas{width:130px;height:87px}.hint{display:none}.mobile{display:flex}footer{flex-direction:column}}`;
    const script = String.raw`(()=>{const canvas=document.getElementById("space"),ctx=canvas.getContext("2d"),mini=document.getElementById("minimap"),mx=mini.getContext("2d"),view=document.querySelector(".viewport");const $=id=>document.getElementById(id);const W=2400,H=1600;let w=0,h=0,x=260,y=250,angle=0,ship=false,oxygen=100,shield=100,fuel=100,scan=0,keys={},last=performance.now(),toastTimer=0,done=new Set();const samples=[{x:650,y:390,name:"Ancient signal beacon",kind:"beacon",color:"#65f4e1"},{x:1530,y:620,name:"Luminous crystal field",kind:"crystal",color:"#b994ff"},{x:1850,y:1250,name:"Abandoned research pod",kind:"pod",color:"#ffbd71"}];const rocks=Array.from({length:48},(_,i)=>({x:120+(i*397)%2200,y:100+(i*251)%1400,r:12+(i%4)*7,spin:i*.7}));const stars=Array.from({length:230},(_,i)=>({x:(i*173)%W,y:(i*97)%H,r:.5+(i%3)*.55,a:.25+(i%6)*.1}));const shipPos={x:260,y:250};function resize(){const r=view.getBoundingClientRect();w=r.width;h=r.height;canvas.width=Math.floor(w*devicePixelRatio);canvas.height=Math.floor(h*devicePixelRatio);ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0)}function say(t){$("message").textContent=t;$("toast").textContent=t;$("toast").classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").classList.remove("show"),1800)}function bar(id,v){$(id).style.width=Math.max(0,v)+"%"}function updateHud(){ $("oxygen").textContent=Math.ceil(oxygen)+"%";$("shield").textContent=Math.ceil(shield)+"%";$("fuel").textContent=Math.ceil(fuel)+"%";bar("oxygenbar",oxygen);bar("shieldbar",shield);bar("fuelbar",fuel);$("mode").textContent=ship?"PILOTING":"ON FOOT";$("progress").textContent=done.size+" / 3 SAMPLES";$("mission").textContent=done.size===3?"Samples secured! Return to ship":"Find the 3 research samples";$("objective").textContent=done.size===3?"OBJECTIVE: RETURN TO THE WAYFINDER":"OBJECTIVE: LOCATE THE RESEARCH SAMPLES"}function drawPlanet(cx,cy,r,c1,c2){const g=ctx.createRadialGradient(cx-r*.3,cy-r*.4,2,cx,cy,r);g.addColorStop(0,c1);g.addColorStop(1,c2);ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#d7d8ff99";ctx.lineWidth=9;ctx.beginPath();ctx.ellipse(cx,cy,r*1.4,r*.28,-.3,0,Math.PI*2);ctx.stroke()}function draw(){ctx.clearRect(0,0,w,h);ctx.fillStyle="#050a17";ctx.fillRect(0,0,w,h);const camX=Math.max(0,Math.min(W-w,x-w/2)),camY=Math.max(0,Math.min(H-h,y-h/2));stars.forEach(s=>{ctx.globalAlpha=s.a;ctx.fillStyle="#d8f5ff";ctx.beginPath();ctx.arc(s.x-camX,s.y-camY,s.r,0,Math.PI*2);ctx.fill()});ctx.globalAlpha=1;drawPlanet(2050-camX,160-camY,85,"#f6d2a3","#7c648f");ctx.fillStyle="#172b39";ctx.fillRect(-camX,-camY,W,H);ctx.fillStyle="#203c49";for(let i=0;i<95;i++){let xx=(i*173)%W-camX,yy=(i*257)%H-camY;ctx.beginPath();ctx.ellipse(xx,yy,22+(i%4)*8,8+(i%3)*4,i*.7,0,Math.PI*2);ctx.fill()}rocks.forEach(a=>{const ax=a.x-camX,ay=a.y-camY;if(ax<-40||ax>w+40||ay<-40||ay>h+40)return;ctx.save();ctx.translate(ax,ay);ctx.rotate(a.spin);ctx.fillStyle="#596b78";ctx.strokeStyle="#9aabb5";ctx.lineWidth=2;ctx.beginPath();for(let j=0;j<7;j++){let q=j*Math.PI*2/7,rr=a.r*(.75+(j%3)*.12);j?ctx.lineTo(Math.cos(q)*rr,Math.sin(q)*rr):ctx.moveTo(Math.cos(q)*rr,Math.sin(q)*rr)}ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()});samples.forEach((s,i)=>{let sx=s.x-camX,sy=s.y-camY;if(sx<-70||sx>w+70||sy<-70||sy>h+70)return;ctx.save();ctx.shadowColor=s.color;ctx.shadowBlur=done.has(i)?0:22;ctx.fillStyle=done.has(i)?"#52636b":s.color;ctx.beginPath();if(s.kind==="crystal"){ctx.moveTo(sx,sy-27);ctx.lineTo(sx+19,sy);ctx.lineTo(sx,sy+27);ctx.lineTo(sx-19,sy);ctx.closePath()}else ctx.arc(sx,sy,20,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle="#eafaff";ctx.font="11px system-ui";ctx.textAlign="center";ctx.fillText(done.has(i)?"SECURED":s.name,sx,sy+39);ctx.restore()});const hx=shipPos.x-camX,hy=shipPos.y-camY;ctx.save();ctx.translate(hx,hy);ctx.rotate(-.35);ctx.fillStyle="#d9f5ff";ctx.beginPath();ctx.moveTo(0,-30);ctx.lineTo(24,23);ctx.lineTo(0,14);ctx.lineTo(-24,23);ctx.closePath();ctx.fill();ctx.fillStyle="#42d8e8";ctx.fillRect(-8,8,16,17);ctx.restore();ctx.save();ctx.translate(w/2,h/2);ctx.rotate(angle);if(ship){ctx.fillStyle="#b9f7ff";ctx.beginPath();ctx.moveTo(0,-24);ctx.lineTo(19,20);ctx.lineTo(0,13);ctx.lineTo(-19,20);ctx.closePath();ctx.fill();ctx.fillStyle="#54e5ed";ctx.fillRect(-5,10,10,13)}else{ctx.fillStyle="#eaf7ff";ctx.beginPath();ctx.arc(0,0,15,0,Math.PI*2);ctx.fill();ctx.fillStyle="#5ac6e7";ctx.beginPath();ctx.arc(0,-3,10,Math.PI,Math.PI*2);ctx.fill();ctx.fillStyle="#e6a65e";ctx.fillRect(-11,11,22,6);ctx.fillStyle="#9edfff";ctx.fillRect(-18,-5,6,14);ctx.fillRect(12,-5,6,14)}ctx.restore();if(scan>0){ctx.strokeStyle="#64fff0";ctx.lineWidth=2;ctx.globalAlpha=scan/100;ctx.beginPath();ctx.arc(w/2,h/2,Math.max(10,(100-scan)*3),0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1}mx.clearRect(0,0,180,120);mx.fillStyle="#071321";mx.fillRect(0,0,180,120);samples.forEach((s,i)=>{mx.fillStyle=done.has(i)?"#647b8b":"#6affd9";mx.fillRect(s.x/W*180-2,s.y/H*120-2,5,5)});mx.fillStyle="#ffc66e";mx.fillRect(shipPos.x/W*180-3,shipPos.y/H*120-3,6,6);mx.fillStyle="#fff";mx.fillRect(x/W*180-2,y/H*120-2,4,4)}function interact(){const target=samples.findIndex((s,i)=>!done.has(i)&&Math.hypot(s.x-x,s.y-y)<95);if(target>=0){done.add(target);say("Research secured: "+samples[target].name);updateHud();if(done.size===3)say("All samples collected! Return to the Wayfinder.");return}if(Math.hypot(shipPos.x-x,shipPos.y-y)<105){if(!ship){ship=true;oxygen=Math.min(100,oxygen+35);say("Wayfinder boarded. Press E to launch or land.");}else{ship=false;say("You landed beside the Wayfinder.");}updateHud();return}say("Nothing nearby. Move closer to a sample or the ship.")}function doScan(){scan=100;say("Scanner pulse: searching for research signatures.");const nearest=samples.filter((s,i)=>!done.has(i)).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(nearest)say("Signal detected: "+nearest.name+" · "+Math.round(Math.hypot(nearest.x-x,nearest.y-y))+"m away");else say("No unknown signatures. Return to the Wayfinder.");}function step(dt){let dx=0,dy=0;if(keys.w||keys.arrowup)dy--;if(keys.s||keys.arrowdown)dy++;if(keys.a||keys.arrowleft)dx--;if(keys.d||keys.arrowright)dx++;if(dx||dy){const len=Math.hypot(dx,dy);dx/=len;dy/=len;angle=Math.atan2(dy,dx)+Math.PI/2;const boost=keys.shift&&fuel>0,speed=(ship?260:145)*(boost?1.7:1);x=Math.max(35,Math.min(W-35,x+dx*speed*dt));y=Math.max(35,Math.min(H-35,y+dy*speed*dt));if(ship&&boost)fuel=Math.max(0,fuel-9*dt)}if(!ship){oxygen=Math.max(0,oxygen-.7*dt);if(oxygen===0){shield=Math.max(0,shield-4*dt);if(shield===0){x=shipPos.x;y=shipPos.y;oxygen=65;shield=60;ship=false;say("Emergency rescue: returned to the Wayfinder.");}}}else{oxygen=Math.min(100,oxygen+9*dt);fuel=Math.min(100,fuel+1.8*dt)}if(scan>0)scan=Math.max(0,scan-95*dt);const hit=rocks.some(a=>Math.hypot(a.x-x,a.y-y)<a.r+13);if(hit&&!ship){shield=Math.max(0,shield-8*dt)}updateHud()}function loop(now){const dt=Math.min(.04,(now-last)/1000);last=now;step(dt);draw();requestAnimationFrame(loop)}window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();keys[k]=true;if(k==="e")interact();if(k==="q")doScan()});window.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);document.querySelectorAll("[data-move]").forEach(b=>{const m={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};b.addEventListener("pointerdown",e=>{e.preventDefault();keys["arrow"+b.dataset.move]=true});["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,()=>keys["arrow"+b.dataset.move]=false))});$("interact").addEventListener("click",interact);$("scan").addEventListener("click",doScan);$("mapbtn").addEventListener("click",()=>{$("map").hidden=!$("map").hidden;$("mapbtn").textContent=$("map").hidden?"MAP: OFF":"MAP: ON"});$("restart").addEventListener("click",()=>{x=260;y=250;ship=false;oxygen=100;shield=100;fuel=100;scan=0;done.clear();keys={};updateHud();say("Mission restarted. Good luck, explorer.")});window.addEventListener("blur",()=>keys={});window.addEventListener("resize",resize);resize();updateHud();requestAnimationFrame(loop)})();`;
    return {"index.html":html,"style.css":css,"script.js":script};
  }

  // Dedicated room exploration renderer for toy-robot prompts.
  // Keyboard movement and proximity interaction; room objects are not click-to-score buttons.
  function generateToyRobotRoom(name, prompt, blueprint = null) {
    const safePrompt = escapeHtml(prompt);
    const builderSpec = JSON.stringify(blueprint || {}).replace(/</g, "\\u003c");
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Toy Robot Room Explorer</title><link rel="stylesheet" href="style.css"></head><body><main class="game"><header><div><small>AEROHOST · ROOM EXPLORER</small><h1>TOY ROBOT: BEDROOM EXPLORER</h1><p>${safePrompt}</p></div><div class="counter">DISCOVERIES <b id="count">0 / 6</b></div></header><section class="bar"><span id="message">Explore the room. Walk up to an object and press E.</span><button id="restart">RESTART</button></section><section class="room" id="room"><div class="rug"></div><div class="bed prop" data-name="Bed" style="left:7%;top:8%">🛏️<small>BED</small></div><div class="desk prop" data-name="Desk" style="left:68%;top:8%">🖥️<small>DESK</small></div><div class="toy prop" data-name="Toy car" style="left:22%;top:67%">🚗<small>TOY CAR</small></div><div class="book prop" data-name="Story book" style="left:48%;top:22%">📚<small>BOOKS</small></div><div class="ball prop" data-name="Ball" style="left:77%;top:65%">⚽<small>BALL</small></div><div class="blocks prop" data-name="Building blocks" style="left:43%;top:73%">🧱<small>BLOCKS</small></div><div id="robot" class="robot" aria-label="Toy robot">🤖</div><div class="nearby" id="nearby">WASD / ARROWS TO MOVE · E TO INTERACT</div></section><footer><span>CONTROLS: W A S D / ARROW KEYS · E INTERACT</span><span>LOCAL GAME · NO AI TOKENS</span></footer></main><script src="script.js"></script></body></html>`;
    const css = `*{box-sizing:border-box}body{margin:0;min-height:100vh;padding:20px;background:linear-gradient(145deg,#bcecff,#f2fbff 55%,#c6ebdc);font-family:system-ui,sans-serif;color:#17445e}.game{max-width:1000px;margin:auto;background:#ffffffbd;border:1px solid white;border-radius:22px;padding:20px;box-shadow:0 18px 55px #267ba322}header{display:flex;justify-content:space-between;gap:15px;align-items:center}small{font-weight:800;letter-spacing:2px;color:#168bb5}h1{margin:7px 0;font-size:clamp(25px,4vw,39px)}header p{margin:0;color:#5b7e90;font-size:12px}.counter{padding:12px 16px;background:#e6f8ff;border-radius:13px;font-size:10px;font-weight:800}.counter b{display:block;font-size:22px;color:#087eaa}.bar{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:18px 0 10px;color:#315f77;font-size:13px;font-weight:700}button{border:0;border-radius:9px;background:#087eaa;color:white;padding:10px 14px;font-weight:800;cursor:pointer}.room{height:min(62vw,570px);min-height:390px;position:relative;overflow:hidden;border:9px solid #fff;border-radius:15px;background-color:#e8d9b8;background-image:linear-gradient(90deg,#d3c29c55 1px,transparent 1px),linear-gradient(#d3c29c55 1px,transparent 1px);background-size:42px 42px;box-shadow:inset 0 0 0 3px #c8b58d}.room:before{content:"";position:absolute;inset:0 0 auto;height:12px;background:#a77a55}.rug{position:absolute;left:27%;top:31%;width:42%;height:43%;border-radius:50%;background:radial-gradient(ellipse,#a7d8d1,#65aaa8);border:8px solid #d6b2a1;opacity:.8}.prop{position:absolute;z-index:2;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:clamp(35px,5vw,58px);filter:drop-shadow(0 5px 3px #5438);user-select:none}.prop small{font-size:9px;letter-spacing:1px;color:#654b3c;background:#fff9;padding:3px 6px;border-radius:5px}.bed{background:#aacde8;padding:12px;border-radius:12px}.desk{background:#b78355;padding:10px;border-radius:8px}.robot{position:absolute;left:50%;top:50%;z-index:5;font-size:clamp(39px,5vw,55px);transform:translate(-50%,-50%);filter:drop-shadow(0 6px 4px #294b5a66);user-select:none;transition:filter .1s}.robot.near{filter:drop-shadow(0 0 12px #00a9d9)}.nearby{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);padding:9px 13px;border-radius:8px;background:#17445ee8;color:white;font:10px monospace;white-space:nowrap;z-index:7}footer{display:flex;justify-content:space-between;gap:10px;padding:13px 2px 0;color:#66899b;font:9px monospace;letter-spacing:.4px}@media(max-width:600px){body{padding:8px}.game{padding:12px}.room{min-height:440px}.prop{font-size:36px}.nearby{font-size:8px;max-width:90%;text-align:center;white-space:normal}}`;
    const script = `(()=>{const room=document.getElementById("room"),robot=document.getElementById("robot"),message=document.getElementById("message"),nearby=document.getElementById("nearby"),props=[...document.querySelectorAll(".prop")];let x=50,y=50,keys={},found=new Set(),last=performance.now();const moveKeys={w:"up",arrowup:"up",s:"down",arrowdown:"down",a:"left",arrowleft:"left",d:"right",arrowright:"right"};function update(){robot.style.left=x+"%";robot.style.top=y+"%";let nearest=null,dist=999;props.forEach((p,i)=>{const px=parseFloat(p.style.left),py=parseFloat(p.style.top),d=Math.hypot((px-x)*.9,py-y);if(d<dist){dist=d;nearest={p,i,d}}p.style.opacity=found.has(i)?.48:1});if(nearest&&nearest.d<14&&!found.has(nearest.i)){robot.classList.add("near");nearby.textContent="E · EXPLORE "+nearest.p.dataset.name.toUpperCase()}else{robot.classList.remove("near");nearby.textContent="WASD / ARROWS TO MOVE · E TO INTERACT"}}function interact(){let nearest=null,dist=999;props.forEach((p,i)=>{if(found.has(i))return;const d=Math.hypot((parseFloat(p.style.left)-x)*.9,parseFloat(p.style.top)-y);if(d<dist){dist=d;nearest={p,i}}});if(nearest&&dist<14){found.add(nearest.i);nearest.p.style.filter="grayscale(1)";message.textContent="Discovered: "+nearest.p.dataset.name+"!";document.getElementById("count").textContent=found.size+" / "+props.length;if(found.size===props.length)message.textContent="Room explored! You discovered everything. Great work, little robot!";}else message.textContent="Move closer to an object before interacting." ;update()}function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;let dx=0,dy=0;if(keys.up)dy--;if(keys.down)dy++;if(keys.left)dx--;if(keys.right)dx++;if(dx||dy){const len=Math.hypot(dx,dy);x=Math.max(5,Math.min(95,x+dx/len*34*dt));y=Math.max(8,Math.min(88,y+dy/len*34*dt));update()}requestAnimationFrame(loop)}window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(moveKeys[k]){keys[moveKeys[k]]=true;e.preventDefault()}if(k==="e")interact()});window.addEventListener("keyup",e=>{const k=e.key.toLowerCase();if(moveKeys[k])keys[moveKeys[k]]=false});window.addEventListener("blur",()=>keys={});document.getElementById("restart").addEventListener("click",()=>{x=50;y=50;found.clear();message.textContent="Explore the room. Walk up to an object and press E.";document.getElementById("count").textContent="0 / "+props.length;props.forEach(p=>{p.style.opacity=1;p.style.filter=""});update()});update();requestAnimationFrame(loop)})();`;
    return {"index.html":html,"style.css":css,"script.js":script};
  }

function generateCanvasAdventure(name, prompt, blueprint = null) {
  const title = escapeHtml(name);
  const spec = JSON.stringify(blueprint || {}).replace(/</g, "\\u003c");
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · AeroHost Adventure</title><link rel="stylesheet" href="style.css"></head>
<body><main class="shell"><header class="top"><div><small>AEROHOST ARCADE ENGINE · 2D</small><h1 id="game-title">FIELD ADVENTURE</h1><p id="prompt-line">${escapeHtml(prompt)}</p></div><div class="stats"><span>SCORE <b id="score">0</b></span><span>PROGRESS <b id="progress">0 / 5</b></span><span>LEVEL <b id="level">1</b></span></div></header>
<section class="bar"><div><b id="objective">OBJECTIVE</b><small id="mission">Explore the world and complete your mission.</small></div><div class="actions"><button id="pause">Ⅱ PAUSE</button><button id="restart">↻ RESTART</button></div></section>
<div class="game-wrap"><canvas id="game" aria-label="Playable two-dimensional adventure game"></canvas><div class="toast" id="toast" aria-live="polite"></div><div class="complete" id="complete" hidden><div class="complete-card"><small>MISSION COMPLETE</small><h2 id="complete-title">Great work!</h2><p id="complete-copy">You completed the adventure.</p><button id="play-again">PLAY AGAIN</button></div></div></div>
<footer><span id="controls">WASD / ARROWS MOVE · E INTERACT · SHIFT BOOST</span><span>LOCAL GAME · NO AI TOKENS</span></footer>
<div class="mobile-controls"><button data-key="w">▲</button><div><button data-key="a">◀</button><button data-key="s">▼</button><button data-key="d">▶</button></div><button id="mobile-action">ACTION</button></div>
</main><script>window.AEROHOST_BUILD_SPEC=${spec};</script><script src="script.js"></script></body></html>`;
  const css = `*{box-sizing:border-box}body{margin:0;min-height:100vh;padding:18px;background:linear-gradient(145deg,#d8f2ff,#f5fcff 55%,#c9eee2);font-family:system-ui,sans-serif;color:#173f59}.shell{max-width:1120px;margin:auto}.top{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:12px 4px 18px}.top small,.complete-card small{font-size:10px;font-weight:900;letter-spacing:2px;color:#168bb5}.top h1{font-size:clamp(25px,4vw,40px);margin:5px 0}.top p{margin:0;color:#67879a;font-size:12px}.stats{display:flex;gap:8px;flex-wrap:wrap}.stats span{min-width:75px;padding:10px 12px;background:#ffffffb8;border:1px solid #fff;border-radius:12px;color:#6a8798;font-size:9px;font-weight:800}.stats b{display:block;margin-top:3px;color:#087eaa;font-size:19px}.bar{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:8px 0 10px;padding:12px 15px;background:#ffffffc9;border:1px solid white;border-radius:13px}.bar b,.bar small{display:block}.bar b{font-size:12px;color:#1c678b}.bar small{margin-top:4px;color:#718d9d;font-size:10px}.actions{display:flex;gap:7px}button{border:0;border-radius:9px;padding:10px 13px;background:#168abd;color:white;font-weight:800;font-size:10px;cursor:pointer}button:hover{filter:brightness(1.06)}.game-wrap{position:relative;overflow:hidden;border:5px solid white;border-radius:17px;background:#9cdbef;box-shadow:0 12px 34px #287c9b22}canvas{display:block;width:100%;height:auto;aspect-ratio:16/9;touch-action:none}.toast{position:absolute;left:50%;top:15px;transform:translate(-50%,-8px);padding:9px 13px;border-radius:30px;background:#123c56eF;color:white;font-size:11px;font-weight:750;opacity:0;pointer-events:none;transition:.2s}.toast.show{opacity:1;transform:translate(-50%,0)}.complete{position:absolute;inset:0;display:grid;place-items:center;background:#0b263b99;backdrop-filter:blur(5px)}.complete[hidden]{display:none}.complete-card{width:min(360px,90%);padding:25px;text-align:center;border:1px solid white;border-radius:18px;background:#f7fdff;box-shadow:0 20px 60px #05283a55}.complete-card h2{margin:9px 0;color:#164d6b}.complete-card p{color:#66879a;font-size:12px;line-height:1.6}footer{display:flex;justify-content:space-between;gap:10px;padding:12px 3px;color:#6d8fa3;font-size:9px;font-weight:800;letter-spacing:.5px}.mobile-controls{display:none;justify-content:space-between;align-items:center;padding-top:10px}.mobile-controls>div{display:flex;gap:7px}.mobile-controls button{min-width:43px;min-height:40px;font-size:13px;touch-action:none}@media(max-width:720px){body{padding:9px}.top{align-items:flex-start;flex-direction:column}.stats{width:100%}.stats span{flex:1}.bar{align-items:flex-start}.mobile-controls{display:flex}.game-wrap canvas{aspect-ratio:4/3}footer{font-size:8px}.top p{max-width:100%}}`;
  const script = `(() => {
"use strict";
const canvas=document.getElementById("game"),ctx=canvas.getContext("2d"),$=id=>document.getElementById(id);
const spec=window.AEROHOST_BUILD_SPEC||{},activity=String(spec.activity||"exploration").toLowerCase(),role=String(spec.character||"adventurer"),setting=String(spec.setting||"world"),recipient=String(spec.recipient||"unspecified"),destination=String(spec.destination||"unspecified"),icon=({seagull:"🐦",bird:"🐦",dragon:"🐉",fox:"🦊",cat:"🐱",dog:"🐶",astronaut:"🧑‍🚀",robot:"🤖","toy robot":"🤖",farmer:"🧑‍🌾",driver:"🚌","mail carrier":"📮",chef:"🧑‍🍳",server:"🧑‍🍳"}[role]||"🧑");
const mode=activity==="delivery"?"delivery":activity==="flight"?"flight":activity==="driving"?"driving":activity==="swimming"?"swimming":activity==="collecting"?"collect":"explore";
$("game-title").textContent=(role==="player"?"FIELD":role.toUpperCase())+" "+(mode==="delivery"?"DELIVERY RUN":mode==="flight"?"SKY FLIGHT":mode==="driving"?"ROUTE RUN":mode==="swimming"?"REEF QUEST":mode==="collect"?"TREASURE HUNT":"EXPLORATION");
const W=2400,H=1600,VIEW_W=1600,VIEW_H=900,keys=Object.create(null),player={x:150,y:800,vx:0,vy:0,a:0,r:19},world=[],particles=[];
let score=0,progress=0,level=1,paused=false,done=false,carrying=false,toastTimer=0,last=0,cam={x:0,y:0},audio=null;
const goal=mode==="delivery"?3:mode==="flight"?7:mode==="driving"?5:mode==="collect"?9:6;
const palette=setting.includes("space")?{sky:"#172c50",ground:"#263d60",path:"#405c79",accent:"#8af3df"}:setting.includes("ocean")||mode==="swimming"?{sky:"#65c9df",ground:"#198ca5",path:"#43b8c4",accent:"#d8fff0"}:{sky:"#8ed7f1",ground:"#72c78b",path:"#d7c28c",accent:"#fff0a8"};
function resize(){const dpr=Math.min(window.devicePixelRatio||1,1.35),rect=canvas.getBoundingClientRect();canvas.width=Math.max(640,Math.round(rect.width*dpr));canvas.height=Math.max(360,Math.round(rect.height*dpr));ctx.setTransform(canvas.width/VIEW_W,0,0,canvas.height/VIEW_H,0,0)}
function say(msg){$("toast").textContent=msg;$("toast").classList.add("show");toastTimer=2.2}
function hud(){$("score").textContent=score;$("progress").textContent=progress+" / "+goal;$("level").textContent=level}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function add(kind,x,y,label){world.push({kind,x,y,label,active:true,phase:Math.random()*6})}
function resetWorld(){
 world.length=0;particles.length=0;score=0;progress=0;level=1;carrying=false;done=false;paused=false;player.x=150;player.y=800;player.vx=0;player.vy=0;player.a=0;
 if(mode==="delivery"){add("hub",150,800,"POST OFFICE");for(let i=0;i<goal;i++)add("house",360+(i%3)*390,230+Math.floor(i/3)*480,recipient!=="unspecified"?"TO "+recipient.toUpperCase():"DELIVERY "+(i+1))}
 else if(mode==="flight"){for(let i=0;i<goal;i++)add("ring",300+(i%3)*430,180+Math.floor(i/3)*290,"SKY RING "+(i+1));for(let i=0;i<9;i++)add("cloud",220+(i*173)%1320,100+(i*227)%800,"CLOUD")}
 else if(mode==="driving"){for(let i=0;i<goal;i++)add("checkpoint",300+i*245,260+(i%2)*470,"STOP "+(i+1));for(let i=0;i<12;i++)add("cone",180+(i*113)%1350,130+(i*197)%760,"ROAD CONE")}
 else {for(let i=0;i<goal;i++)add(mode==="swimming"?"pearl":"gem",260+(i%3)*430,180+Math.floor(i/3)*280,(mode==="swimming"?"PEARL ":"DISCOVERY ")+(i+1));for(let i=0;i<13;i++)add("tree",100+(i*127)%1400,90+(i*191)%820,"TREE")}
 $("complete").hidden=true;$("pause").textContent="Ⅱ PAUSE";$("objective").textContent=mode==="delivery"?"DELIVER THE MAIL":mode==="flight"?"FLY THROUGH THE SKY RINGS":mode==="driving"?"COMPLETE THE ROUTE":mode==="collect"?"COLLECT THE TREASURES":mode==="swimming"?"FIND THE PEARLS":"EXPLORE AND DISCOVER";
 $("mission").textContent=mode==="delivery"?"Pick up a letter at the post office, then deliver it to "+(recipient!=="unspecified"?recipient:destination!=="unspecified"?destination:"the glowing house")+".":mode==="flight"?"Fly through every glowing ring. Avoid drifting clouds.":mode==="driving"?"Drive to each route checkpoint. Steer carefully around road cones.":mode==="collect"?"Find the glowing treasures scattered around the world.":mode==="swimming"?"Swim through the reef and collect every pearl.":"Explore the area and discover every glowing landmark.";hud()
}
function nearest(){let best=null,bd=65;for(const o of world){if(!o.active)continue;const d=dist(player,o);if(d<bd){bd=d;best=o}}return best}
function finish(){done=true;$("complete").hidden=false;$("complete-title").textContent=mode==="delivery"?"All mail delivered!":"Adventure complete!";$("complete-copy").textContent="You finished the mission with "+score+" points. Nice work, "+role+"!";say("MISSION COMPLETE")}
function interact(){if(done||paused)return;const o=nearest();if(mode==="delivery"){if(!carrying&&o?.kind==="hub"){carrying=true;say("Letter picked up! Find the glowing house.");$("mission").textContent="Deliver the letter to the glowing house."}else if(carrying&&o?.kind==="house"){o.active=false;carrying=false;progress++;score+=100;say("Delivery complete! +100 points");if(progress>=goal)finish();else $("mission").textContent="Return to the post office for the next letter."}else if(!o)say("Move closer to the post office or destination.");else say(carrying?"Find the glowing delivery address.":"Pick up your next letter at the post office.");}
else if(mode==="explore"&&o&&o.kind!=="tree"){o.active=false;progress++;score+=75;say("Discovery recorded! +75 points");if(progress>=goal)finish()}else if(mode==="explore")say("Explore closer to a glowing landmark.");}
function burst(x,y,color){for(let i=0;i<12;i++)particles.push({x,y,vx:(Math.random()-.5)*170,vy:(Math.random()-.5)*170,life:.65,color})}
function update(dt){
 if(paused||done)return;const up=keys.w||keys.arrowup,down=keys.s||keys.arrowdown,left=keys.a||keys.arrowleft,right=keys.d||keys.arrowright,boost=keys.shift;
 if(mode==="driving"){if(up)player.vx+=Math.cos(player.a)*310*dt;if(down)player.vx-=Math.cos(player.a)*190*dt;if(left)player.a-=2.3*dt*(Math.abs(player.vx)>.2?1:.35);if(right)player.a+=2.3*dt*(Math.abs(player.vx)>.2?1:.35);player.vx*=Math.pow(.985,dt*60);player.vx=Math.max(-190,Math.min(350,player.vx));player.x+=Math.cos(player.a)*player.vx*dt;player.y+=Math.sin(player.a)*player.vx*dt;}
 else {let speed=mode==="flight"?boost?390:265:mode==="swimming"?190:235;let dx=(right?1:0)-(left?1:0),dy=(down?1:0)-(up?1:0),len=Math.hypot(dx,dy)||1;player.vx=dx/len*speed;player.vy=dy/len*speed;player.x+=player.vx*dt;player.y+=player.vy*dt;}
 player.x=Math.max(28,Math.min(W-28,player.x));player.y=Math.max(28,Math.min(H-28,player.y));
 for(const o of world){if(!o.active)continue;const d=dist(player,o);if((mode==="flight"&&o.kind==="ring"&&d<38)||(mode==="driving"&&o.kind==="checkpoint"&&d<54)||((mode==="collect"||mode==="swimming")&&(o.kind==="gem"||o.kind==="pearl")&&d<38)){o.active=false;progress++;score+=mode==="driving"?120:100;burst(o.x,o.y,palette.accent);say(mode==="driving"?"Checkpoint reached! +120":"Collected! +100");if(progress>=goal)finish();}}
 if(mode==="flight"){for(const o of world){if(o.active&&o.kind==="cloud"&&dist(player,o)<42){player.x-=player.vx*dt*.75;player.y-=player.vy*dt*.75;score=Math.max(0,score-1)}}}
 if(mode==="driving"){for(const o of world){if(o.active&&o.kind==="cone"&&dist(player,o)<34){o.active=false;player.vx*=.45;say("Careful! You bumped a road cone.");}}}
 if(mode==="delivery"&&carrying){const target=world.find(o=>o.active&&o.kind==="house");if(target&&dist(player,target)<34){target.glow=true}}
 for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;if(p.life<=0)particles.splice(i,1)}
 cam.x=Math.max(0,Math.min(W-VIEW_W,player.x-VIEW_W/2));cam.y=Math.max(0,Math.min(H-VIEW_H,player.y-VIEW_H/2));
}
function rounded(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function drawWorld(){
 ctx.fillStyle=palette.sky;ctx.fillRect(0,0,VIEW_W,VIEW_H);
 ctx.save();ctx.translate(-cam.x,-cam.y);
 ctx.fillStyle=palette.ground;ctx.fillRect(0,0,W,H);
 for(let x=0;x<W;x+=80)for(let y=0;y<H;y+=80){ctx.fillStyle=(x/80+y/80)%2?"#ffffff0b":"#0b47600b";ctx.fillRect(x,y,78,78)}
 ctx.fillStyle=palette.path;ctx.globalAlpha=.7;ctx.fillRect(0,455,W,90);ctx.fillRect(730,0,90,H);ctx.globalAlpha=1;
 for(const o of world){if(!o.active)continue;const pulse=1+Math.sin(performance.now()/260+o.phase)*.09;ctx.save();ctx.translate(o.x,o.y);ctx.scale(pulse,pulse);
 if(o.kind==="hub"){rounded(-40,-35,80,70,15,"#f7fbff");ctx.font="34px system-ui";ctx.textAlign="center";ctx.fillText("📮",0,12)}
 else if(o.kind==="house"){rounded(-33,-26,66,55,9,o.glow?"#fff1a5":"#fff");ctx.fillStyle="#d9785c";ctx.beginPath();ctx.moveTo(-42,-22);ctx.lineTo(0,-58);ctx.lineTo(42,-22);ctx.fill();ctx.fillStyle="#8bc9e8";ctx.fillRect(-8,0,16,29)}
 else if(o.kind==="ring"){ctx.strokeStyle="#fff4a0";ctx.lineWidth=10;ctx.shadowColor="#fff0a0";ctx.shadowBlur=22;ctx.beginPath();ctx.arc(0,0,27,0,Math.PI*2);ctx.stroke()}
 else if(o.kind==="checkpoint"){ctx.fillStyle="#fff1a2";ctx.shadowColor="#fff1a2";ctx.shadowBlur=20;ctx.beginPath();ctx.arc(0,0,22,0,Math.PI*2);ctx.fill();ctx.fillStyle="#267ba0";ctx.font="bold 15px system-ui";ctx.textAlign="center";ctx.fillText("✓",0,5)}
 else if(o.kind==="gem"||o.kind==="pearl"){ctx.fillStyle=o.kind==="pearl"?"#f8ffff":"#9cfff0";ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=22;ctx.beginPath();ctx.moveTo(0,-24);ctx.lineTo(20,0);ctx.lineTo(0,24);ctx.lineTo(-20,0);ctx.closePath();ctx.fill()}
 else if(o.kind==="cloud"){ctx.fillStyle="#ffffffc9";ctx.beginPath();ctx.arc(-15,0,18,0,7);ctx.arc(5,-10,23,0,7);ctx.arc(25,2,16,0,7);ctx.fill()}
 else if(o.kind==="cone"){ctx.fillStyle="#ffad62";ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(15,18);ctx.lineTo(-15,18);ctx.fill()}
 else if(o.kind==="tree"){ctx.fillStyle="#287c58";ctx.beginPath();ctx.arc(0,0,24,0,7);ctx.fill();ctx.fillStyle="#5bbf80";ctx.beginPath();ctx.arc(-9,-8,13,0,7);ctx.fill()}
 ctx.restore();if(o.label&&["hub","house","checkpoint"].includes(o.kind)){ctx.font="bold 11px system-ui";ctx.textAlign="center";ctx.fillStyle="#123e54";ctx.fillText(o.label,o.x,o.y+54)}}
 for(const p of particles){ctx.globalAlpha=Math.max(0,p.life/.65);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,4,0,7);ctx.fill()}ctx.globalAlpha=1;
 ctx.save();ctx.translate(player.x,player.y);if(mode==="driving"){ctx.rotate(player.a);rounded(-25,-14,50,28,8,"#ef8354");rounded(-12,-17,24,34,7,"#f6c98a");ctx.fillStyle="#163e54";ctx.fillRect(-17,-19,10,5);ctx.fillRect(8,-19,10,5);ctx.fillRect(-17,14,10,5);ctx.fillRect(8,14,10,5)}else{ctx.font="38px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.shadowColor="#143b55aa";ctx.shadowBlur=8;ctx.fillText(mode==="flight"?"🕊️":mode==="swimming"?"🐠":icon,0,0)}ctx.restore();
 ctx.restore();
}
function render(){drawWorld();if(mode==="delivery"&&carrying){ctx.fillStyle="#fff";ctx.font="bold 14px system-ui";ctx.fillText("✉ LETTER IN BAG",22,34)}}
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.032,(t-last)/1000||0);last=t;if(!paused&&!done)update(dt);if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$("toast").classList.remove("show")}render()}
function togglePause(){if(done)return;paused=!paused;$("pause").textContent=paused?"▶ RESUME":"Ⅱ PAUSE";say(paused?"Paused":"Back to adventure")}
function keyDown(e){const k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();keys[k]=true;if(k==="e"||k===" "){interact()}if(k==="escape")togglePause()}
function keyUp(e){keys[e.key.toLowerCase()]=false}
window.addEventListener("keydown",keyDown,{passive:false});window.addEventListener("keyup",keyUp);window.addEventListener("blur",()=>Object.keys(keys).forEach(k=>keys[k]=false));
$("pause").addEventListener("click",togglePause);$("restart").addEventListener("click",()=>{resetWorld();say("New adventure started!")});$("play-again").addEventListener("click",()=>{resetWorld();say("Let's go again!")});$("mobile-action").addEventListener("click",interact);
document.querySelectorAll("[data-key]").forEach(b=>{const k=b.dataset.key;const start=e=>{e.preventDefault();keys[k]=true},end=e=>{e.preventDefault();keys[k]=false};b.addEventListener("pointerdown",start);b.addEventListener("pointerup",end);b.addEventListener("pointerleave",end);b.addEventListener("pointercancel",end)});
function resizeCanvas(){resize();render()}window.addEventListener("resize",resizeCanvas);resetWorld();resize();say("Your adventure is ready!");requestAnimationFrame(loop);
})();`;
  return {"index.html":html,"style.css":css,"script.js":script};
}

  function generateExperience(name, prompt) {
    const c=interpretPrompt(prompt);
    const compiled=compileExperienceBlueprint(c);
    const blueprint=compiled.blueprint;
    const quality=compiled.validation;
    if (!quality.valid) {
      const detail=[...quality.missing,...quality.errors].join(", ");
      throw new Error("Builder could not compile this experience: " + detail);
    }
    c.blueprint=blueprint;
    c.builderInstructions=blueprint.builderInstructions;
    if (compiled.engine?.renderer === "generateSpaceExplorer") return generateSpaceExplorer(name, prompt, blueprint);
    if (compiled.engine?.renderer === "generateToyRobotRoom") return generateToyRobotRoom(name, prompt, blueprint);
    if (compiled.engine?.renderer === "generateCanvasAdventure") return generateCanvasAdventure(name, prompt, blueprint);
    throw new Error("Unsupported experience: AeroHost does not have an implemented engine for this activity yet.");
    const title=escapeHtml(name);
    const cfg=JSON.stringify(c).replace(/</g,"\\u003c");
    const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} - AeroHost Experience</title><link rel="stylesheet" href="style.css"></head><body><main class="shell"><header><div><small>AEROHOST EXPERIENCE ENGINE</small><h1 id="heading"></h1><p id="sub"></p></div><div class="score">SCORE <b id="score">0</b></div></header><section class="toolbar"><span id="instruction"></span><button id="restart">↻ RESTART</button></section><section class="playfield" id="playfield"><div class="sky"></div><div class="ground"></div><div id="actor" class="actor" role="img"></div><div id="items"></div><div id="toast" class="toast">Ready!</div></section><footer><span id="controls"></span><span>LOCAL EXPERIENCE · NO AI TOKENS</span></footer></main><script>window.EXPERIENCE_CONFIG=${cfg};</script><script src="script.js"></script></body></html>`;
    const css=`*{box-sizing:border-box}body{margin:0;min-height:100vh;padding:24px;background:linear-gradient(145deg,#b8e8ff,#e8f9ff 55%,#b9e9db);font-family:system-ui,sans-serif;color:#123c56}.shell{max-width:1000px;margin:auto;background:#ffffffb8;border:1px solid #fff;border-radius:24px;padding:22px;box-shadow:0 18px 55px #267ba322}header{display:flex;justify-content:space-between;align-items:center;gap:15px}header small{font-weight:850;letter-spacing:2px;color:#1689b5}h1{font-size:clamp(27px,5vw,44px);margin:7px 0}header p{color:#52778a;margin:0}.score{background:#e3f8ff;padding:13px 18px;border-radius:15px;font-size:11px;font-weight:800}.score b{display:block;font-size:25px;color:#087eaa}.toolbar{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:22px 0 12px;color:#32637b;font-size:13px;font-weight:700}button{border:0;border-radius:10px;padding:10px 14px;background:#087eaa;color:white;font-weight:800;cursor:pointer}.playfield{height:min(58vw,480px);min-height:320px;position:relative;overflow:hidden;border:3px solid #fff;border-radius:18px;background:linear-gradient(#65c9f3,#d5f5ff 75%);touch-action:manipulation}.sky{position:absolute;inset:0;background:radial-gradient(ellipse at 20% 20%,#fff9 0 5%,transparent 20%),radial-gradient(ellipse at 75% 30%,#fff8 0 4%,transparent 18%)}.ground{position:absolute;bottom:0;left:0;right:0;height:22%;background:linear-gradient(#72c98a,#399b70)}.actor{position:absolute;left:12%;top:42%;font-size:clamp(40px,7vw,65px);z-index:3;cursor:grab;user-select:none;touch-action:none;filter:drop-shadow(0 5px 3px #245b5b44)}.item{position:absolute;font-size:clamp(25px,4vw,38px);cursor:pointer;z-index:2;user-select:none;animation:bob 2s ease-in-out infinite alternate}.item:hover{transform:scale(1.2)}.toast{position:absolute;left:50%;top:12px;transform:translateX(-50%);padding:9px 13px;border-radius:999px;background:#ffffffd9;color:#17506b;font-size:12px;font-weight:750;white-space:nowrap;z-index:5}footer{display:flex;justify-content:space-between;gap:12px;padding:14px 3px 0;color:#66899b;font-size:10px;letter-spacing:.6px}@keyframes bob{to{translate:0 -10px}}@media(max-width:600px){body{padding:9px}.shell{padding:14px;border-radius:17px}header{align-items:flex-start}.score{padding:9px}.playfield{min-height:350px}footer{flex-direction:column}}`;
    const script=`(()=>{const c=window.EXPERIENCE_CONFIG||{};const $=id=>document.getElementById(id);let score=0,items=[],actorX=12,actorY=42,drag=false;const names={sky_delivery:"Delivery adventure",click_catcher:"Collecting challenge",interactive_scene:"Interactive world",bake:"Baking workshop",cook:"Cooking challenge",explore:"Exploration adventure",flight:"Flight adventure",delivery:"Delivery adventure",collect:"Collection quest",drive:"Driving route",farm:"Farm day",serve:"Service shift",build:"Creative builder",manage:"Management challenge"};const objIcon=(c.object&&c.object.icon)||"✨";$("heading").textContent=(c.role?.icon||"🧑")+" "+(c.role?.name||"Player")+" · "+(names[c.engine]||c.blueprint?.title||"Interactive adventure");$("sub").textContent=(c.raw||"Your interactive adventure")+" ";$("instruction").textContent=c.blueprint?.objective||"Explore your world and complete its objective."; $("controls").textContent=(c.blueprint?.controls||["Drag your character","Click objects to interact"]).join(" · ");const actor=$("actor"),field=$("playfield");actor.textContent=c.role?.icon||"🧑";function position(){actor.style.left=actorX+"%";actor.style.top=actorY+"%"}function toast(t){$("toast").textContent=t}function addItems(){items.forEach(x=>x.el.remove());items=[];const icons=c.engine==="sky_delivery"?[objIcon,"🏠","📦","🏡","✉️"]:c.engine==="click_catcher"?[objIcon,objIcon,"⭐","🪙","✨","🐟"]:["🌳","🏠",objIcon,"🪨","🌼","📦"];icons.forEach((icon,i)=>{const el=document.createElement("button");el.className="item";el.type="button";el.textContent=icon;el.style.left=(18+(i%3)*27)+"%";el.style.top=(18+Math.floor(i/3)*28)+"%";el.setAttribute("aria-label","Interact with "+icon);el.addEventListener("click",()=>{score+=c.engine==="sky_delivery"?25:10;$("score").textContent=score;toast(c.engine==="sky_delivery"?"Delivery complete! +25":"Nice! +10 points");el.remove();items=items.filter(v=>v.el!==el);if(!items.length){toast("All done! Restart to play again.");}});field.appendChild(el);items.push({el})})}actor.addEventListener("pointerdown",e=>{drag=true;actor.setPointerCapture(e.pointerId)});actor.addEventListener("pointermove",e=>{if(!drag)return;const r=field.getBoundingClientRect();actorX=Math.max(0,Math.min(88,(e.clientX-r.left)/r.width*100));actorY=Math.max(5,Math.min(78,(e.clientY-r.top)/r.height*100));position()});actor.addEventListener("pointerup",()=>drag=false);actor.addEventListener("pointercancel",()=>drag=false);$("restart").addEventListener("click",()=>{score=0;actorX=12;actorY=42;$("score").textContent=0;position();addItems();toast("New round started!")});position();addItems()})();`;
    return {"index.html":html,"style.css":css,"script.js":script};
  }

  function isChristmasWebsitePrompt(prompt) {
    const p = String(prompt || "").toLowerCase();
    return /\b(christmas|xmas|noel|holiday season)\b/.test(p) &&
      /\b(website|web site|webpage|web page|homepage|landing page|site|greeting|gallery|photos?)\b/.test(p) &&
      !/\b(game|simulator|simulation|playable|gameplay)\b/.test(p);
  }

  function generateChristmasWebsite(name, prompt) {
    const title = escapeHtml(name || "A Christmas Greeting");
    const photos = [
      ["Christmas tree lights","photo-1543589077-47d81606c1bf"],
      ["A cozy Christmas room","photo-1512389142860-9c449e58a543"],
      ["Festive ornaments","photo-1512909006721-3d6018887383"],
      ["A holiday table","photo-1513883049090-d0b7439799bf"],
      ["Wrapped Christmas gifts","photo-1510798831971-661eb04b3739"],
      ["Winter holiday lights","photo-1543589077-47d81606c1bf"]
    ];
    const gallery = photos.map((p,i) => '<button class="photo" type="button" data-photo="'+i+'" aria-label="View '+p[0]+'"><img loading="lazy" src="https://images.unsplash.com/'+p[1]+'?auto=format&fit=crop&w=1000&q=85" alt="'+p[0]+'"><span>'+p[0]+'</span></button>').join("");
    const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#123b2d"><title>'+title+'</title><link rel="stylesheet" href="style.css"></head><body>' +
      '<div class="snow" aria-hidden="true"></div><header><a class="brand" href="#home">✦ '+title+'</a><nav><a href="#home">Home</a><a href="#message">The greeting</a><a href="#gallery">Photo gallery</a></nav><a class="top-link" href="#message">Spread some cheer ↓</a></header>' +
      '<main><section class="hero" id="home"><div class="hero-copy"><span class="eyebrow">A LITTLE NOTE FOR THE SEASON</span><p class="script">Season’s greetings</p><h1>May your days be <em>merry</em> and bright.</h1><p class="intro">Wishing you a Christmas filled with warmth, laughter, kindness, and wonderful memories.</p><a class="gold-button" href="#gallery">Explore the memories <span>↓</span></a></div><div class="hero-art"><div class="halo"></div><div class="tree">🎄</div><span class="star star-a">✦</span><span class="star star-b">✧</span><span class="gift gift-a">🎁</span><span class="gift gift-b">🎁</span></div></section>' +
      '<section class="message" id="message"><span class="eyebrow">WITH LOVE THIS CHRISTMAS</span><h2>A season for sharing joy.</h2><p>May the little things bring the biggest smiles. May your home be filled with peace, your table with good company, and your heart with hope for the year ahead.</p><div class="signoff">Merry Christmas <span>♥</span></div></section>' +
      '<section class="gallery" id="gallery"><div class="section-head"><div><span class="eyebrow">CAPTURED MOMENTS</span><h2>Christmas memories</h2></div><p>A little collection of festive scenes to make the season feel even brighter. Select a photo to view it.</p></div><div class="gallery-grid">'+gallery+'</div><p class="gallery-note">Gallery photos are sample images. Replace them with your own memories anytime.</p></section>' +
      '<section class="wish"><div><span class="eyebrow">A WISH FOR YOU</span><h2>Peace, love, and a little Christmas magic.</h2><p>Thank you for being part of the moments that make this season special.</p></div><div class="ornament">❄</div></section></main>' +
      '<footer><span>✦ '+title+'</span><span>Made with holiday cheer</span><a href="#home">Back to top ↑</a></footer>' +
      '<div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Photo viewer" hidden><button class="close" id="close-photo" aria-label="Close photo">×</button><button class="prev" id="prev-photo" aria-label="Previous photo">‹</button><figure><img id="large-photo" alt=""><figcaption id="photo-caption"></figcaption></figure><button class="next" id="next-photo" aria-label="Next photo">›</button></div><script src="script.js"></script></body></html>';
    const css = ':root{--pine:#123b2d;--red:#a63838;--gold:#e9c77b;--cream:#fff8e9;--muted:#c5d5c9}*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--pine);color:var(--cream);font-family:Georgia,serif;overflow-x:hidden}a{color:inherit;text-decoration:none}header{height:76px;padding:0 7%;display:flex;align-items:center;justify-content:space-between;gap:20px;background:#0b2d23;border-bottom:1px solid #ffffff20;position:sticky;top:0;z-index:5}.brand{font-weight:bold;color:var(--gold);font-size:18px}nav{display:flex;gap:28px;font:12px Arial,sans-serif;color:#d7e4d8}nav a:hover,footer a:hover{color:var(--gold)}.top-link{font:11px Arial,sans-serif;padding:11px 15px;border:1px solid #e9c77b88;border-radius:30px;color:var(--gold)}.hero{min-height:570px;padding:65px 9%;display:grid;grid-template-columns:1.1fr .9fr;align-items:center;gap:35px;background:radial-gradient(ellipse at 75% 40%,#286148 0,#123b2d 48%,#0b2d23 100%)}.eyebrow{font:10px Arial,sans-serif;letter-spacing:2.5px;font-weight:bold;color:var(--gold)}.script{font-style:italic;color:#e6c47a;font-size:24px;margin:25px 0 0}.hero h1{font-size:clamp(45px,6vw,76px);line-height:1.04;letter-spacing:-2px;font-weight:normal;margin:12px 0 18px}.hero h1 em{color:var(--gold)}.intro,.message p,.section-head>p,.wish p{font:14px/1.9 Arial,sans-serif;color:#c5d5c9;max-width:560px}.gold-button{display:inline-flex;gap:30px;align-items:center;margin-top:23px;padding:15px 20px;background:var(--gold);color:#173b2c;font:12px Arial,sans-serif;font-weight:bold}.hero-art{height:390px;display:grid;place-items:center;position:relative}.halo{position:absolute;width:310px;height:310px;border:1px solid #e9c77b77;border-radius:50%;box-shadow:0 0 75px #e9c77b22,inset 0 0 50px #e9c77b12}.tree{font-size:clamp(145px,20vw,220px);filter:drop-shadow(0 18px 18px #061c16);z-index:1}.star,.gift{position:absolute;z-index:2}.star{color:var(--gold);font-size:35px}.star-a{top:25px;right:20%}.star-b{top:90px;left:12%}.gift{font-size:42px;bottom:35px}.gift-a{left:18%}.gift-b{right:15%;font-size:34px}.message{text-align:center;padding:90px 25px;background:var(--cream);color:var(--pine)}.message .eyebrow,.gallery .eyebrow,.wish .eyebrow{color:var(--red)}.message h2,.section-head h2,.wish h2{font-size:clamp(34px,4vw,49px);font-weight:normal;margin:14px 0}.message p{color:#66766c;margin:0 auto;max-width:690px}.signoff{margin-top:28px;font-style:italic;font-size:22px;color:var(--red)}.gallery{padding:85px 8%;background:#f4eddd;color:var(--pine)}.section-head{display:flex;justify-content:space-between;align-items:end;gap:25px;margin:0 auto 30px;max-width:1180px}.section-head>p{color:#66766c;max-width:360px;margin:0}.gallery-grid{max-width:1180px;margin:auto;display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:220px;gap:14px}.photo{position:relative;overflow:hidden;border:0;padding:0;background:#d7cbb6;cursor:pointer;text-align:left}.photo img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .4s}.photo:hover img{transform:scale(1.06)}.photo span{position:absolute;left:0;right:0;bottom:0;padding:35px 14px 13px;background:linear-gradient(transparent,#071d16c9);color:white;font:12px Arial,sans-serif}.gallery-note{max-width:1180px;margin:17px auto 0;color:#758477;font:10px Arial,sans-serif}.wish{padding:70px 9%;display:flex;align-items:center;justify-content:space-between;gap:25px;background:linear-gradient(110deg,#0b2d23,#174a36)}.wish h2{max-width:650px}.ornament{width:100px;height:100px;display:grid;place-items:center;border:1px solid #e9c77b99;border-radius:50%;font-size:48px;color:var(--gold);flex:none}footer{padding:25px 7%;display:flex;justify-content:space-between;gap:15px;color:#b7c9bc;font:11px Arial,sans-serif;border-top:1px solid #ffffff20}footer span:first-child{color:var(--gold);font-weight:bold}.lightbox{position:fixed;inset:0;z-index:20;background:#04150ff2;display:flex;align-items:center;justify-content:center;gap:18px;padding:35px}.lightbox[hidden]{display:none}.lightbox figure{margin:0;max-width:min(900px,78vw);text-align:center}.lightbox img{display:block;max-width:100%;max-height:76vh;object-fit:contain;margin:auto}.lightbox figcaption{color:white;font:13px Arial,sans-serif;margin-top:12px}.lightbox button{border:1px solid #ffffff55;background:#ffffff18;color:white;width:42px;height:42px;border-radius:50%;font-size:27px;cursor:pointer}.lightbox .close{position:absolute;right:25px;top:20px}.snow{position:fixed;inset:0;pointer-events:none;z-index:4;opacity:.35;background-image:radial-gradient(2px 2px at 20px 30px,#fff 50%,transparent),radial-gradient(2px 2px at 80px 120px,#fff 50%,transparent),radial-gradient(1px 1px at 150px 80px,#fff 50%,transparent);background-size:190px 170px;animation:snow 18s linear infinite}@keyframes snow{to{background-position:0 340px}}@media(max-width:760px){header{height:68px;padding:0 5%}nav{gap:12px;font-size:10px}.top-link{display:none}.hero{grid-template-columns:1fr;padding:55px 8%;gap:0}.hero-art{height:260px;grid-row:1}.halo{width:230px;height:230px}.tree{font-size:155px}.section-head{display:block}.gallery-grid{grid-template-columns:repeat(2,1fr);grid-auto-rows:160px}.wish{align-items:flex-start;flex-direction:column}.ornament{width:75px;height:75px;font-size:35px}footer{flex-wrap:wrap}}@media(max-width:420px){nav{gap:8px}nav a{font-size:9px}.hero h1{font-size:46px}.gallery-grid{grid-auto-rows:125px}.lightbox{padding:15px;gap:5px}.lightbox button{width:34px;height:34px}}';
    const script = '(() => {const photos='+JSON.stringify(photos.map(p=>({src:"https://images.unsplash.com/"+p[1]+"?auto=format&fit=crop&w=1400&q=90",alt:p[0]})))+';const box=document.getElementById("lightbox"),image=document.getElementById("large-photo"),caption=document.getElementById("photo-caption");let current=0;function openPhoto(i){current=(i+photos.length)%photos.length;image.src=photos[current].src;image.alt=photos[current].alt;caption.textContent=photos[current].alt;box.hidden=false;document.body.style.overflow="hidden"}function closePhoto(){box.hidden=true;document.body.style.overflow=""}document.querySelectorAll("[data-photo]").forEach(b=>b.addEventListener("click",()=>openPhoto(Number(b.dataset.photo))));document.getElementById("close-photo").addEventListener("click",closePhoto);document.getElementById("prev-photo").addEventListener("click",()=>openPhoto(current-1));document.getElementById("next-photo").addEventListener("click",()=>openPhoto(current+1));box.addEventListener("click",e=>{if(e.target===box)closePhoto()});document.addEventListener("keydown",e=>{if(box.hidden)return;if(e.key==="Escape")closePhoto();if(e.key==="ArrowLeft")openPhoto(current-1);if(e.key==="ArrowRight")openPhoto(current+1)})})();';
    return {"index.html":html,"style.css":css,"script.js":script};
  }

  function isBakeryWebsitePrompt(prompt) {
    const p = String(prompt || "").toLowerCase();
    return /\b(bakery|bakeries|patisserie|pastry shop|cafe|coffee shop)\b/.test(p) &&
      /\b(website|web site|webpage|web page|homepage|landing page|site|menu|gallery)\b/.test(p) &&
      !/\b(game|simulator|simulation|playable|gameplay)\b/.test(p);
  }

  // A dedicated website route, separate from the game interpreter.
  function generateBakeryWebsite(name, prompt) {
    const title = escapeHtml(name || "The Little Bakery");
    const theme = window.AeroHostThemeEngine?.resolve?.(prompt,{subject:"bakery"}) || {
      ink:"#3f2b25",muted:"#806b60",page:"#fbf4e9",surface:"#fffdf8",accent:"#bd765d",accent2:"#71816b",pale:"#e9ddcc",line:"#eadfd0"
    };
    const menu = [
      ["🥐","Butter Croissant","Flaky, golden layers with a buttery centre.","₱95"],
      ["🍞","Sourdough Loaf","A slow-fermented loaf with a crisp crust.","₱180"],
      ["🍰","Strawberry Shortcake","Vanilla sponge, cream, and fresh strawberries.","₱165"],
      ["🍪","Chocolate Chip Cookies","Freshly baked with rich chocolate chips.","₱65"],
      ["🧁","Vanilla Cupcake","A soft cupcake with a swirl of frosting.","₱75"],
      ["🥧","Apple Crumble Tart","Spiced apples under a buttery crumble.","₱130"]
    ];
    const menuHTML = menu.map(x => '<article class="menu-card"><span class="food-icon">' + x[0] + '</span><div><h3>' + x[1] + '</h3><p>' + x[2] + '</p></div><b>' + x[3] + '</b></article>').join("");
    const photos = [
      ["Fresh artisan bread","photo-1509440159596-0249088772ff"],
      ["Golden croissants","photo-1555507036-ab1f4038808a"],
      ["Celebration cake","photo-1578985545062-69928b1d9587"],
      ["Fresh pastries","photo-1509365465985-25d11c17e812"],
      ["Chocolate chip cookies","photo-1499636136210-6f4ee915583e"],
      ["A cozy bakery table","photo-1517433670267-08bbd4be890f"]
    ];
    const galleryHTML = photos.map((x,i) => '<figure><img loading="lazy" src="https://images.unsplash.com/' + x[1] + '?auto=format&fit=crop&w=900&q=82" alt="' + x[0] + '"><figcaption>' + x[0] + '</figcaption></figure>').join("");
    const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + title + '</title><link rel="stylesheet" href="style.css"></head><body>' +
      '<header><a class="brand" href="#home">✿ ' + title + '<small>BAKED FRESH, EVERY DAY</small></a><button id="toggle" aria-label="Toggle menu">☰</button><nav id="nav"><a href="#home">Home</a><a href="#menu">Menu</a><a href="#gallery">Gallery</a><a href="#story">Our story</a></nav><a class="visit-link" href="#visit">Visit us ↗</a></header>' +
      '<main><section class="hero" id="home"><div><span class="eyebrow">A LITTLE JOY, FRESH FROM THE OVEN</span><h1>Made with love.<br><em>Served warm.</em></h1><p>From flaky morning pastries to cakes worth celebrating, there is always something lovely waiting at our bakery.</p><a class="button" href="#menu">Explore the menu ↗</a><small class="fresh">✳ Small batches · Freshly baked · Made with care</small></div><div class="hero-image"><img src="https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1200&q=88" alt="Fresh artisan bread"></div></section>' +
      '<div class="ribbon">✦ GOOD THINGS TAKE TIME ✦ AND OUR DOUGH IS WORTH THE WAIT ✦</div>' +
      '<section class="section" id="menu"><div class="heading"><div><span class="eyebrow">CUSTOMER FAVOURITES</span><h2>The bakery menu</h2></div><p>Comforting classics, lovely ingredients, and a little something for every craving.</p></div><div class="menu-grid">' + menuHTML + '</div><p class="note">Sample menu and prices. Edit these to match your bakery.</p></section>' +
      '<section class="section gallery-section" id="gallery"><div class="heading"><div><span class="eyebrow">FRESH FROM OUR KITCHEN</span><h2>A peek inside</h2></div><p>A few delicious moments from our little corner of the world.</p></div><div class="gallery-grid">' + galleryHTML + '</div></section>' +
      '<section class="story section" id="story"><div class="story-art">✿<small>GOOD FOOD<br>GOOD MOOD</small></div><div><span class="eyebrow">OUR LITTLE STORY</span><h2>Made by hand, shared with heart.</h2><p>We believe the best bakery moments are the simple ones: the smell of warm bread, a favourite pastry with coffee, and something sweet shared with someone special.</p><p>Our shelves are filled with comforting classics and fresh-baked favourites, made with care every day.</p></div></section>' +
      '<section class="visit" id="visit"><div><span class="eyebrow">YOUR TABLE IS WAITING</span><h2>Come by for something lovely.</h2><p>Drop in, pick a favourite, and make yourself at home.</p></div><a class="button light" href="mailto:hello@example.com">Get in touch ↗</a></section></main>' +
      '<footer><b>✿ ' + title + '</b><span>Freshly baked with care.</span><a href="#home">Back to top ↑</a><small>© <span id="year"></span> ' + title + '</small></footer><script src="script.js"></script></body></html>';
    const css = ':root{--ink:'+theme.ink+';--muted:'+theme.muted+';--cream:'+theme.page+';--paper:'+theme.surface+';--rose:'+theme.accent+';--sage:'+theme.accent2+';--pale:'+theme.pale+';--line:'+theme.line+'}*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--cream);color:var(--ink);font-family:Georgia,serif}a{color:inherit;text-decoration:none}header{height:84px;padding:0 6%;display:flex;align-items:center;justify-content:space-between;gap:25px;background:#fffdf8;border-bottom:1px solid var(--line);position:sticky;top:0;z-index:5}.brand{font-size:20px;font-weight:bold}.brand small{display:block;font:9px Arial,sans-serif;letter-spacing:2px;color:var(--muted);margin:4px 0 0 27px}nav{display:flex;gap:28px;font:12px Arial,sans-serif;color:var(--muted)}nav a:hover{color:var(--rose)}.visit-link{font:12px Arial,sans-serif;background:var(--ink);color:white;padding:13px 18px}.hero{max-width:1200px;margin:auto;padding:75px 7%;display:grid;grid-template-columns:1fr 1fr;gap:7%;align-items:center}.eyebrow{font:10px Arial,sans-serif;letter-spacing:2px;color:var(--rose);font-weight:bold}.hero h1{font-size:clamp(48px,6vw,78px);line-height:1;letter-spacing:-3px;font-weight:normal;margin:22px 0}.hero h1 em{color:var(--rose)}.hero p,.heading p,.story p,.visit p{font:14px/1.8 Arial,sans-serif;color:var(--muted)}.hero p{max-width:440px}.button{display:inline-block;margin-top:18px;padding:15px 21px;background:var(--ink);color:white;font:12px Arial,sans-serif}.fresh{display:block;margin-top:32px;color:var(--muted);font:10px Arial,sans-serif;letter-spacing:1px}.hero-image{height:440px}.hero-image img{width:100%;height:100%;object-fit:cover;border-radius:48% 48% 3px 3px}.ribbon{text-align:center;padding:17px;background:var(--pale);color:#775f50;font:10px Arial,sans-serif;letter-spacing:2px}.section{max-width:1200px;margin:auto;padding:85px 7%}.heading{display:flex;justify-content:space-between;align-items:end;gap:25px;margin-bottom:30px}.heading h2,.story h2,.visit h2{font-size:clamp(34px,4vw,48px);font-weight:normal;margin:12px 0}.heading p{max-width:350px}.menu-grid{display:grid;grid-template-columns:1fr 1fr;gap:13px}.menu-card{display:flex;align-items:center;gap:15px;padding:18px;background:var(--paper);border:1px solid var(--line)}.food-icon{width:52px;height:52px;display:grid;place-items:center;border-radius:50%;background:#f4e8d8;font-size:26px;flex:none}.menu-card div{flex:1}.menu-card h3{font-size:17px;font-weight:normal;margin:0 0 5px}.menu-card p{font:11px/1.5 Arial,sans-serif;color:var(--muted);margin:0}.menu-card b{font:13px Arial,sans-serif;color:var(--rose);white-space:nowrap}.note{font:10px Arial,sans-serif;color:#927d70;margin-top:16px}.gallery-section{padding-top:30px}.gallery-grid{display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:210px;gap:14px}.gallery-grid figure{position:relative;margin:0;overflow:hidden;background:#eadccc}.gallery-grid img{width:100%;height:100%;object-fit:cover;transition:transform .4s}.gallery-grid figure:hover img{transform:scale(1.05)}figcaption{position:absolute;bottom:0;left:0;right:0;padding:28px 13px 12px;color:white;background:linear-gradient(transparent,#24150fb8);font:12px Arial,sans-serif}.story{display:grid;grid-template-columns:1fr 1fr;gap:9%;align-items:center}.story-art{min-height:290px;display:grid;place-content:center;text-align:center;background:var(--pale);color:var(--rose);font-size:85px}.story-art small{font:11px/1.8 Arial,sans-serif;letter-spacing:3px;color:#795d4c}.visit{padding:48px 8%;background:var(--sage);color:white;display:flex;align-items:center;justify-content:space-between;gap:20px}.visit .eyebrow{color:#f1d5bd}.visit h2{margin-bottom:8px}.visit p{color:#e4e9df}.light{background:#fffaf2;color:#4b3930;white-space:nowrap}footer{padding:27px 7%;display:flex;align-items:center;justify-content:space-between;gap:15px;color:var(--muted);font:11px Arial,sans-serif}footer b{font:18px Georgia,serif;color:var(--ink)}@media(max-width:760px){header{height:70px;padding:0 5%}#toggle{display:block;margin-left:auto;border:0;background:none;font-size:22px;color:var(--ink)}nav{display:none;position:absolute;top:69px;left:0;right:0;padding:20px;background:var(--paper);flex-direction:column}nav.open{display:flex}.visit-link{display:none}.hero{grid-template-columns:1fr;padding:52px 7%;gap:35px}.hero-image{height:340px;margin:0 12px}.heading{display:block}.menu-grid{grid-template-columns:1fr}.gallery-grid{grid-template-columns:1fr 1fr;grid-auto-rows:155px}.story{grid-template-columns:1fr;gap:30px}.story-art{min-height:220px}.visit{align-items:flex-start;flex-direction:column}footer{flex-wrap:wrap}}@media(max-width:420px){.hero h1{font-size:49px}.gallery-grid{grid-auto-rows:130px}.menu-card{gap:10px;padding:13px}.food-icon{width:44px;height:44px;font-size:22px}}';
    const script = 'document.getElementById("year").textContent=new Date().getFullYear();const t=document.getElementById("toggle"),n=document.getElementById("nav");t?.addEventListener("click",()=>n.classList.toggle("open"));n?.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>n.classList.remove("open")));';
    return {"index.html":html,"style.css":css,"script.js":script};
  }

  function generateSite(name, prompt) {
    if (isShapeGame(prompt)) return generateShapeGame(name);
    if (isRestaurantSim(prompt)) return generateRestaurantSim(name);
    if (shouldGenerateExperience(prompt)) return generateExperience(name, prompt);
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

  function classifyBuilderError(error) {
    const message = String(error?.message || error || "");
    if (/unsupported experience|no compatible implemented engine/i.test(message)) {
      return { code:"UNSUPPORTED_ENGINE", label:"UNSUPPORTED EXPERIENCE", explanation:"AeroHost does not have a compatible game engine for this activity yet." };
    }
    if (/blueprint|validation|incomplete html|filename|did not pass/i.test(message)) {
      return { code:"VALIDATION_FAILED", label:"BUILD VALIDATION FAILED", explanation:"The generated blueprint or project files did not pass the builder checks." };
    }
    return { code:"GENERATION_ERROR", label:"GENERATION ERROR", explanation:"Something went wrong while AeroHost was assembling the project." };
  }

  function createFailureFallback(name, prompt, error, failure) {
    const safeName = escapeHtml(name || "My Website");
    const safePrompt = escapeHtml(prompt || "No prompt was provided.");
    const safeError = escapeHtml(error || "The generated result did not pass validation.");
    const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AeroHost Recovery Studio</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;padding:28px;background:radial-gradient(circle at 15% 5%,#fff 0,#dff7ff 38%,#a8dff2 100%);font-family:system-ui,sans-serif;color:#174764}.recovery{max-width:850px;margin:20px auto;padding:clamp(22px,5vw,48px);border:1px solid #fff;background:#ffffffc9;border-radius:28px;box-shadow:0 22px 70px #267ba333}.badge,.status{font-size:11px;font-weight:850;letter-spacing:2px;color:#0789b8}.badge{display:inline-block;padding:8px 12px;border:1px solid #a9e7f7;border-radius:30px;background:#e8faff}h1{font-size:clamp(28px,5vw,43px);line-height:1.1;margin:22px 0 12px}.lead{font-size:16px;line-height:1.7;color:#527487}.cat-card{display:grid;grid-template-columns: minmax(150px, .8fr) 1.2fr;gap:22px;align-items:center;margin:28px 0;padding:22px;border:1px solid #c6edf7;border-radius:22px;background:linear-gradient(135deg,#e8fbff,#fff)}.cat-scene{position:relative;min-height:190px;display:grid;place-items:center;overflow:hidden;border-radius:17px;background:linear-gradient(#a4e6ff,#e8fbff 70%,#b5e4d9)}.window-glow{position:absolute;inset:14px;border:5px solid #ffffff99;border-radius:12px}.cat{z-index:1;font-size:76px;animation:bob .8s ease-in-out infinite alternate}.keyboard{position:absolute;bottom:12px;padding:8px 14px;border-radius:8px;background:#387b9c;color:#eaffff;font:12px monospace;line-height:1.5;box-shadow:0 5px 0 #20516c}.typing{position:absolute;right:9px;top:10px;padding:5px 8px;border-radius:8px;background:#fff;color:#27708d;font-size:10px;animation:blink .7s steps(2) infinite}.cat-copy h2{margin:10px 0;font-size:23px}.cat-copy p{min-height:48px;color:#527487;line-height:1.6}.dots{display:flex;gap:5px}.dots i{width:7px;height:7px;border-radius:50%;background:#159bc5;animation:blink .8s infinite alternate}.dots i:nth-child(2){animation-delay:.2s}.dots i:nth-child(3){animation-delay:.4s}.details{padding:18px;border-radius:16px;background:#f2fbff}.details h3{margin-top:0}.prompt{padding:12px;background:white;border-radius:10px;color:#45677a;line-height:1.5}.details details{font-size:12px;color:#668293}.actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:20px}button{border:0;border-radius:12px;padding:12px 17px;background:#087fae;color:white;font-weight:800;cursor:pointer}.secondary{background:#dff5fb;color:#17617f}footer{margin-top:28px;text-align:center;color:#6b91a3;font-size:10px;letter-spacing:1.5px}@keyframes bob{to{transform:translateY(-8px) rotate(-4deg)}}@keyframes blink{50%{opacity:.35}}@media(max-width:600px){.cat-card{grid-template-columns:1fr}.cat-scene{min-height:160px}}</style></head>
<body><main class="recovery">
  <div class="badge">AEROHOST · ${escapeHtml(failure?.label || "RECOVERY MODE")}</div>
  <h1>Oops! Our builder got a little confused.</h1>
  <p class="lead"><strong>Sorry for your inconvenience!</strong> ${escapeHtml(failure?.explanation || "The requested experience could not be completed.")}</p>
  <p class="lead">Our AI builder didn't complete <strong>${safeName}</strong> properly. Your idea is still here, and we're trying to fix our bugs.</p>
  <section class="cat-card">
    <div class="cat-scene"><div class="window-glow"></div><div class="cat">🐈</div><div class="keyboard">▰ ▰ ▰ ▰ ▰<br>▰ ▰ ▰ ▰ ▰</div><div class="typing">tap tap tap...</div></div>
    <div class="cat-copy"><span class="status">OUR ENGINEERS' ASSISTANT</span><h2>Meanwhile, this cat is on bug duty.</h2><p id="typed" aria-live="polite"></p><div class="dots"><i></i><i></i><i></i></div></div>
  </section>
  <section class="details"><h3>Your original prompt is safe</h3><p class="prompt">${safePrompt}</p><details><summary>Technical note</summary><p>${safeError}</p></details></section>
  <div class="actions"><button id="retry">↻ Try generating again</button></div>
  <footer>NO TOKENS WERE USED · AEROHOST IS STILL LEARNING</footer>
</main><script>
const line="We're checking the code, chasing the bugs, and asking this cat to keep typing.";
const target=document.getElementById("typed");let i=0;
(function type(){if(i<=line.length){target.textContent=line.slice(0,i++);setTimeout(type,34)}})();
document.getElementById("retry").addEventListener("click",()=>parent.document.getElementById("ai-generate-button")?.click());

</script></body></html>`;
    return { "index.html": html, "style.css": "", "script.js": "" };
  }

  function validateGeneratedFiles(files) {
    if (!files || typeof files !== "object" || Array.isArray(files)) return false;
    const html = files["index.html"];
    return typeof html === "string" &&
      html.trim().length > 100 &&
      /<!doctype\s+html|<html[\s>]/i.test(html) &&
      /<body[\s>]/i.test(html);
  }

  // Recovery styling is embedded in the fallback page so it works offline.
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
      if (isChristmasWebsitePrompt(description)) {
        generatedFiles = generateChristmasWebsite(name.slice(0, 48), description);
        if (!validateGeneratedFiles(generatedFiles)) throw new Error("The Christmas website generator did not return a complete website.");
        new Function(generatedFiles["script.js"]);
        showPreview(generatedFiles);
        saveButton.disabled = false;
        if (resultLabel) resultLabel.textContent = "Your Christmas greeting website is ready. Preview it, then add it to your projects.";
        setStatus("Christmas greeting website created locally. No AI model or tokens were used!");
        return;
      }
      if (isBakeryWebsitePrompt(description)) {
        generatedFiles = generateBakeryWebsite(name.slice(0, 48), description);
        if (!validateGeneratedFiles(generatedFiles)) throw new Error("The bakery website generator did not return a complete website.");
        showPreview(generatedFiles);
        saveButton.disabled = false;
        if (resultLabel) resultLabel.textContent = "Your bakery website is ready. Preview it, then add it to your projects.";
        setStatus("Bakery website created locally. No AI model or tokens were used!");
        return;
      }
      const reefComposer = window.AeroHostExperienceComposer;
      if (reefComposer?.canCompose?.(description, window.AeroHostExperienceBrain?.interpret?.(description), window.AeroHostDesignDirector?.decide?.(window.AeroHostExperienceBrain?.interpret?.(description)))) {
        const reefResult = reefComposer.makeFiles(description, name.slice(0, 48));
        generatedFiles = reefResult.files;
        if (!validateGeneratedFiles(generatedFiles)) throw new Error("The reef experience composer returned incomplete website files.");
        showPreview(generatedFiles);
        saveButton.disabled = false;
        if (resultLabel) resultLabel.textContent = "Your underwater reef expedition is ready. Preview it, then add it to your projects.";
        setStatus("Underwater reef experience composed locally. No AI model, API, or tokens were used!");
        return;
      }
      const universal = window.AeroHostUniversalWebsite;
      if (universal?.isWebsitePrompt?.(description) &&
          !universal.isGamePrompt(description) &&
          !universal.isDedicatedPrompt(description)) {
        const result = universal.makeFiles(description, name.slice(0, 48));
        generatedFiles = result.files;
        if (!validateGeneratedFiles(generatedFiles)) {
          throw new Error("The universal website architect returned incomplete website files.");
        }
        let websiteReport = document.getElementById("ai-website-architecture-report");
        if (!websiteReport) {
          websiteReport = document.createElement("section");
          websiteReport.id = "ai-website-architecture-report";
          websiteReport.style.cssText = "margin-top:14px;padding:15px;border:1px solid #c9e5ed;border-radius:15px;background:#f3fbff;color:#17445b;font:13px/1.5 system-ui,sans-serif";
          document.getElementById("ai-progress")?.insertAdjacentElement("afterend", websiteReport);
        }
        websiteReport.innerHTML = "<h3 style='margin:0 0 9px'>Website design plan</h3>" +
          "<p><b>Website type:</b> " + escapeHtml(result.plan.archetype) + "</p>" +
          "<p><b>Subject:</b> " + escapeHtml(result.plan.subject) + "</p>" +
          (result.plan.location ? "<p><b>Explicit location:</b> " + escapeHtml(result.plan.location.name) + "</p>" : "") +
          (result.plan.mood?.length ? "<p><b>Mood:</b> " + result.plan.mood.map(escapeHtml).join(" · ") + "</p>" : "") +
          (result.plan.audience?.length ? "<p><b>Audience:</b> " + result.plan.audience.map(escapeHtml).join(" · ") + "</p>" : "") +
          (result.plan.visualDirection?.length ? "<p><b>Visual direction:</b> " + result.plan.visualDirection.map(escapeHtml).join(" · ") + "</p>" : "") +
          (result.plan.constraints?.length ? "<p><b>Constraints:</b> " + result.plan.constraints.map(escapeHtml).join(" · ") + "</p>" : "") +
          (result.plan.theme ? "<p><b>Visual theme:</b> " + escapeHtml(result.plan.theme.name) + "</p>" : "") +
          "<p><b>Included features:</b> " + result.plan.features.map(escapeHtml).join(" · ") + "</p>" +
          (result.plan.inferredFeatures?.length ? "<p><b>Inferred features:</b> " + result.plan.inferredFeatures.map(escapeHtml).join(" · ") + "</p>" : "") +
          "<p><b>Generation:</b> Local compositional website architect · no AI tokens</p>";
        showPreview(generatedFiles);
        saveButton.disabled = false;
        if (resultLabel) resultLabel.textContent = "Your custom " + result.plan.archetype.toLowerCase() + " website is ready. Preview it, then add it to your projects.";
        setStatus("Universal website architect completed the build locally. No AI model, API, or tokens were used!");
        return;
      }
      const interpreted = interpretPrompt(description);
      const promptPlan = buildPromptPlan(interpreted);
      renderPromptReport(interpreted, promptPlan);
      generatedFiles = generateSite(name.slice(0, 48), description);
      if (!validateGeneratedFiles(generatedFiles)) {
        throw new Error("The generator returned a filename or incomplete HTML instead of a complete website.");
      }
      showPreview(generatedFiles);
      saveButton.disabled = false;
      if (resultLabel) resultLabel.textContent = "Your Quick Builder website is ready. Preview it, then add it to your projects.";
      setStatus("Website created locally. No AI model or tokens were used!");
    } catch (error) {
      const reason = error?.message || "The generated result could not be validated.";
      const failure = classifyBuilderError(error);
      generatedFiles = null;
      showPreview(createFailureFallback(name.slice(0, 48), description, reason, failure));
      saveButton.disabled = true;
      if (resultLabel) resultLabel.textContent = "Build failed. Your original prompt is preserved; retry after the issue is addressed.";
      setStatus("Sorry for your inconvenience! The builder could not complete this experience. Your existing projects are safe.");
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