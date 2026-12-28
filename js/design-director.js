(() => {
  "use strict";
  // AeroHost Design Director v1. Deterministic experience planning.
  const VERSION = "2.0.0";
  const RULES = [
    {id:"travel_editorial",concepts:["travel","island"],when:"website",type:"travel guide",layout:"cinematic editorial",visual:"immersive landscape photography, ocean blues and warm sand tones",sections:["destination spotlight","destination discovery","travel stories","practical visitor guide"],interactions:["destination browsing","region filters","map exploration"],why:"Travel prompts benefit from place-led storytelling and practical discovery."},
    {id:"photography_portfolio",concepts:["photography","portfolio"],when:"website",type:"photography portfolio",layout:"image-first masonry editorial",visual:"large photographs, restrained typography and generous negative space",sections:["featured photograph","curated photo collections","image gallery","photographer statement"],interactions:["lightbox viewing","collection filters","image navigation"],why:"A photography portfolio should let the images lead rather than resemble a corporate brochure."},
    {id:"marine_reef_expedition",concepts:["coral_reef","underwater","marine_biology"],when:"website",type:"underwater reef expedition",layout:"immersive ocean expedition",visual:"deep ocean navy, luminous turquoise water, coral reds and warm reef gold, underwater light rays, marine photography and flowing wave details",sections:["underwater expedition hero","reef zone explorer","marine life field guide","underwater photo gallery","reef conservation"],interactions:["interactive reef zone selector","marine species explorer","underwater photo gallery","conservation discovery"],why:"A coral reef site should feel like entering a living underwater ecosystem, with reef-specific imagery, discoveries and conservation context."},
    {id:"scientific_research",concepts:["marine_biology","research","biology","species"],when:"website",type:"scientific research center",layout:"structured scientific reference",visual:"calm ocean or laboratory palette, clear labels and information hierarchy",sections:["research overview","searchable species index","research and field notes","conservation context"],interactions:["species search","taxonomy filters","expandable species profiles"],why:"Research visitors need trustworthy organization and efficient access to reference information."},
    {id:"holiday_greeting",concepts:["christmas"],when:"website",type:"festive greeting experience",layout:"single-stage visual story",visual:"warm festive colors, decorative details and welcoming typography",sections:["hero greeting","personal message","photo memories","closing wishes"],interactions:["photo lightbox","message reveal","subtle seasonal animation"],why:"A greeting is an emotional moment, not a conventional business homepage."},
    {id:"food_hospitality",concepts:["bakery","restaurant"],when:"website",type:"food and hospitality site",layout:"warm menu-led editorial",visual:"appetite-led photography, warm tones and readable menu typography",sections:["signature introduction","menu highlights","food gallery","hours and location"],interactions:["menu categories","gallery viewing","location details"],why:"Visitors usually want to discover the food and practical visit information quickly."},
    {id:"commerce_catalog",concepts:["shop"],when:"website",type:"online shop",layout:"product discovery grid",visual:"clean product photography, clear prices and strong visual hierarchy",sections:["featured products","product categories","product details","shopping information"],interactions:["product filters","product detail views","cart-ready interface"],why:"Shopping experiences need product discovery and clear item information."},
    {id:"learning_hub",concepts:["education"],when:"website",type:"learning hub",layout:"guided learning path",visual:"clear, encouraging, accessible information design",sections:["learning introduction","topics or lessons","learning resources","next steps"],interactions:["topic navigation","lesson expansion","resource search"],why:"Learners need a clear route through material rather than an unstructured landing page."},
    {id:"museum_exhibition",concepts:["museum"],when:"website",type:"digital exhibition",layout:"curated exhibition narrative",visual:"gallery-like spacing, artifact-led imagery and editorial captions",sections:["exhibition introduction","featured artifacts","curated collections","historical timeline"],interactions:["artifact viewer","collection browsing","timeline navigation"],why:"Museum content is best explored as curated collections and stories."},
    {id:"editorial_publication",concepts:["blog"],when:"website",type:"editorial publication",layout:"reading-first publication",visual:"typographic hierarchy, calm reading width and clear category labels",sections:["featured story","latest articles","topics and categories","publication information"],interactions:["article navigation","category filters","search"],why:"Publishing experiences should prioritize readable stories and discovery."},
    {id:"community_hub",concepts:["community"],when:"website",type:"community hub",layout:"participation-centered hub",visual:"welcoming, human-centered and accessible",sections:["community purpose","current activities","events","ways to participate"],interactions:["event browsing","project discovery","participation links"],why:"Community sites should make activities and participation easy to find."},
    {id:"game_world",concepts:["game","robot","bird","delivery","exploration"],when:"game",type:"playable game world",layout:"world-first gameplay scene",visual:"environment-led visual language with readable objectives and feedback",sections:["playable world","objective and task loop","interactable objects","progress and completion"],interactions:["character movement","contextual interaction","objective tracking","progress feedback"],why:"A game prompt needs a playable loop and responsive world, not a static information page."},
    {id:"general_information",concepts:[],when:"website",type:"informational experience",layout:"subject-led editorial structure",visual:"neutral, subject-appropriate visual identity",sections:["clear introduction","main subject information","useful supporting content","next discovery step"],interactions:["section navigation","relevant content exploration"],why:"When the subject is unfamiliar, use a neutral informational structure instead of defaulting to a business contact page."}
  ];

  const uniq = xs => [...new Set(xs)];
  function decide(plan) {
    const ids = (plan.concepts || []).map(x => x.id);
    const isGame = plan.modality === "game" || plan.modality === "game_candidate";
    const modality = isGame ? "game" : plan.modality === "hybrid" ? "hybrid" : "website";
    const candidates = RULES.filter(r => r.when === (isGame ? "game" : "website"));
    const ranked = candidates.map(rule => {
      const matches = rule.concepts.filter(id => ids.includes(id));
      let score = matches.reduce((sum,id) => {
        const hit = (plan.concepts || []).find(x=>x.id===id);
        return sum + (hit ? (hit.score || 1) : 1);
      },0);
      if (rule.id === "general_information") score = ids.length ? 0.01 : 1;
      return {rule,score,matches};
    }).sort((a,b)=>b.score-a.score);
    const selected = ranked[0]?.rule || RULES[RULES.length-1];
    const requested = plan.requestedFeatures || [];
    const blueprint = plan.blueprint || {};
    const visualDirection = [
      selected.visual,
      ...(blueprint.mood || []).length ? ["Mood: " + blueprint.mood.join(", ")] : [],
      ...(blueprint.visualDirection || []).length ? ["Requested visual style: " + blueprint.visualDirection.join(", ")] : []
    ].join("; ");
    const interactions = uniq([...selected.interactions,
      ...(requested.includes("search") ? ["content search"] : []),
      ...(requested.includes("filters") ? ["user-selected filters"] : []),
      ...(requested.includes("map") ? ["interactive map"] : []),
      ...(requested.includes("gallery") ? ["photo gallery"] : []),
      ...(requested.includes("timeline") ? ["timeline navigation"] : []),
      ...(requested.includes("progression") && isGame ? ["upgrade and unlock progression"] : [])
    ]);
    const dimension = isGame ? plan.dimension : "responsive web";
    const confidence = Math.min(0.99, Math.max(0.25, plan.confidence * (selected.id==="general_information" ? 0.65 : 0.92)));
    return {
      version:VERSION, modality, experienceType:selected.type, ruleId:selected.id,
      layout:selected.layout, visualDirection,
      plannedSections:selected.sections, interactions,
      requestedFeatures:requested, blueprint, constraints:blueprint.constraints || [], dimension,
      rationale:selected.why, matchedConcepts:ranked[0]?.matches || [],
      confidence:Number(confidence.toFixed(2)),
      warnings: plan.needsClarification ? ["Prompt is ambiguous; this direction is a provisional interpretation."] : []
    };
  }

  const esc = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function render(plan,direction) {
    const target=document.querySelector("#design-direction");
    if(!target) return;
    const chips=items=>items.map(x=>'<span class="experience-chip">'+esc(x)+'</span>').join("");
    target.innerHTML =
      '<div class="experience-inspector-head"><strong>Design Director</strong><span>v'+VERSION+'</span></div>'+
      '<div class="experience-direction-title">'+esc(direction.experienceType)+'</div>'+
      '<div class="experience-inspector-grid">'+
      '<div><small>LAYOUT</small><strong>'+esc(direction.layout)+'</strong></div>'+
      '<div><small>RENDER TARGET</small><strong>'+esc(direction.dimension)+'</strong></div></div>'+
      '<div class="experience-inspector-group"><small>VISUAL DIRECTION</small><p>'+esc(direction.visualDirection)+'</p></div>'+
      '<div class="experience-inspector-group"><small>PLANNED STRUCTURE</small><div class="experience-chip-row">'+chips(direction.plannedSections)+'</div></div>'+
      '<div class="experience-inspector-group"><small>INTERACTIONS</small><div class="experience-chip-row">'+chips(direction.interactions)+'</div></div>'+
      '<div class="experience-direction-rationale">'+esc(direction.rationale)+'</div>'+
      (direction.warnings.length ? '<div class="experience-direction-warning">'+chips(direction.warnings)+'</div>' : '');
  }

  function selfTest() {
    const cases=[
      ["Create a photography portfolio with an image gallery","photography_portfolio"],
      ["Build a travel guide for exploring beautiful islands in the Philippines","travel_editorial"],
      ["Create an interactive travel guide about beautiful islands in the Philippines with a map, gallery and contact page","travel_editorial"],
      ["Create a marine biology research center with an interactive species encyclopedia","scientific_research"],
      ["Create an interactive coral reef exploration website","marine_reef_expedition"],
      ["Create a Christmas greeting website with a photo gallery","holiday_greeting"],
      ["I am a toy robot venturing around a kid's messy room","game_world"],
      ["Make a playable game about a seagull delivering letters","game_world"]
    ];
    return cases.map(([prompt,expected])=>{
      const brain=window.AeroHostExperienceBrain.interpret(prompt);
      const result=decide(brain);
      return {prompt,expected,actual:result.ruleId,pass:result.ruleId===expected};
    });
  }

  const api=Object.freeze({version:VERSION,decide,selfTest,rules:RULES.map(x=>x.id)});
  window.AeroHostDesignDirector=api;
  function attach(){
    const input=document.querySelector("#ai-prompt");
    if(!input || !window.AeroHostExperienceBrain) return;
    const update=()=>render(window.AeroHostExperienceBrain.interpret(input.value),decide(window.AeroHostExperienceBrain.interpret(input.value)));
    input.addEventListener("input",update);
    if(input.value.trim()) update();
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",attach,{once:true});
  else attach();
})();