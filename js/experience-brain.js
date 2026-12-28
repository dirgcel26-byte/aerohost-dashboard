(() => {
  "use strict";

  // AeroHost Experience Brain v1
  // Deterministic prompt analysis. No model, API, network request, or tokens.
  const VERSION = "2.0.0";

  const CONCEPTS = [
    {id:"photography",terms:["photography","photographer","photoshoot","photographs","photo archive"],domain:"visual",purpose:"showcase",mood:["artistic","expressive"],widgets:["gallery","lightbox"],layout:["masonry","editorial"]},
    {id:"portfolio",terms:["portfolio","showcase","body of work"],domain:"visual",purpose:"showcase",mood:["personal","creative"],widgets:["gallery","project highlights"],layout:["editorial"]},
    {id:"travel",terms:["travel","tourism","destination","travel guide","island guide","explore islands"],domain:"travel",purpose:"discovery",mood:["adventurous","welcoming"],widgets:["destination explorer","map","travel tips"],layout:["editorial","image-led"]},
    {id:"island",terms:["island","islands","archipelago","beach","coast"],domain:"geography",purpose:"discovery",mood:["relaxed","adventurous"],widgets:["destination cards","map"],layout:["image-led"]},
    {id:"coral_reef",terms:["coral reef","coral reefs","reef ecosystem","reef expedition","underwater reef","underwater exploration","coral garden","reef"],domain:"marine",purpose:"discovery",mood:["immersive","curious","vibrant"],widgets:["reef zones","marine species explorer","underwater gallery","conservation guide"],layout:["immersive underwater","expedition"]},
    {id:"underwater",terms:["underwater","beneath the sea","ocean depths","submerged","under the sea"],domain:"marine",purpose:"exploration",mood:["immersive","calm","adventurous"],widgets:["underwater scenes","marine species explorer"],layout:["immersive underwater"]},
    {id:"marine_biology",terms:["marine biology","marine research","ocean science","marine science"],domain:"science",purpose:"research",mood:["curious","trustworthy"],widgets:["species index","research articles","field notes"],layout:["scientific","sidebar-index"]},
    {id:"biology",terms:["biology","biodiversity","ecosystem","wildlife","conservation"],domain:"science",purpose:"education",mood:["curious","informative"],widgets:["encyclopedia","filters","articles"],layout:["reference"]},
    {id:"species",terms:["species","sea creatures","marine life","animals","plants"],domain:"life_science",purpose:"reference",mood:["informative","curious"],widgets:["searchable catalog","species profiles"],layout:["sidebar-index"]},
    {id:"christmas",terms:["christmas","xmas","noel","christmas greeting","holiday greeting"],domain:"celebration",purpose:"celebration",mood:["festive","warm"],widgets:["greeting card","photo gallery","snowfall"],layout:["single-stage","story"]},
    {id:"bakery",terms:["bakery","bakeries","patisserie","pastry shop","baked goods"],domain:"food",purpose:"commerce",mood:["warm","inviting"],widgets:["menu","food gallery","opening hours"],layout:["editorial","menu-led"]},
    {id:"restaurant",terms:["restaurant","cafe","coffee shop","bistro","food truck"],domain:"food",purpose:"commerce",mood:["welcoming","appetizing"],widgets:["menu","location","hours"],layout:["menu-led"]},
    {id:"shop",terms:["shop","store","ecommerce","e-commerce","online store","products"],domain:"commerce",purpose:"commerce",mood:["clear","confident"],widgets:["product catalog","filters","cart"],layout:["product-grid"]},
    {id:"education",terms:["school","academy","course","lesson","tutorial","learning"],domain:"education",purpose:"learning",mood:["clear","encouraging"],widgets:["lessons","resources","progress"],layout:["learning-path"]},
    {id:"museum",terms:["museum","exhibition","artifacts","gallery collection"],domain:"culture",purpose:"discovery",mood:["curious","immersive"],widgets:["exhibitions","artifacts","timeline"],layout:["exhibition"]},
    {id:"blog",terms:["blog","journal","magazine","articles","publication"],domain:"editorial",purpose:"publishing",mood:["editorial","readable"],widgets:["article feed","categories","search"],layout:["reading"]},
    {id:"community",terms:["community","nonprofit","charity","club","volunteers"],domain:"community",purpose:"participation",mood:["welcoming","collective"],widgets:["events","projects","participation"],layout:["community-hub"]},
    {id:"research",terms:["research center","research institute","laboratory","laboratory","science center"],domain:"science",purpose:"research",mood:["credible","curious"],widgets:["research projects","publications","team"],layout:["scientific"]},
    {id:"game",terms:["game","gameplay","playable game","video game","arcade","simulator"],domain:"game",purpose:"play",mood:["engaging"],widgets:["objectives","controls","progression"],layout:["game-world"]},
    {id:"robot",terms:["robot","toy robot","android"],domain:"character",purpose:"character_play",mood:["curious"],widgets:["character controller","interactions"],layout:["world-space"]},
    {id:"bird",terms:["bird","birds","seagull","seagulls","gull","gulls","eagle","eagles","parrot","parrots"],domain:"character",purpose:"character_play",mood:["free","curious"],widgets:["flight controller","landmarks"],layout:["world-space"]},
    {id:"delivery",terms:["delivery","deliver","mail carrier","deliver letters","deliver packages"],domain:"activity",purpose:"task_game",mood:["purposeful"],widgets:["pickup","recipient","route objectives"],layout:["world-space"]},
    {id:"exploration",terms:["explore","exploring","exploration","discover","discovering","wander","venturing"],domain:"activity",purpose:"discovery",mood:["curious","adventurous"],widgets:["landmarks","discoveries","journal"],layout:["world-space"]}
  ];

  const RELATIONS = {
    photography: {portfolio:0.65}, portfolio: {photography:0.65},
    travel: {island:0.75}, island: {travel:0.7},
    coral_reef: {underwater:0.9,marine_biology:0.9,biology:0.65,species:0.8},
    underwater: {coral_reef:0.9,marine_biology:0.65},
    marine_biology: {biology:0.8,species:0.9,coral_reef:0.75}, biology: {species:0.75,marine_biology:0.55},
    species: {marine_biology:0.8,biology:0.65},
    robot: {exploration:0.45}, bird: {exploration:0.35}, delivery: {exploration:0.35}
  };

  const FEATURE_RULES = [
    ["gallery",/\b(gallery|photo gallery|image gallery|photographs|photos)\b/],
    ["search",/\b(search|find|look up)\b/],
    ["filters",/\b(filter|filterable|categories|sort)\b/],
    ["map",/\b(map|mapped|locations|where to find)\b/],
    ["menu",/\b(menu|food menu|drinks menu)\b/],
    ["encyclopedia",/\b(encyclopedia|species guide|field guide|species catalog|species database)\b/],
    ["timeline",/\b(timeline|chronology|history)\b/],
    ["booking",/\b(book|booking|reservation|appointment)\b/],
    ["contact",/\b(contact|email us|message us|get in touch)\b/],
    ["articles",/\b(articles|stories|research papers|publications|blog posts)\b/],
    ["interactive",/\b(interactive|interact|explore|clickable)\b/],
    ["progression",/\b(upgrade|progression|levels|unlock|level up)\b/],
    ["travel_tips",/\b(travel tips|travel advice|visitor tips|travel information|things to know before visiting)\b/]
  ];

  const STOP = new Set(("a an the and or but for to of in on at with by from into around through over under is are be create build make design generate me my our your this that website web site webpage page homepage landing guide center platform system game playable experience interactive beautiful amazing").split(" "));
  const clean = value => String(value || "").normalize("NFKC").toLowerCase().replace(/[’']/g,"'").replace(/[^a-z0-9'\s-]/g," ").replace(/\s+/g," ").trim();
  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const unique = values => [...new Set(values)];

  function scoreConcepts(text) {
    const direct = new Map();
    for (const concept of CONCEPTS) {
      let score = 0;
      const matched = [];
      for (const term of concept.terms) {
        const phrase = clean(term);
        if (phrase && (" " + text + " ").includes(" " + phrase + " ")) {
          score += phrase.includes(" ") ? 3 : 1;
          matched.push(term);
        }
      }
      if (score) direct.set(concept.id,{concept,score,matched,direct:true});
    }
    // One-hop spreading activation adds related concepts without outranking direct matches.
    const activated = new Map(direct);
    for (const [id, hit] of direct) {
      for (const [relatedId, weight] of Object.entries(RELATIONS[id] || {})) {
        const related = CONCEPTS.find(x => x.id === relatedId);
        if (!related) continue;
        const propagated = hit.score * weight;
        const existing = activated.get(relatedId);
        if (!existing || propagated > existing.score) {
          activated.set(relatedId,{concept:related,score:propagated,matched:[],direct:false,activatedBy:id});
        }
      }
    }
    return [...activated.values()].sort((a,b) => b.score-a.score);
  }

  function inferModality(text, ranked) {
    const gameExplicit = /\b(game|gameplay|playable|video game|arcade|platformer|simulator|simulation)\b/.test(text);
    const siteExplicit = /\b(website|web site|webpage|web page|homepage|landing page|online site|travel guide|portfolio|encyclopedia|research center)\b/.test(text);
    const gameSignals = /\b(player|character|move around|walk around|run around|jump|dodge|collect|deliver|survive|quest|level|boss|enemy|venturing|exploring|wandering)\b/.test(text);
    const siteSignals = /\b(menu|gallery|homepage|visitors|customers|articles|opening hours|about us|destinations|species profiles)\b/.test(text);
    if (gameExplicit && siteExplicit) return "hybrid";
    if (gameExplicit) return "game";
    if (siteExplicit || siteSignals) return "website";
    if (gameSignals && ranked.some(x => ["robot","bird","delivery","exploration"].includes(x.concept.id))) return "game_candidate";
    return "undetermined";
  }

  function extractSubject(text, ranked) {
    const patterns = [
      /\b(?:for|about|dedicated to|focused on|covering)\s+(?:a|an|the)?\s*([^,.!?]+?)(?=\s+(?:with|including|featuring|that has|that includes|for kids|for students|for beginners|for travelers|use|make it|keep it|styled|style|using)\b|$)/,
      /\b(?:website|guide|center|platform|game)\s+(?:for|about|on)\s+([^,.!?]+)/,
      /\b(?:exploring|about|featuring)\s+([^,.!?]+)/
    ];
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match && match[1]) return match[1].trim().slice(0,100);
    }
    const top = ranked[0]?.concept;
    if (top) return top.id.replace(/_/g," ");
    return text.split(" ").filter(w => !STOP.has(w)).slice(0,6).join(" ");
  }


  const LOCATION_ALIASES = [{"name":"Afghanistan","terms":["afghanistan"]},{"name":"Albania","terms":["albania"]},{"name":"Algeria","terms":["algeria"]},{"name":"Andorra","terms":["andorra"]},{"name":"Angola","terms":["angola"]},{"name":"Antigua and Barbuda","terms":["antigua and barbuda"]},{"name":"Argentina","terms":["argentina"]},{"name":"Armenia","terms":["armenia"]},{"name":"Austria","terms":["austria"]},{"name":"Azerbaijan","terms":["azerbaijan"]},{"name":"Bahamas","terms":["bahamas"]},{"name":"Bahrain","terms":["bahrain"]},{"name":"Bangladesh","terms":["bangladesh"]},{"name":"Barbados","terms":["barbados"]},{"name":"Belarus","terms":["belarus"]},{"name":"Belgium","terms":["belgium"]},{"name":"Belize","terms":["belize"]},{"name":"Benin","terms":["benin"]},{"name":"Bhutan","terms":["bhutan"]},{"name":"Bolivia","terms":["bolivia"]},{"name":"Bosnia and Herzegovina","terms":["bosnia and herzegovina"]},{"name":"Botswana","terms":["botswana"]},{"name":"Brazil","terms":["brazil"]},{"name":"Brunei","terms":["brunei"]},{"name":"Bulgaria","terms":["bulgaria"]},{"name":"Burkina Faso","terms":["burkina faso"]},{"name":"Burundi","terms":["burundi"]},{"name":"Cabo Verde","terms":["cabo verde","cape verde"]},{"name":"Cambodia","terms":["cambodia"]},{"name":"Cameroon","terms":["cameroon"]},{"name":"Canada","terms":["canada"]},{"name":"Central African Republic","terms":["central african republic"]},{"name":"Chad","terms":["chad"]},{"name":"Chile","terms":["chile"]},{"name":"China","terms":["china"]},{"name":"Colombia","terms":["colombia"]},{"name":"Comoros","terms":["comoros"]},{"name":"Congo","terms":["congo","republic of the congo"]},{"name":"Costa Rica","terms":["costa rica"]},{"name":"Ivory Coast","terms":["ivory coast","ivory coast"]},{"name":"Croatia","terms":["croatia"]},{"name":"Cuba","terms":["cuba"]},{"name":"Cyprus","terms":["cyprus"]},{"name":"Czechia","terms":["czechia","czech republic"]},{"name":"Democratic Republic of the Congo","terms":["democratic republic of the congo","dr congo"]},{"name":"Denmark","terms":["denmark"]},{"name":"Djibouti","terms":["djibouti"]},{"name":"Dominica","terms":["dominica"]},{"name":"Dominican Republic","terms":["dominican republic"]},{"name":"Ecuador","terms":["ecuador"]},{"name":"Egypt","terms":["egypt"]},{"name":"El Salvador","terms":["el salvador"]},{"name":"Equatorial Guinea","terms":["equatorial guinea"]},{"name":"Eritrea","terms":["eritrea"]},{"name":"Estonia","terms":["estonia"]},{"name":"Eswatini","terms":["eswatini","swaziland"]},{"name":"Ethiopia","terms":["ethiopia"]},{"name":"Fiji","terms":["fiji"]},{"name":"Finland","terms":["finland"]},{"name":"France","terms":["france"]},{"name":"Gabon","terms":["gabon"]},{"name":"Gambia","terms":["gambia"]},{"name":"Georgia","terms":["georgia"]},{"name":"Germany","terms":["germany"]},{"name":"Ghana","terms":["ghana"]},{"name":"Greece","terms":["greece"]},{"name":"Grenada","terms":["grenada"]},{"name":"Guatemala","terms":["guatemala"]},{"name":"Guinea","terms":["guinea"]},{"name":"Guinea-Bissau","terms":["guinea-bissau"]},{"name":"Guyana","terms":["guyana"]},{"name":"Haiti","terms":["haiti"]},{"name":"Honduras","terms":["honduras"]},{"name":"Hungary","terms":["hungary"]},{"name":"Iceland","terms":["iceland"]},{"name":"India","terms":["india"]},{"name":"Indonesia","terms":["indonesia"]},{"name":"Iran","terms":["iran"]},{"name":"Iraq","terms":["iraq"]},{"name":"Ireland","terms":["ireland"]},{"name":"Israel","terms":["israel"]},{"name":"Italy","terms":["italy"]},{"name":"Jamaica","terms":["jamaica"]},{"name":"Japan","terms":["japan"]},{"name":"Jordan","terms":["jordan"]},{"name":"Kazakhstan","terms":["kazakhstan"]},{"name":"Kenya","terms":["kenya"]},{"name":"Kiribati","terms":["kiribati"]},{"name":"Kuwait","terms":["kuwait"]},{"name":"Kyrgyzstan","terms":["kyrgyzstan"]},{"name":"Laos","terms":["laos"]},{"name":"Latvia","terms":["latvia"]},{"name":"Lebanon","terms":["lebanon"]},{"name":"Lesotho","terms":["lesotho"]},{"name":"Liberia","terms":["liberia"]},{"name":"Libya","terms":["libya"]},{"name":"Liechtenstein","terms":["liechtenstein"]},{"name":"Lithuania","terms":["lithuania"]},{"name":"Luxembourg","terms":["luxembourg"]},{"name":"Madagascar","terms":["madagascar"]},{"name":"Malawi","terms":["malawi"]},{"name":"Malaysia","terms":["malaysia"]},{"name":"Maldives","terms":["maldives"]},{"name":"Mali","terms":["mali"]},{"name":"Malta","terms":["malta"]},{"name":"Marshall Islands","terms":["marshall islands"]},{"name":"Mauritania","terms":["mauritania"]},{"name":"Mauritius","terms":["mauritius"]},{"name":"Mexico","terms":["mexico"]},{"name":"Micronesia","terms":["micronesia","federated states of micronesia"]},{"name":"Moldova","terms":["moldova"]},{"name":"Monaco","terms":["monaco"]},{"name":"Mongolia","terms":["mongolia"]},{"name":"Montenegro","terms":["montenegro"]},{"name":"Morocco","terms":["morocco"]},{"name":"Mozambique","terms":["mozambique"]},{"name":"Myanmar","terms":["myanmar","burma"]},{"name":"Namibia","terms":["namibia"]},{"name":"Nauru","terms":["nauru"]},{"name":"Nepal","terms":["nepal"]},{"name":"Netherlands","terms":["netherlands"]},{"name":"New Zealand","terms":["new zealand"]},{"name":"Nicaragua","terms":["nicaragua"]},{"name":"Niger","terms":["niger"]},{"name":"Nigeria","terms":["nigeria"]},{"name":"North Korea","terms":["north korea"]},{"name":"North Macedonia","terms":["north macedonia"]},{"name":"Norway","terms":["norway"]},{"name":"Oman","terms":["oman"]},{"name":"Pakistan","terms":["pakistan"]},{"name":"Palau","terms":["palau"]},{"name":"Palestine","terms":["palestine","state of palestine"]},{"name":"Panama","terms":["panama"]},{"name":"Papua New Guinea","terms":["papua new guinea"]},{"name":"Paraguay","terms":["paraguay"]},{"name":"Peru","terms":["peru"]},{"name":"Philippines","terms":["philippines"]},{"name":"Poland","terms":["poland"]},{"name":"Portugal","terms":["portugal"]},{"name":"Qatar","terms":["qatar"]},{"name":"Romania","terms":["romania"]},{"name":"Russia","terms":["russia","russian federation"]},{"name":"Rwanda","terms":["rwanda"]},{"name":"Saint Kitts and Nevis","terms":["saint kitts and nevis"]},{"name":"Saint Lucia","terms":["saint lucia"]},{"name":"Saint Vincent and the Grenadines","terms":["saint vincent and the grenadines"]},{"name":"Samoa","terms":["samoa"]},{"name":"San Marino","terms":["san marino"]},{"name":"Sao Tome and Principe","terms":["sao tome and principe"]},{"name":"Saudi Arabia","terms":["saudi arabia"]},{"name":"Senegal","terms":["senegal"]},{"name":"Serbia","terms":["serbia"]},{"name":"Seychelles","terms":["seychelles"]},{"name":"Sierra Leone","terms":["sierra leone"]},{"name":"Singapore","terms":["singapore"]},{"name":"Slovakia","terms":["slovakia"]},{"name":"Slovenia","terms":["slovenia"]},{"name":"Solomon Islands","terms":["solomon islands"]},{"name":"Somalia","terms":["somalia"]},{"name":"South Africa","terms":["south africa"]},{"name":"South Korea","terms":["south korea","korea"]},{"name":"South Sudan","terms":["south sudan"]},{"name":"Spain","terms":["spain"]},{"name":"Sri Lanka","terms":["sri lanka"]},{"name":"Sudan","terms":["sudan"]},{"name":"Suriname","terms":["suriname"]},{"name":"Sweden","terms":["sweden"]},{"name":"Switzerland","terms":["switzerland"]},{"name":"Syria","terms":["syria"]},{"name":"Taiwan","terms":["taiwan"]},{"name":"Tajikistan","terms":["tajikistan"]},{"name":"Tanzania","terms":["tanzania"]},{"name":"Thailand","terms":["thailand"]},{"name":"Timor-Leste","terms":["timor-leste"]},{"name":"Togo","terms":["togo"]},{"name":"Tonga","terms":["tonga"]},{"name":"Trinidad and Tobago","terms":["trinidad and tobago"]},{"name":"Tunisia","terms":["tunisia"]},{"name":"Turkey","terms":["turkey","türkiye"]},{"name":"Turkmenistan","terms":["turkmenistan"]},{"name":"Tuvalu","terms":["tuvalu"]},{"name":"Uganda","terms":["uganda"]},{"name":"Ukraine","terms":["ukraine"]},{"name":"United Arab Emirates","terms":["united arab emirates"]},{"name":"United Kingdom","terms":["united kingdom","uk"]},{"name":"United States","terms":["united states","usa"]},{"name":"Uruguay","terms":["uruguay"]},{"name":"Uzbekistan","terms":["uzbekistan"]},{"name":"Vanuatu","terms":["vanuatu"]},{"name":"Vatican City","terms":["vatican city"]},{"name":"Venezuela","terms":["venezuela"]},{"name":"Vietnam","terms":["vietnam","viet nam"]},{"name":"Yemen","terms":["yemen"]},{"name":"Zambia","terms":["zambia"]},{"name":"Zimbabwe","terms":["zimbabwe"]}];
  const REEF_LOCATIONS = [
    {name:"Great Barrier Reef",country:"Australia",terms:["great barrier reef"]},
    {name:"Tubbataha Reefs Natural Park",country:"Philippines",terms:["tubbataha","tubbataha reefs"]},
    {name:"Apo Reef",country:"Philippines",terms:["apo reef"]},
    {name:"Raja Ampat",country:"Indonesia",terms:["raja ampat"]},
    {name:"Belize Barrier Reef",country:"Belize",terms:["belize barrier reef"]},
    {name:"Red Sea",country:null,terms:["red sea"]}
  ];
  function extractLocation(prompt) {
    const text = clean(prompt);
    for (const place of REEF_LOCATIONS) {
      if (place.terms.some(term => (" " + text + " ").includes(" " + clean(term) + " "))) {
        return {name:place.name,country:place.country,kind:place.country ? "named-reef" : "region",explicit:true};
      }
    }
    for (const country of LOCATION_ALIASES) {
      if (country.terms.some(term => (" " + text + " ").includes(" " + clean(term) + " "))) {
        return {name:country.name,country:country.name,kind:"country",explicit:true};
      }
    }
    return null;
  }


  function extractAudience(text) {
    const rules = [
      ["children", /\b(for kids|for children|for young learners|children)\b/],
      ["students", /\b(for students|for learners|student(?:s)?|school project)\b/],
      ["travelers", /\b(for travelers|for tourists|tourists|visitors|travelers)\b/],
      ["professionals", /\b(for professionals|professional audience|experts)\b/],
      ["beginners", /\b(for beginners|beginner friendly|new to)\b/]
    ];
    return rules.filter(([,re])=>re.test(text)).map(([name])=>name);
  }

  function extractMood(text) {
    const rules = [
      ["adventurous", /\b(adventurous|adventure|exciting|thrilling|exploration)\b/],
      ["calm", /\b(calm|peaceful|serene|relaxing|tranquil)\b/],
      ["playful", /\b(playful|fun|whimsical|silly|cheerful)\b/],
      ["elegant", /\b(elegant|luxury|luxurious|sophisticated|premium)\b/],
      ["minimal", /\b(minimal|minimalist|simple|clean|uncluttered)\b/],
      ["nostalgic", /\b(vintage|retro|nostalgic|old fashioned)\b/],
      ["mysterious", /\b(mysterious|mystery|enigmatic|secret)\b/],
      ["welcoming", /\b(welcoming|friendly|warm|inviting)\b/],
      ["educational", /\b(educational|informative|learning|research)\b/],
      ["cinematic", /\b(cinematic|immersive|story driven|storytelling)\b/]
    ];
    return rules.filter(([,re])=>re.test(text)).map(([name])=>name);
  }

  function extractVisualDirection(text) {
    const rules = [
      ["tropical", /\b(tropical|island|beach|coastal|ocean inspired)\b/],
      ["dark", /\b(dark theme|dark mode|dark colors|black background)\b/],
      ["bright", /\b(bright|vibrant|colorful|colourful|bold colors)\b/],
      ["pastel", /\b(pastel|soft colors|soft colours)\b/],
      ["nature", /\b(nature inspired|botanical|organic|earthy|forest colors)\b/],
      ["futuristic", /\b(futuristic|sci fi|cyberpunk|high tech)\b/],
      ["editorial", /\b(editorial|magazine style|travel magazine)\b/],
      ["scrapbook", /\b(scrapbook|collage|journal style|travel journal)\b/],
      ["3d", /\b(3d|three dimensional|three d)\b/]
    ];
    return rules.filter(([,re])=>re.test(text)).map(([name])=>name);
  }

  function extractSubjectPhrase(text, ranked, location) {
    const locationTerms = LOCATION_ALIASES.flatMap(x=>x.terms).sort((a,b)=>b.length-a.length);
    let candidate = "";
    const patterns = [
      /\b(?:website|web site|webpage|web page|guide|site|page|experience|platform)\s+(?:about|on|for|covering|dedicated to)\s+(.+?)(?=\s+(?:with|including|featuring|that has|that includes|for kids|for students|for beginners|for travelers|use|make it|keep it|styled|style|using)\b|$)/,
      /\b(?:about|focused on|dedicated to|covering)\s+(.+?)(?=\s+(?:with|including|featuring|that has|that includes|for kids|for students|for beginners|for travelers|use|make it|keep it|styled|style|using)\b|$)/,
      /\b(?:for|about)\s+(?:exploring|discovering|learning about)\s+(.+?)(?=\s+(?:with|including|featuring|for beginners|for kids|use|make it|keep it|styled|style|using)\b|$)/
    ];
    for (const re of patterns) {
      const match = text.match(re);
      if (match && match[1]) { candidate = match[1]; break; }
    }
    if (!candidate) {
      const top = ranked.find(x=>x.direct)?.concept || ranked[0]?.concept;
      candidate = top ? top.id.replace(/_/g," ") : "";
    }
    candidate = candidate
      .replace(/^(?:a|an|the)\s+/,"")
      .replace(/^(?:(?:interactive|beautiful|amazing|informative|comprehensive|complete| fun|modern|simple|online)\s+)+/,"")
      .replace(/^(?:exploring|discovering|learning about|looking at)\s+/,"")
      .replace(/\s+/g," ").trim();
    for (const term of locationTerms) {
      candidate = candidate.replace(" in " + term,"").replace(" in the " + term,"")
        .replace(" around " + term,"").replace(" around the " + term,"")
        .replace(" across " + term,"").replace(" across the " + term,"");
    }
    candidate = candidate.replace(/\s+/g," ").trim();
    if (location && candidate.toLowerCase() === location.name.toLowerCase()) {
      const top = ranked.find(x=>x.direct)?.concept;
      candidate = top ? top.id.replace(/_/g," ") : candidate;
    }
    return candidate.slice(0,100);
  }

  function extractConstraints(text) {
    const constraints = [];
    const patterns = [
      [/\bwithout\s+(?:a\s+)?map\b/,"exclude map"],
      [/\bwithout\s+(?:a\s+)?gallery\b/,"exclude gallery"],
      [/\bno\s+animations?\b/,"no animation"],
      [/\bno\s+external\s+(?:images|assets|libraries)\b/,"no external assets"],
      [/\bno\s+(?:login|sign ?up|account)\b/,"no account system"],
      [/\bdo not use\s+([^,.!?]+)/,"do not use: $1"],
      [/\bdon't use\s+([^,.!?]+)/,"do not use: $1"],
      [/\bavoid\s+([^,.!?]+)/,"avoid: $1"],
      [/\bkeep it\s+(simple|lightweight|minimal|short)\b/,"keep it $1"]
    ];
    for (const [re,label] of patterns) {
      const m=text.match(re);
      if(m) constraints.push(label.includes("$1") ? label.replace("$1",m[1].trim()) : label);
    }
    return [...new Set(constraints)];
  }

  function buildBlueprint(prompt, text, ranked, modality, location, features) {
    const moods=extractMood(text);
    const visualDirection=extractVisualDirection(text);
    const audience=extractAudience(text);
    const constraints=extractConstraints(text);
    const subject=extractSubjectPhrase(text,ranked,location);
    const primaryConcept=ranked.find(x=>x.direct)?.concept?.id || ranked[0]?.concept?.id || "general";
    const requestedOutput = modality==="game" || modality==="game_candidate" ? "playable game" :
      modality==="hybrid" ? "hybrid website and game" :
      modality==="website" ? "website" : "undetermined";
    return {
      intent: /\b(create|build|make|design|generate|develop|code)\b/.test(text) ? "creation" : "unspecified",
      outputType: requestedOutput,
      primaryConcept,
      subject,
      location: location ? {name:location.name,kind:location.kind,explicit:true} : null,
      audience,
      mood: moods,
      visualDirection,
      requestedFeatures: features,
      constraints,
      contentNeeds: unique([
        ...(features.includes("gallery") ? ["relevant photographs"] : []),
        ...(features.includes("map") ? ["location information"] : []),
        ...(features.includes("contact") ? ["contact information"] : []),
        ...(features.includes("articles") ? ["written articles"] : [])
      ]),
      preserveExplicitDetails: true
    };
  }

  function interpret(prompt) {
    const text = clean(prompt);
    const ranked = scoreConcepts(text);
    const modality = inferModality(text, ranked);
    const features = FEATURE_RULES.filter(([name,re]) => {
      if (!re.test(text)) return false;
      const terms = {gallery:["gallery"],map:["map"],contact:["contact"],search:["search"],filters:["filters"],menu:["menu"],encyclopedia:["encyclopedia"],timeline:["timeline"],booking:["booking"],articles:["articles"],interactive:["interactive"],progression:["progression"],travel_tips:["travel tips","travel advice"]};
      const words = terms[name] || [name.replace(/_/g," ")];
      const excluded = words.some(word => ["without "+word,"without a "+word,"no "+word,"exclude "+word,"avoid "+word,"do not include "+word,"don't include "+word].some(cue => text.includes(cue)));
      return !excluded;
    }).map(([name]) => name);
    const top = ranked.slice(0,5);
    const domains = unique(top.map(x=>x.concept.domain));
    const purposes = unique(top.map(x=>x.concept.purpose));
    const moods = unique(top.flatMap(x=>x.concept.mood)).slice(0,6);
    const impliedWidgets = unique(top.flatMap(x=>x.concept.widgets)).slice(0,12);
    const layouts = unique(top.flatMap(x=>x.concept.layout)).slice(0,6);
    const inferred = impliedWidgets.filter(x => !features.includes(x));
    const dimension = /\b(3d|three dimensional|first person|immersive 3d|vr)\b/.test(text) ? "3D" :
      /\b(2d|two dimensional|top down|side scroller|side scrolling)\b/.test(text) ? "2D" : "2D-default";
    const negations = [...text.matchAll(/\b(no|without|exclude|avoid|don't|do not)\s+([a-z ]{1,35})/g)].map(m=>({cue:m[1],target:m[2].trim()}));
    const confidence = ranked.length ? Math.min(0.98, 0.35 + ranked[0].score*0.12 + (ranked.length>1?0.08:0)) : 0.2;
    const location = extractLocation(prompt);
    const blueprint = buildBlueprint(prompt, text, ranked, modality, location, features);
    return {
      version: VERSION,
      originalPrompt: String(prompt || ""),
      normalizedPrompt: text,
      location,
      modality,
      subject: blueprint.subject,
      blueprint,
      concepts: top.map(x=>({id:x.concept.id,score:x.score,matchedTerms:x.matched})),
      domains,
      purposes,
      moods,
      requestedFeatures: features,
      inferredFeatures: inferred,
      candidateLayouts: layouts,
      dimension,
      negations,
      confidence: Number(confidence.toFixed(2)),
      needsClarification: !ranked.length || modality==="undetermined"
    };
  }

  function explain(plan) {
    const reasons = [];
    if (plan.concepts.length) reasons.push("Recognized concepts: " + plan.concepts.map(x=>x.id.replace(/_/g," ")).join(", "));
    reasons.push("Modality: " + plan.modality);
    if (plan.location) reasons.push("Explicit location: " + plan.location.name);
    if (plan.blueprint?.subject) reasons.push("Subject: " + plan.blueprint.subject);
    if (plan.blueprint?.mood?.length) reasons.push("Mood: " + plan.blueprint.mood.join(", "));
    if (plan.blueprint?.audience?.length) reasons.push("Audience: " + plan.blueprint.audience.join(", "));
    if (plan.requestedFeatures.length) reasons.push("Explicit features: " + plan.requestedFeatures.join(", "));
    if (plan.inferredFeatures.length) reasons.push("Possible inferred features: " + plan.inferredFeatures.join(", "));
    if (plan.negations.length) reasons.push("Possible exclusions detected: " + plan.negations.map(x=>x.target).join(", "));
    return reasons;
  }

  function renderInspector(plan) {
    const target = document.querySelector("#experience-understanding");
    if (!target) return;
    const concepts = plan.concepts.length
      ? plan.concepts.map(x=>'<span class="experience-chip">'+escapeHTML(x.id.replace(/_/g," "))+'</span>').join("")
      : '<span class="experience-muted">No strong concept match yet.</span>';
    const requested = plan.requestedFeatures.length
      ? plan.requestedFeatures.map(x=>'<span class="experience-chip">'+escapeHTML(x)+'</span>').join("")
      : '<span class="experience-muted">No explicit features detected.</span>';
    const inferred = plan.inferredFeatures.length
      ? plan.inferredFeatures.slice(0,8).map(x=>'<span class="experience-chip inferred">'+escapeHTML(x)+'</span>').join("")
      : '<span class="experience-muted">No inferred features yet.</span>';
    target.innerHTML =
      '<div class="experience-inspector-head"><strong>What AeroHost understood</strong><span>Brain v'+VERSION+'</span></div>'+
      '<div class="experience-inspector-grid">'+
      '<div><small>OUTPUT TYPE</small><strong>'+escapeHTML(plan.modality.replace(/_/g," "))+'</strong></div>'+
      '<div><small>SUBJECT</small><strong>'+escapeHTML(plan.subject || "Not identified")+'</strong></div>'+
      '<div><small>PURPOSE</small><strong>'+escapeHTML(plan.purposes[0] || "Not identified")+'</strong></div>'+
      '<div><small>CONFIDENCE</small><strong>'+Math.round(plan.confidence*100)+'%</strong></div></div>'+
      '<div class="experience-inspector-group"><small>LOCATION KEYWORD</small><div class="experience-chip-row">'+(plan.location ? '<span class="experience-chip">'+escapeHTML(plan.location.name)+'</span>' : '<span class="experience-muted">No country or named location specified.</span>')+'</div></div>'+
      '<div class="experience-inspector-group"><small>MOOD & AUDIENCE</small><div class="experience-chip-row">'+(plan.blueprint.mood.length ? plan.blueprint.mood.map(x=>'<span class="experience-chip">'+escapeHTML(x)+'</span>').join("") : '<span class="experience-muted">No mood specified.</span>')+(plan.blueprint.audience.length ? plan.blueprint.audience.map(x=>'<span class="experience-chip">'+escapeHTML(x)+'</span>').join("") : '')+'</div></div>'+
      '<div class="experience-inspector-group"><small>RECOGNIZED CONCEPTS</small><div class="experience-chip-row">'+concepts+'</div></div>'+
      '<div class="experience-inspector-group"><small>REQUESTED FEATURES</small><div class="experience-chip-row">'+requested+'</div></div>'+
      '<div class="experience-inspector-group"><small>INFERRED POSSIBILITIES</small><div class="experience-chip-row">'+inferred+'</div></div>';
  }

  function selfTest() {
    const cases = [
      ["Create a photography portfolio with an image gallery","website","photography"],
      ["Create an interactive travel guide about beautiful islands in the Philippines with a map, gallery and contact page","website","travel"],
      ["Build a travel guide for exploring beautiful islands in the Philippines","website","travel"],
      ["Create a marine biology research center with an interactive species encyclopedia","website","marine_biology"],
      ["Create an interactive coral reef exploration website","website","coral_reef"],
      ["Create a Christmas greeting website with a photo gallery","website","christmas"],
      ["I am a toy robot venturing around a kid's messy room","game_candidate","robot"],
      ["Make a playable game about a seagull delivering letters","game","bird"]
    ];
    return cases.map(([prompt,modality,concept]) => {
      const result=interpret(prompt);
      return {prompt,expected:{modality,concept},actual:{modality:result.modality,concept:result.concepts[0]?.id || null},
        pass:(result.modality===modality && result.concepts.some(x=>x.id===concept))};
    });
  }

  const api = Object.freeze({version:VERSION,interpret,extractLocation,explain,selfTest,concepts:CONCEPTS.map(x=>x.id)});
  window.AeroHostExperienceBrain = api;

  function attach() {
    const input = document.querySelector("#ai-prompt");
    if (!input) return;
    const update = () => renderInspector(interpret(input.value));
    input.addEventListener("input", update);
    if (input.value.trim()) update();
  }
  if (document.readyState==="loading") document.addEventListener("DOMContentLoaded",attach,{once:true});
  else attach();
})();