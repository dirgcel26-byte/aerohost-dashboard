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

  function generateSite(name, prompt) {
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
      "<script>" + files["script.js"].replace(/<\/script/gi, "<\\/script") + "<\\/script>");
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