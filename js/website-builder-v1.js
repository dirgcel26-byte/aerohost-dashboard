import { AeroHostInteractionEngine } from "./interaction-engine.js";

(() => {
  "use strict";

  // AeroHost Universal Website Builder v1
  // A local, compositional website architect. No model, API, or token usage.
  const $ = (s) => document.querySelector(s);
  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[c]);
  const clean = (s) => String(s || "").toLowerCase().replace(/[’']/g,"'").replace(/[^a-z0-9\s-]/g," ").replace(/\s+/g," ").trim();
  const has = (s, re) => re.test(s);
  const words = s => clean(s).split(" ").filter(Boolean);

  function isGamePrompt(p) {
    return has(clean(p), /\b(game|gameplay|playable|simulator|simulation|arcade|platformer|rpg|first person game|3d game)\b/);
  }
  function isDedicatedPrompt(p) {
    const s=clean(p);
    return /\b(christmas|xmas|noel|holiday season)\b/.test(s) ||
      (/\b(bakery|bakeries|patisserie|pastry shop|cafe|coffee shop)\b/.test(s) &&
       /\b(website|web site|webpage|web page|homepage|landing page|site|menu|gallery)\b/.test(s));
  }
  function isWebsitePrompt(p) {
    const s=clean(p);
    return /\b(website|web site|webpage|web page|homepage|landing page|online site|site)\b/.test(s) ||
      (/^\s*(create|build|make|design|generate)\b/.test(s) &&
       /\b(for|about|portfolio|catalog|directory|blog|magazine|store|shop|restaurant|community|exhibition|event|course|academy|research center)\b/.test(s));
  }

  const archetypes = [
    {id:"research", re:/\b(research|science|scientific|laboratory|lab|institute|encyclopedia|biodiversity|marine biology|biology|species|wildlife)\b/, label:"Research & discovery"},
    {id:"business", re:/\b(business|company|agency|consulting|studio|professional)\b/, label:"Business"},
    {id:"restaurant", re:/\b(restaurant|cafe|coffee shop|bakery|food truck|bistro)\b/, label:"Restaurant & hospitality"},
    {id:"education", re:/\b(school|academy|learning|education|course|class|tutorial|lesson|student)\b/, label:"Education"},
    {id:"community", re:/\b(community|nonprofit|charity|organization|club|foundation|volunteer)\b/, label:"Community"},
    {id:"travel", re:/\b(travel|tourism|destination|guide|adventure|hotel|resort|island)\b/, label:"Travel guide"},
    {id:"catalog", re:/\b(catalog|collection|directory|database|encyclopedia|library)\b/, label:"Catalog & directory"},
    {id:"blog", re:/\b(blog|journal|articles|news|publication|magazine)\b/, label:"Editorial"},
    {id:"portfolio", re:/\b(portfolio|artist|photographer|designer|developer|resume|cv|personal)\b/, label:"Portfolio"},
    {id:"event", re:/\b(event|festival|conference|concert|workshop|exhibition)\b/, label:"Event"}
  ];

  const featureRules = [
    ["gallery",/\b(gallery|photos|photographs|photography|images|visual collection)\b/],
    ["menu",/\b(menu|food menu|dishes|drinks|bakery menu)\b/],
    ["encyclopedia",/\b(encyclopedia|species guide|species database|species directory|field guide|catalog|catalogue|database|directory)\b/],
    ["search",/\b(search|filter|find|look up|browse by|sort)\b/],
    ["services",/\b(services|what we do|offerings|solutions)\b/],
    ["pricing",/\b(pricing|prices|plans|packages|rates)\b/],
    ["team",/\b(team|staff|members|researchers|faculty|people)\b/],
    ["faq",/\b(faq|frequently asked questions|questions and answers)\b/],
    ["contact",/\b(contact|email|message|reach us|get in touch|location|visit us)\b/],
    ["articles",/\b(articles|news|blog|stories|updates|research papers|publications)\b/],
    ["events",/\b(events|calendar|schedule|upcoming)\b/],
    ["map",/\b(map|locations|where to find|field sites|branches)\b/],
    ["donate",/\b(donate|donations|fundraising|support our work)\b/],
    ["booking",/\b(book|booking|reservation|appointment)\b/],
    ["testimonials",/\b(testimonials|reviews|feedback|what people say)\b/],
    ["projects",/\b(projects|research projects|case studies|our work)\b/]
  ];

  function interpret(prompt, projectName) {
    const text=clean(prompt);
    const semantic=window.AeroHostExperienceBrain?.interpret?.(prompt) || null;
    const blueprint=semantic?.blueprint || {};
    const constraints=blueprint.constraints || [];
    const direction=semantic && window.AeroHostDesignDirector?.decide?.(semantic) || null;
    const archetypeBase=archetypes.find(x=>x.re.test(text)) || {id:"general",label:"Informational website"};
    const photographyIntent=archetypeBase.id==="portfolio" && /\b(photo|photograph|photography|photographer|camera)\b/.test(text);
    const archetype=photographyIntent?{...archetypeBase,label:"Photography portfolio"}:archetypeBase;
    const requested=featureRules.filter(x=>x[1].test(text)).map(x=>x[0]).filter(feature=>!constraints.includes("exclude "+feature));
    const subjectMatch = text.match(/\b(?:for|about|dedicated to|focused on|covering)\s+(?:a|an|the)?\s*([a-z0-9 -]{2,65}?)(?=\s+(?:with|that|which|including|featuring|and|plus)\b|$)/);
    let subject=subjectMatch?.[1]?.trim();
    if (!subject) {
      const known = [
        ["marine biology research center",/marine biology research center|marine biology institute|marine research center/],
        ["marine life",/marine life|ocean life|sea life/],
        ["wildlife conservation",/wildlife conservation/],
        ["space exploration",/space exploration|astronomy/],
        ["local history",/local history|historical society/]
      ];
      subject=known.find(x=>x[1].test(text))?.[0];
    }
    if (!subject) {
      subject=text.replace(/^(please\s+)?(create|build|make|design|generate)\s+(me\s+)?(a|an|the)?\s*/,"")
        .replace(/\b(website|web site|webpage|web page|homepage|landing page|site)\b/g,"")
        .replace(/\b(with|that includes|including|featuring|and)\b.*$/,"")
        .trim().slice(0,70);
    }
    subject=blueprint.subject || subject || projectName || "our project";
    const baseTitle=projectName && !/^my (ai )?website$/i.test(projectName) ? projectName : (archetype.id==="travel" && subject==="travel" ? "Travel Guide" : subject.replace(/\b\w/g,c=>c.toUpperCase()));
    const locationName=semantic?.location?.name || "";
    const locationArticle=["philippines","united states","united kingdom","netherlands","bahamas"].includes(locationName.toLowerCase()) ? "the " : "";
    const title=archetype.id==="travel" && locationName && !baseTitle.toLowerCase().includes(locationName.toLowerCase())
      ? baseTitle+" of "+locationArticle+locationName : baseTitle;
    const marine=/marine|ocean|\bsea\b|underwater|aquatic|coral reef|sea creatures|sea life|water world|diving|coastal ecosystem/.test(text);
    const eagleWildlife=/\b(philippine eagle|eagle|eagles)\b/.test(text);
    const species=marine || eagleWildlife || /\b(species|animals|plants|organisms|creatures)\b/.test(text);
    const features=[...requested];
    if(archetype.id==="travel") {
      for(const feature of ["gallery","map","contact"]) {
        if(!features.includes(feature) && !constraints.includes("exclude "+feature)) features.push(feature);
      }
    }
    if (marine && !features.includes("gallery") && !constraints.includes("exclude gallery")) features.push("gallery");
    if (species && !features.includes("encyclopedia")) features.unshift("encyclopedia");
    if (features.length===0) {
      if (archetype.id==="research") features.push("projects","articles","team","contact");
      else if (archetype.id==="education") features.push("articles","events","contact");
      else if (archetype.id==="travel") features.push("gallery","map","contact");
      else if (archetype.id==="business") features.push("services","projects","testimonials","contact");
      else if (archetype.id==="portfolio") features.push("projects","gallery","contact");
      else if (archetype.id==="community") features.push("projects","events","donate","contact");
      else if (archetype.id==="catalog") features.push("encyclopedia","search","contact");
      else features.push("projects","articles","contact");
    }
    if (features.includes("encyclopedia") && !features.includes("search")) features.push("search");
    const finalFeatures=[...new Set(features)].filter(feature=>!constraints.includes("exclude "+feature));
    const inferredFeatures=finalFeatures.filter(feature=>!requested.includes(feature));
    const theme=window.AeroHostThemeEngine?.resolve?.(prompt,{subject,concepts:semantic?.concepts || []}) || null;
    return {
      title,subject,archetype:archetype.label,archetypeId:archetype.id,features:finalFeatures,marine,requested,
      location:semantic?.location || null, blueprint, direction, theme,
      audience:blueprint.audience || [], mood:blueprint.mood || [], inferredFeatures,
      visualDirection:blueprint.visualDirection || [], constraints
    };
  }

  const marineEntries = [
    {name:"Green sea turtle",latin:"Chelonia mydas",group:"Reptiles",habitat:"Tropical and subtropical oceans",detail:"A large marine turtle that feeds mainly on seagrasses and algae as an adult.",tag:"Seagrass"},
    {name:"Whale shark",latin:"Rhincodon typus",group:"Fish",habitat:"Warm open oceans",detail:"The largest living fish, known for its filter-feeding lifestyle.",tag:"Open ocean"},
    {name:"Clown anemonefish",latin:"Amphiprion ocellaris",group:"Fish",habitat:"Tropical coral reefs",detail:"A reef fish that lives among the tentacles of sea anemones.",tag:"Coral reef"},
    {name:"Giant clam",latin:"Tridacna gigas",group:"Molluscs",habitat:"Shallow Indo-Pacific reefs",detail:"A large reef-dwelling bivalve that hosts photosynthetic algae.",tag:"Reef"},
    {name:"Chocolate chip sea star",latin:"Protoreaster nodosus",group:"Echinoderms",habitat:"Seagrass beds and sandy reef flats",detail:"A sea star recognized by its raised dark knobs across the upper surface.",tag:"Seagrass"},
    {name:"Hawksbill sea turtle",latin:"Eretmochelys imbricata",group:"Reptiles",habitat:"Tropical coral reefs",detail:"A reef-associated turtle with a narrow beak; it is threatened by human pressures.",tag:"Coral reef"}
  ];

  const genericEntries = [
    {name:"Featured discovery",latin:"Explore the collection",group:"Featured",habitat:"Explore by topic",detail:"A starting point for browsing the most important subjects in this collection.",tag:"Featured"},
    {name:"Background & context",latin:"A closer look",group:"Guides",habitat:"Reference library",detail:"Learn the key ideas, terminology, and context behind this topic.",tag:"Guide"},
    {name:"Field notes",latin:"Observations and records",group:"Resources",habitat:"Research collection",detail:"A curated entry that can be replaced with verified information and sources.",tag:"Research"}
  ];

  function cardMarkup(item,i) {
    return '<article class="entry-card" data-entry data-group="'+escapeHTML(item.group)+'"><div class="entry-top"><span class="entry-number">'+String(i+1).padStart(2,"0")+'</span><span class="entry-tag">'+escapeHTML(item.tag)+'</span></div><h3>'+escapeHTML(item.name)+'</h3><p class="latin">'+escapeHTML(item.latin)+'</p><p>'+escapeHTML(item.detail)+'</p><div class="entry-meta">'+escapeHTML(item.habitat)+'</div></article>';
  }

  function section(id,kicker,heading,copy,content) {
    return '<section class="section" id="'+id+'"><div class="section-heading"><div><span class="eyebrow">'+kicker+'</span><h2>'+heading+'</h2></div><p>'+copy+'</p></div>'+content+'</section>';
  }

  function buildSite(name,prompt,plan) {
    const p=clean(prompt), marine=plan.marine || plan.theme?.key==="ocean";
    const eagleWildlife=/\b(philippine eagle|eagle|eagles)\b/.test(p);
    const theme=plan.theme || window.AeroHostThemeEngine?.resolve?.(prompt,{subject:plan.subject}) || {
      ink:"#14394c",muted:"#658092",accent:"#287fc0",accent2:"#42b8b0",pale:"#e4f2ff",page:"#f5faff",line:"#dcebf0",surface:"#ffffff",background:"linear-gradient(145deg,#e4f2ff,#fff 54%,#f5faff)",font:'Inter,ui-sans-serif,system-ui,sans-serif'
    };
    const accent=[theme.accent,theme.pale,theme.page];
    const locationName=plan.location?.name || "";
    const subjectName=plan.subject || "this subject";
    const photographyPortfolio=plan.archetypeId==="portfolio" && /\b(photo|photograph|photography|photographer|camera|landscape)\b/.test(p);
    const mountainPortfolio=photographyPortfolio && /\b(mountain|mountains|landscape|landscapes|alpine|peaks?)\b/.test(p);
    const description=eagleWildlife
      ? "Explore the Philippine eagle, its forest habitat, remarkable behavior, and the conservation work helping protect this endangered national symbol."
      : marine
        ? "A place to explore ocean life, understand marine ecosystems, and discover the science behind our blue planet."
      : photographyPortfolio
        ? "An image-first photography portfolio showcasing "+subjectName+". Explore selected photographs with room for thoughtful titles, captions, and collections."
        : plan.archetype==="Travel guide"
          ? "Discover "+subjectName+(locationName ? " across "+locationName : "")+". Explore destination ideas, travel inspiration, and useful information for planning your next journey."
          : "An informative home for "+subjectName+", useful resources, and ideas worth exploring.";
    const featureNames={
      encyclopedia:"Explore the collection",search:"Find what you're looking for",gallery:"Visual stories",menu:"Featured selection",
      services:"What we do",pricing:"Plans and pricing",team:"Meet the team",faq:"Frequently asked questions",
      contact:"Get in touch",articles:"Latest insights",events:"Upcoming events",map:"Explore our locations",
      donate:"Help make a difference",booking:"Plan your visit",testimonials:"What people say",projects:"Our work"
    };
    const interaction=AeroHostInteractionEngine.render(plan);
    const cards=[];
    if(plan.features.includes("encyclopedia")) {
      const eagleEntries = [
        {name:"Philippine eagle",latin:"Pithecophaga jefferyi",group:"Species profile",habitat:"Forests of the Philippines",detail:"A forest raptor found only in the Philippines. Add verified local observations and references here.",tag:"Endemic"},
        {name:"Forest habitat",latin:"Habitat and ecosystem",group:"Habitat",habitat:"Tropical forest",detail:"Explore how connected forest habitats provide nesting places, food, and space for Philippine eagles.",tag:"Habitat"},
        {name:"Behavior and daily life",latin:"Field guide",group:"Behavior",habitat:"Forest canopy and nesting areas",detail:"Learn about hunting, nesting, parental care, and the eagle's role in its forest ecosystem.",tag:"Behavior"},
        {name:"Protecting the Philippine eagle",latin:"Conservation guide",group:"Conservation",habitat:"Across its remaining range",detail:"Discover habitat protection, research, rescue, and community conservation efforts. Verify current program details before publication.",tag:"Conservation"}
      ];
      const entries=eagleWildlife?eagleEntries:(marine?marineEntries:genericEntries);
      const categories=[...new Set(entries.map(x=>x.group))];
      const content='<div class="directory-tools"><label class="search-field"><span>⌕</span><input id="entry-search" type="search" placeholder="Search the collection..." aria-label="Search entries"></label><select id="entry-filter" aria-label="Filter entries"><option value="all">All categories</option>'+categories.map(c=>'<option>'+escapeHTML(c)+'</option>').join("")+'</select></div><div class="entry-grid" id="entry-grid">'+entries.map(cardMarkup).join("")+'</div><p class="result-count" id="result-count">'+entries.length+' entries shown · Demo content can be edited.</p>';
      cards.push(section("encyclopedia","THE COLLECTION",featureNames.encyclopedia,eagleWildlife?"Explore the Philippine eagle, its forest home, behavior, and conservation. Review and verify all educational details before publishing.":marine?"Browse a starter collection of marine species. Search by common name, scientific name, or habitat.":"Browse the starter collection and replace the sample entries with your own verified information.",content));
    }
    if(plan.features.includes("gallery")) {
      const imgs=marine?[
        ["Coral reef ecosystem","photo-1546026423-cc4642628d2b"],["Underwater blue","photo-1530053969600-caed2596d242"],["Sea turtle","photo-1559827260-dc66d52bef19"]
      ]:eagleWildlife?[
        ["Philippine eagle","https://thumb.wikimedia.org/wikipedia/commons/thumb/2/26/Philippine_eagle_Pithecophaga_jefferyi.jpg/960px-Philippine_eagle_Pithecophaga_jefferyi.jpg"],["Tropical forest habitat","photo-1448375240586-882707db888b"],["Forest canopy","photo-1473448912268-2022ce9509d8"]
      ]:mountainPortfolio?[
        ["Mountain peaks","photo-1464822759023-fed622ff2c3b"],["Alpine lake","photo-1470770841072-f978cf4d019e"],["Mountain light","photo-1500530855697-b586d89ba3ee"]
      ]:plan.archetype==="Travel guide"?[
        ["Tropical island coastline","photo-1507525428034-b723cf961d3e"],["Island landscape","photo-1501785888041-af3ef285b470"],["Coastal journey","photo-1519046904884-53103b34b206"]
      ]:[
        ["A closer look","photo-1497366754035-f200968a6e72"],["Ideas in motion","photo-1497366811353-6870744d04b2"],["Our world","photo-1521737711867-e3b97375f902"]
      ];
      const galleryTitle=photographyPortfolio?(mountainPortfolio?"Mountain landscapes":"Selected photographs"):"A visual field guide";
      const galleryCopy=photographyPortfolio?"A curated set of photographs. Select an image to give it a title and caption.":"A small gallery to bring the subject to life.";
      cards.push(section("gallery",photographyPortfolio?"SELECTED WORK":"IN PICTURES",galleryTitle,galleryCopy,'<div class="image-grid">'+imgs.map(x=>'<figure><img loading="lazy" src="'+(x[1].startsWith("https://")?x[1]:"https://images.unsplash.com/"+x[1]+"?auto=format&fit=crop&w=900&q=82")+'" alt="'+x[0]+'"><figcaption>'+x[0]+'</figcaption></figure>').join("")+'</div>'));
    }
    for(const key of plan.features) {
      if(["encyclopedia","search","gallery"].includes(key)) continue;
      const heading=featureNames[key]; if(!heading) continue;
      let body="";
      if(key==="menu") body='<div class="simple-grid"><article><h3>Featured item</h3><p>Add a title, description, and price or details.</p></article><article><h3>Popular choice</h3><p>Describe an important item in this collection.</p></article><article><h3>Something new</h3><p>Highlight a new or seasonal selection.</p></article></div>';
      else if(key==="projects") body='<div class="simple-grid"><article><b>01 / Discover</b><h3>Explore the subject</h3><p>Introduce a featured project, study, or area of work.</p></article><article><b>02 / Understand</b><h3>Learn from evidence</h3><p>Share methods, findings, and useful context.</p></article><article><b>03 / Take part</b><h3>Make an impact</h3><p>Show how visitors can learn more or get involved.</p></article></div>';
      else if(key==="articles") body='<div class="simple-grid"><article><b>FIELD NOTE</b><h3>Understanding the basics</h3><p>An introductory article to help visitors get oriented.</p></article><article><b>EXPLAINER</b><h3>Why this matters</h3><p>Explore the wider context and important questions.</p></article><article><b>RESOURCE</b><h3>Continue learning</h3><p>Provide references and further reading.</p></article></div>';
      else if(key==="services") body='<div class="simple-grid"><article><h3>Research & guidance</h3><p>Explain the expertise and support offered.</p></article><article><h3>Learning resources</h3><p>Make useful information accessible.</p></article><article><h3>Collaboration</h3><p>Describe opportunities to work together.</p></article></div>';
      else if(key==="team") body='<div class="simple-grid"><article><h3>Research team</h3><p>Add names, roles, biographies, and areas of expertise.</p></article><article><h3>Contributors</h3><p>Recognize collaborators and participating groups.</p></article><article><h3>Advisors</h3><p>Introduce subject specialists and advisors.</p></article></div>';
      else if(key==="faq") body='<div class="faq-list"><details><summary>What can I explore here?</summary><p>Browse the topics and resources in this website.</p></details><details><summary>Can I contribute information?</summary><p>Add your contribution process and editorial guidelines here.</p></details><details><summary>Where can I learn more?</summary><p>Use the contact section and add trusted references.</p></details></div>';
      else if(key==="contact" || key==="booking") body='<div class="contact-panel"><div><h3>'+ (key==="booking"?"Plan a visit":"Start a conversation") +'</h3><p>Add your real email address, location, and contact details. This sample form does not send messages.</p></div><form id="demo-form"><input required placeholder="Your name" aria-label="Your name"><input type="email" required placeholder="Email address" aria-label="Email address"><textarea required placeholder="Your message" aria-label="Your message"></textarea><button type="submit">'+(key==="booking"?"Request information":"Send message")+'</button><p id="form-note" aria-live="polite"></p></form></div>';
      else if(key==="pricing") body='<div class="simple-grid"><article><h3>Starter</h3><p>Add your entry-level offer and price.</p></article><article><h3>Standard</h3><p>Add your main offer and price.</p></article><article><h3>Custom</h3><p>Describe a tailored option.</p></article></div>';
      else if(key==="events") body='<div class="simple-grid"><article><b>UPCOMING</b><h3>Community gathering</h3><p>Replace with a confirmed event, date, and venue.</p></article><article><b>UPCOMING</b><h3>Learning session</h3><p>Replace with event details and registration information.</p></article></div>';
      else if(key==="map") body='<div class="placeholder-panel"><span>⌖</span><div><h3>Locations & field sites</h3><p>Add verified addresses or an interactive map embed when you have real locations.</p></div></div>';
      else if(key==="donate") body='<div class="placeholder-panel"><span>♡</span><div><h3>Support the work</h3><p>Add your verified organization details and a trusted donation link. No payment processing is included in this demo.</p></div></div>';
      else if(key==="testimonials") body='<div class="placeholder-panel"><span>“</span><div><h3>Community feedback</h3><p>Add real, approved testimonials here. No reviews have been fabricated.</p></div></div>';
      if(body) cards.push(section(key, "EXPLORE", heading, "Useful information, organized to make the next step clear.",body));
    }
    const heroLabel=marine?"MARINE SCIENCE · FIELD NOTES · DISCOVERY":(locationName ? escapeHTML(locationName.toUpperCase())+" · " : "")+plan.archetype.toUpperCase()+" · EXPLORE · LEARN";
    const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="'+accent[1]+'"><title>'+escapeHTML(name)+'</title><link rel="stylesheet" href="style.css"></head><body class="'+(marine?'ocean-theme ':'')+'archetype-'+(plan.archetypeId||plan.archetype.toLowerCase().replace(/[^a-z0-9]+/g,'-'))+(mountainPortfolio?' portfolio-mountain':'')+'"><header class="site-header"><a class="brand" href="#top"><span class="brand-mark">✦</span>'+escapeHTML(name)+'</a><nav><a href="#top">Overview</a><a href="#encyclopedia">'+(plan.features.includes("encyclopedia")?"Explore":"Discover")+'</a><a href="'+(plan.features.includes("contact")?"#contact":"#closing")+'">Contact</a></nav><a class="header-link" href="#discover">Start exploring ↗</a></header><main id="top"><section class="hero"><div class="hero-copy"><span class="eyebrow">'+heroLabel+'</span><h1>'+escapeHTML(plan.title)+'</h1><p>'+description+'</p><a class="primary-button" href="#'+(plan.features.includes("encyclopedia")?"encyclopedia":"discover")+'">Explore the website <span>↗</span></a><div class="hero-meta"><span>✦ Curiosity starts here</span><span>● Inform · Explore · Discover</span></div></div><div class="hero-visual" aria-label="Decorative abstract illustration"><div class="orb orb-one"></div><div class="orb orb-two"></div><div class="orbit"></div><div class="visual-core">'+(marine?"🐠":"✧")+'</div><span class="visual-label">DISCOVERY / 01</span></div></section><div id="discover"></div>'+cards.join("")+interaction.markup+'<section class="closing" id="closing"><span class="eyebrow">KEEP EXPLORING</span><h2>Curiosity opens new worlds.</h2><p>Use this starter site as a foundation. Replace sample content with your own verified information before publishing.</p><a class="primary-button" href="#top">Back to the beginning ↑</a></section></main><footer><span>'+escapeHTML(name)+'</span><span>Built with AeroHost · Local demo</span><a href="#top">Back to top ↑</a></footer><script src="script.js"></script></body></html>';
    let css=':root{--ink:'+theme.ink+';--muted:'+theme.muted+';--accent:'+theme.accent+';--accent2:'+theme.accent2+';--pale:'+theme.pale+';--page:'+theme.page+';--line:'+theme.line+';--surface:'+theme.surface+';--background:'+theme.background+';--font:'+theme.font+'}*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--background);color:var(--ink);font-family:var(--font)}a{color:inherit;text-decoration:none}.site-header{height:76px;max-width:1180px;padding:0 28px;margin:auto;display:flex;align-items:center;justify-content:space-between;gap:20px}.brand{font-weight:850;font-size:17px;display:flex;align-items:center;gap:10px}.brand-mark{width:32px;height:32px;border-radius:11px;display:grid;place-items:center;background:var(--accent);color:white}.site-header nav{display:flex;gap:25px;color:var(--muted);font-size:13px}.header-link{font-size:13px;font-weight:750;color:var(--accent)}main{max-width:1180px;margin:auto;padding:0 28px}.hero{min-height:430px;display:grid;grid-template-columns:1.1fr .9fr;align-items:center;gap:40px;padding:55px 6%;border:1px solid #fff;border-radius:30px;background:linear-gradient(120deg,var(--surface),color-mix(in srgb,var(--surface),transparent 18%));box-shadow:0 22px 65px #315c7412;overflow:hidden}.eyebrow{font-size:10px;letter-spacing:2px;font-weight:850;color:var(--accent)}h1{font-size:clamp(38px,5.5vw,66px);line-height:1.04;letter-spacing:-2.5px;margin:18px 0;color:var(--ink)}.hero-copy>p{font-size:16px;line-height:1.8;color:var(--muted);max-width:520px}.primary-button{display:inline-flex;align-items:center;gap:22px;margin-top:18px;padding:14px 19px;border-radius:13px;background:var(--accent);color:#fff;font-weight:750;font-size:13px;box-shadow:0 10px 22px color-mix(in srgb,var(--accent),transparent 78%)}.hero-meta{display:flex;flex-wrap:wrap;gap:18px;margin-top:34px;font-size:10px;color:var(--muted)}.hero-visual{height:300px;position:relative;display:grid;place-items:center}.orbit{position:absolute;width:260px;height:260px;border:1px solid #79b8c477;border-radius:50%;transform:rotate(-25deg) scaleY(.55)}.orb{position:absolute;border-radius:50%;filter:blur(1px)}.orb-one{width:190px;height:190px;background:radial-gradient(circle at 30% 25%,#fff,var(--pale) 48%,var(--accent2) 100%);box-shadow:inset -18px -20px 35px color-mix(in srgb,var(--accent),transparent 80%),0 28px 50px color-mix(in srgb,var(--accent),transparent 82%)}.orb-two{width:70px;height:70px;right:14%;top:16%;background:linear-gradient(135deg,#fff,var(--accent2));box-shadow:0 12px 30px color-mix(in srgb,var(--accent),transparent 78%)}.visual-core{position:relative;font-size:68px;color:#fff;text-shadow:0 3px 18px #176c7d55}.visual-label{position:absolute;bottom:18px;font-size:9px;letter-spacing:2px;color:var(--muted)}.section{padding:78px 2% 25px;scroll-margin-top:25px}.section-heading{display:flex;justify-content:space-between;align-items:end;gap:25px;margin-bottom:25px}.section-heading h2{font-size:clamp(26px,3vw,38px);letter-spacing:-1.2px;margin:9px 0}.section-heading>p{max-width:440px;color:var(--muted);font-size:13px;line-height:1.7}.directory-tools{display:flex;gap:12px;margin:20px 0}.search-field{flex:1;display:flex;gap:10px;align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:0 14px;color:var(--accent)}.search-field input{width:100%;border:0;outline:0;padding:14px 0;font:inherit}.directory-tools select{border:1px solid var(--line);border-radius:12px;padding:0 14px;background:var(--surface);color:var(--ink)}.entry-grid,.simple-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.entry-card,.simple-grid article{padding:22px;border:1px solid #fff;border-radius:19px;background:var(--surface);box-shadow:0 12px 35px #2a60740b}.entry-top{display:flex;justify-content:space-between;align-items:center}.entry-number{font-size:11px;color:#91aab5}.entry-tag{padding:6px 9px;border-radius:20px;background:var(--pale);font-size:10px;color:var(--accent);font-weight:750}.entry-card h3,.simple-grid h3{font-size:18px;margin:21px 0 5px}.entry-card p,.simple-grid p{font-size:12px;line-height:1.7;color:var(--muted)}.entry-card .latin{font-style:italic;margin:0;color:var(--accent)}.entry-meta{border-top:1px solid var(--line);padding-top:12px;margin-top:18px;font-size:10px;color:var(--muted)}.result-count{font-size:11px;color:var(--muted)}.image-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.image-grid figure{margin:0;overflow:hidden;border-radius:18px;background:var(--surface)}.image-grid img{width:100%;height:210px;object-fit:cover;display:block}.image-grid figcaption{padding:12px;font-size:12px;font-weight:700}.simple-grid article>b{font-size:10px;letter-spacing:1px;color:var(--accent)}.faq-list{display:grid;gap:10px}.faq-list details{padding:17px 20px;background:var(--surface);border:1px solid #fff;border-radius:13px}.faq-list summary{font-weight:750;cursor:pointer}.faq-list details p{color:var(--muted);font-size:13px}.contact-panel,.placeholder-panel{display:grid;grid-template-columns:1fr 1fr;gap:25px;padding:28px;border-radius:20px;background:var(--surface);border:1px solid #fff}.contact-panel p,.placeholder-panel p{font-size:13px;line-height:1.7;color:var(--muted)}.contact-panel form{display:grid;gap:10px}.contact-panel input,.contact-panel textarea{padding:12px;border:1px solid var(--line);border-radius:10px;font:inherit}.contact-panel textarea{min-height:90px}.contact-panel button{padding:13px;border:0;border-radius:10px;background:var(--accent);color:#fff;font-weight:750;cursor:pointer}.placeholder-panel{grid-template-columns:auto 1fr;align-items:center}.placeholder-panel>span{font-size:35px;color:var(--accent)}.closing{margin:85px 0 35px;padding:55px 7%;border-radius:25px;background:linear-gradient(120deg,var(--surface),var(--pale));text-align:center}.closing h2{font-size:clamp(28px,4vw,42px);margin:12px}.closing p{max-width:620px;margin:12px auto;color:var(--muted);line-height:1.7;font-size:13px}footer{max-width:1180px;margin:auto;padding:25px 28px;display:flex;justify-content:space-between;gap:15px;color:var(--muted);font-size:11px;border-top:1px solid var(--line)}@media(max-width:760px){.site-header{padding:0 17px}.site-header nav{display:none}main{padding:0 15px}.hero{grid-template-columns:1fr;padding:40px 25px;gap:0}.hero-visual{height:220px}.section{padding-top:55px}.section-heading{display:block}.entry-grid,.simple-grid{grid-template-columns:1fr 1fr}.image-grid{grid-template-columns:1fr 1fr}.contact-panel{grid-template-columns:1fr}footer{padding:20px 15px;flex-wrap:wrap}}@media(max-width:480px){.entry-grid,.simple-grid,.image-grid{grid-template-columns:1fr}.directory-tools{flex-direction:column}.directory-tools select{padding:13px}.header-link{font-size:11px}.hero-meta{gap:9px}}';
    if(theme.key==="ocean") css += '.ocean-theme{background:linear-gradient(155deg,#d8f5fb 0%,#eefcff 45%,#d3f0ef 100%)}.ocean-theme .site-header{border-bottom:1px solid #75cbd333}.ocean-theme .hero{background:linear-gradient(135deg,#d5f5f8 0%,#f8feff 48%,#c5edf1 100%);border-color:#a8dfe8;box-shadow:0 24px 65px #087f9f18}.ocean-theme .hero-visual{border-radius:46% 54% 58% 42%;overflow:hidden;background:radial-gradient(ellipse at 50% 10%,#b7f5f4 0%,#3dbacb 30%,#087f9f 68%,#07516f 100%);box-shadow:inset 0 0 55px #064a6a55,0 22px 48px #087f9f25}.ocean-theme .hero-visual:before,.ocean-theme .hero-visual:after{content:"";position:absolute;inset:8% 14%;border:1px solid #e2ffff77;border-radius:50%;transform:rotate(-24deg) scaleY(.55)}.ocean-theme .hero-visual:after{inset:20% 4%;transform:rotate(18deg) scaleY(.62);border-color:#c9ffff55}.ocean-theme .orb-one{width:205px;height:205px;background:radial-gradient(circle at 35% 25%,#eaffff 0%,#76e4e5 32%,#078aa8 75%,#07516f 100%);box-shadow:inset -20px -24px 38px #034b6c66,0 25px 50px #033f5b66}.ocean-theme .orb-two{background:radial-gradient(circle at 30% 25%,#fff,#b7f6ef 45%,#42b9cf);border:1px solid #e6ffffaa}.ocean-theme .orbit{border-color:#e2ffff88}.ocean-theme .visual-core{font-size:42px;filter:drop-shadow(0 4px 12px #003b5577)}.ocean-theme .section{position:relative}.ocean-theme .section:nth-of-type(even){background:linear-gradient(110deg,#e0f6f8aa,#f8feff99,#d8f2f0aa);border-radius:26px}.ocean-theme .entry-card,.ocean-theme .simple-grid article,.ocean-theme .contact-panel{border-color:#b6e1e7;background:linear-gradient(145deg,#ffffff,#effbfc)}.ocean-theme .entry-tag,.ocean-theme .entry-meta{color:#087f9f}.ocean-theme .closing{background:linear-gradient(120deg,#d1f2f4,#e9fbfb 60%,#b9e8ed);border:1px solid #a8dfe8}.ocean-theme .primary-button{background:linear-gradient(110deg,#007f9f,#19aab0);box-shadow:0 10px 22px #087f9f30}.ocean-theme .brand-mark{background:linear-gradient(135deg,#007f9f,#22b7b0)}';
    css += '.layout-visual{border-radius:26px;overflow:hidden}.archetype-travel-guide .hero-visual{background:linear-gradient(180deg,#b6e6e8aa,#087f9f22),url(https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=85) center/cover}.archetype-travel-guide .hero-visual .orb-one{width:150px;height:150px;background:radial-gradient(circle at 30% 25%,#f5ffff,#5ed4d1 55%,#087f9f);box-shadow:0 20px 50px #034b6c66}.archetype-travel-guide .hero-visual .visual-core{font-size:36px}.archetype-portfolio .hero-visual{background:linear-gradient(135deg,#11182766,#11182722),url(https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1000&q=85) center/cover}.archetype-portfolio .hero-visual .orb-one,.archetype-portfolio .hero-visual .orb-two{border:8px solid #ffffffaa;background:url(https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=500&q=80) center/cover;filter:none}.archetype-portfolio .hero-visual .orb-one{width:150px;height:150px}.archetype-research-discovery .hero-visual{background:radial-gradient(circle at 50% 40%,#e8fbff,#8bd5df 48%,#07516f 100%)}.archetype-research-discovery .hero-visual .orb-one{background:radial-gradient(circle at 30% 25%,#fff,#83e2e8 45%,#087f9f);box-shadow:0 22px 50px #07516f66}.archetype-education .hero-visual{background:linear-gradient(145deg,#e9e5ff,#c8c0f0 55%,#dcecff)}.archetype-education .hero-visual .orb-one{border-radius:28px;background:linear-gradient(145deg,#fff,#b7a9ed);box-shadow:0 20px 45px #6753a533}.archetype-education .hero-visual .orb-two{border-radius:18px;background:linear-gradient(145deg,#fff,#8f80d5)}.archetype-editorial .hero-visual{background:linear-gradient(145deg,#f0e7d9,#c8b59b)}.archetype-editorial .hero-visual .orb-one{border-radius:8px;background:linear-gradient(145deg,#fff,#e4d8c8);box-shadow:12px 18px 35px #51412d33}.archetype-editorial .hero-visual .orb-two{border-radius:50%;background:#b48b62}.archetype-restaurant-hospitality .hero-visual{background:linear-gradient(145deg,#f9dfbd,#d99c69 60%,#874c35)}.archetype-restaurant-hospitality .hero-visual .orb-one{background:radial-gradient(circle at 35% 25%,#fff8e9,#e8a86d 55%,#9b563a)}.archetype-community .hero-visual{background:linear-gradient(145deg,#d9f4e9,#a7d9c6 55%,#5d9e8c)}.archetype-community .hero-visual .orb-one{background:radial-gradient(circle at 35% 25%,#fff,#9ee2c4 55%,#368b73)}.archetype-event .hero-visual{background:linear-gradient(145deg,#251c4c,#7453a9 55%,#ed9dbb)}.archetype-event .hero-visual .orb-one{background:radial-gradient(circle at 35% 25%,#fff,#f3b4d0 48%,#8c5ab7)}.archetype-event .hero-visual .orb-two{background:linear-gradient(135deg,#fff1a8,#f58fba)}';
    if(mountainPortfolio) css += '.portfolio-mountain .hero-visual{background:linear-gradient(135deg,#101a2866,#101a2811),url(https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=88) center/cover}.portfolio-mountain .hero-visual .orb-one,.portfolio-mountain .hero-visual .orb-two{background:url(https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=500&q=82) center/cover;border:7px solid #ffffffaa;filter:none}';
    const script='(()=>{const q=document.getElementById("entry-search"),f=document.getElementById("entry-filter"),grid=document.getElementById("entry-grid"),count=document.getElementById("result-count");function filter(){if(!grid)return;const term=(q?.value||"").toLowerCase(),group=f?.value||"all";let n=0;grid.querySelectorAll("[data-entry]").forEach(card=>{const match=card.textContent.toLowerCase().includes(term)&&(group==="all"||card.dataset.group===group);card.hidden=!match;if(match)n++});if(count)count.textContent=n+" entries shown"}q?.addEventListener("input",filter);f?.addEventListener("change",filter);document.getElementById("demo-form")?.addEventListener("submit",e=>{e.preventDefault();const note=document.getElementById("form-note");if(note)note.textContent="Demo only: connect a form service to receive messages."})})();'+interaction.script;
    css+=interaction.css;
    return {"index.html":html,"style.css":css,"script.js":script};
  }

  function makeFiles(prompt,name) {
    const plan=interpret(prompt,name);
    plan.interactions=AeroHostInteractionEngine.plan(plan,prompt);
    const files=buildSite(name, prompt, plan);
    if(!files["index.html"] || files["index.html"].length<500 || !files["index.html"].includes("<body")) throw new Error("Generated website did not pass HTML validation.");
    new Function(files["script.js"]);
    return {plan,files};
  }

  function renderReport(plan) {
    let panel=$("#ai-website-report");
    if(!panel){panel=document.createElement("section");panel.id="ai-website-report";panel.style.cssText="margin-top:14px;padding:15px;border:1px solid #c9e5ed;border-radius:15px;background:#f3fbff;color:#17445b;font:13px/1.5 system-ui,sans-serif";$("#ai-progress")?.insertAdjacentElement("afterend",panel)}
    panel.innerHTML="<h3 style='margin:0 0 9px'>Website design plan</h3>"+
      "<p><b>Website type:</b> "+escapeHTML(plan.archetype)+"</p>"+
      "<p><b>Subject:</b> "+escapeHTML(plan.subject)+"</p>"+
      "<p><b>Visual theme:</b> "+escapeHTML(plan.theme?.name || "Subject-led")+"</p>"+
      "<p><b>Included features:</b> "+plan.features.map(escapeHTML).join(" · ")+"</p>"+
      "<p><b>Generation:</b> Compositional local website architect · no AI model or tokens</p>";
  }

  window.AeroHostUniversalWebsite={
    version:"1.4.0",
    interpret,
    makeFiles,
    isWebsitePrompt,
    isGamePrompt,
    isDedicatedPrompt,
    interactionSelfTest:AeroHostInteractionEngine.selfTest
  };
})();