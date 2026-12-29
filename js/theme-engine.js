(() => {
  "use strict";
  // AeroHost Theme Engine: deterministic subject-aware visual identity.
  const palettes = {
    ocean:{name:"Ocean",ink:"#07364b",muted:"#477889",accent:"#007f9f",accent2:"#ff8068",pale:"#c9f2f4",page:"#e8f8fb",line:"#b9e3e9",surface:"#f9feff",background:"linear-gradient(155deg,#b9eaf3 0%,#e8fbff 38%,#c3edf0 72%,#f3fbf7 100%)",font:'Inter,ui-sans-serif,system-ui,sans-serif'},
    bakery:{name:"Warm bakery",ink:"#493329",muted:"#856d60",accent:"#a85e42",accent2:"#d99a55",pale:"#f1dfc8",page:"#fbf3e8",line:"#e8d7c3",surface:"#fffdf8",background:"linear-gradient(145deg,#f6e8d4,#fffaf1 55%,#ead8bf)",font:'Georgia,serif'},
    travel:{name:"Tropical destination",ink:"#25433e",muted:"#718078",accent:"#087f91",accent2:"#e59b62",pale:"#f0e5d2",page:"#fbf7ed",line:"#e7ddca",surface:"#fffefa",background:"linear-gradient(145deg,#e3f2ed,#fffdf5 55%,#f3dfc6)",font:'Inter,ui-sans-serif,system-ui,sans-serif'},
    nature:{name:"Nature",ink:"#294634",muted:"#6d806e",accent:"#477b4e",accent2:"#b28b50",pale:"#e2edda",page:"#f4f7ed",line:"#d7e2d0",surface:"#fffefa",background:"linear-gradient(145deg,#e4efdc,#fffdf4 55%,#e8e5ce)",font:'Georgia,serif'},
    tech:{name:"Modern technology",ink:"#182a42",muted:"#71829a",accent:"#3868c8",accent2:"#28c5c1",pale:"#e1eaff",page:"#f3f6fc",line:"#d9e2f2",surface:"#ffffff",background:"linear-gradient(145deg,#e5edff,#ffffff 58%,#e3f6f5)",font:'Inter,ui-sans-serif,system-ui,sans-serif'},
    space:{name:"Cosmic",ink:"#f2f1ff",muted:"#b3b2d0",accent:"#a99aff",accent2:"#68d9e7",pale:"#252347",page:"#111229",line:"#39375d",surface:"#1b1b38",background:"radial-gradient(circle at 70% 0%,#38315f,#17182f 55%,#0c1020)",font:'Inter,ui-sans-serif,system-ui,sans-serif'},
    floral:{name:"Floral",ink:"#49384a",muted:"#8b7488",accent:"#ad668d",accent2:"#d99a9d",pale:"#f3e4ef",page:"#fff7fb",line:"#ead8e7",surface:"#fffdfd",background:"linear-gradient(145deg,#f7e8f1,#fffafd 55%,#f7e8e2)",font:'Georgia,serif'},
    education:{name:"Learning",ink:"#263d54",muted:"#6d8294",accent:"#347b9b",accent2:"#e6ad54",pale:"#e4f0f5",page:"#f5f8f8",line:"#dce8eb",surface:"#ffffff",background:"linear-gradient(145deg,#e7f2f5,#fff 58%,#f8efd9)",font:'Inter,ui-sans-serif,system-ui,sans-serif'},
    general:{name:"Subject-led",ink:"#263b4a",muted:"#71818b",accent:"#557f8f",accent2:"#d49b69",pale:"#e8eff0",page:"#f6f8f8",line:"#dce5e7",surface:"#ffffff",background:"linear-gradient(145deg,#eaf1f2,#fff 58%,#f2eee7)",font:'Inter,ui-sans-serif,system-ui,sans-serif'}
  };
  function resolve(prompt, context={}) {
    const p=String(prompt||"").toLowerCase();
    const subject=(context.subject||"").toLowerCase();
    // Related concepts may guide content, but must not hijack the visual domain.
    const text=p+" "+subject;
    let key="general";
    if(/coral reef|underwater|ocean|\bseas?\b|sea life|marine|sea creatures|diving|coastal|beach|island waters|waves?/.test(text)) key="ocean";
    else if(/bakery|baker|pastry|patisserie|bread|croissant|cake shop/.test(text)) key="bakery";
    else if(/travel|tourism|destination|island|vacation|adventure journal/.test(text)) key="travel";
    else if(/flower|floral|wedding|bouquet|botanical/.test(text)) key="floral";
    else if(/mountain|mountains|landscape|landscapes|alpine|peaks?|garden|forest|rainforest|jungle|plant|wildlife|nature|animal|animals|bird|birds|eagle|eagles|habitat|conservation|biodiversity|farm|eco/.test(text)) key="nature";
    else if(/space|astronomy|planet|galaxy|cosmos|stars/.test(text)) key="space";
    else if(/technology|tech|software|coding|developer|digital|cyber|computer/.test(text)) key="tech";
    else if(/school|education|learning|course|lesson|study|student/.test(text)) key="education";
    const explicit = [
      ["dark",/\b(dark|night|midnight)\b/],["pastel",/\b(pastel|pink|soft colors|soft colour|cute)\b/],
      ["minimal",/\b(minimal|minimalist|clean and simple)\b/],["vintage",/\b(vintage|retro|nostalgic|old-fashioned|scrapbook)\b/],
      ["rustic",/\b(rustic|farmhouse|handcrafted|artisan)\b/],["luxury",/\b(luxury|luxurious|premium|elegant)\b/],
      ["playful",/\b(playful|fun|whimsical|cheerful)\b/],["bright",/\b(bright|vibrant|colorful|colourful)\b/]
    ].find(x=>x[1].test(p));
    let t={...palettes[key]};
    if(explicit){
      const v=explicit[0];
      if(v==="dark") t={...t,ink:"#f5f4ef",muted:"#c0c0b7",pale:"#292b35",page:"#171922",line:"#41434c",surface:"#242630",background:"linear-gradient(145deg,#292d39,#171922 60%,#11131a)"};
      if(v==="pastel") t={...t,ink:"#55475a",muted:"#8b7d91",pale:"#f5e7f1",page:"#fff8fc",line:"#eadce9",surface:"#fffdfd",background:"linear-gradient(145deg,#f8e8f1,#fffafd 55%,#e9f2fb)"};
      if(v==="minimal") t={...t,ink:"#30383c",muted:"#7a8589",pale:"#eef0ef",page:"#fafafa",line:"#e5e8e7",surface:"#ffffff",background:"#fafafa"};
      if(v==="vintage"||v==="rustic") t={...t,ink:"#49392e",muted:"#867361",pale:"#e9dbc4",page:"#f4ead8",line:"#dfcfb8",surface:"#fff9ed",background:"linear-gradient(145deg,#e9dbc4,#fff8e9 60%,#e7d8c2)",font:'Georgia,serif'};
      if(v==="luxury") t={...t,ink:"#282321",muted:"#83766c",accent:"#92764f",accent2:"#c5a76d",pale:"#eee8dd",page:"#f7f4ee",line:"#e5ded2",surface:"#fffdfa",background:"linear-gradient(145deg,#eee8dd,#fffdfa 60%,#e9e1d4)",font:'Georgia,serif'};
      if(v==="playful"||v==="bright"){if(key==="ocean") t={...t,accent:"#007fa8",accent2:"#ff8068",pale:"#d2f6f8",page:"#eafaff",surface:"#fbffff",background:"linear-gradient(155deg,#aee8f3 0%,#e8fbff 42%,#bcebed 76%,#f2fbf7 100%)"};else t={...t,accent2:"#ed9b55",pale:"#f9e9ce",page:"#fff9ee",surface:"#fffefa",background:"linear-gradient(145deg,#f9e9ce,#fffefa 60%,#e5f2e8)"};}
      t.name += " · "+v;
    }
    return Object.freeze({...t,key,style:explicit?.[0]||"default"});
  }
  window.AeroHostThemeEngine=Object.freeze({version:"1.0.0",resolve,palettes});
})();