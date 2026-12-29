export const AeroHostInteractionEngine = (() => {
  "use strict";

  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  })[ch]);

  function plan(sitePlan) {
    const type = sitePlan.archetypeId || "general";
    const patterns = {
      research: ["habitat","behavior","conservation"],
      education: ["learn","practice","discover"],
      travel: ["places","experiences","planning"],
      restaurant: ["flavors","customize","favorites"],
      portfolio: ["featured","process","collections"],
      community: ["discover","participate","support"],
      event: ["schedule","activities","attend"],
      general: ["discover","explore","learn"]
    };
    const labels = {
      research: ["Explore habitats","Discover behavior","See conservation"],
      education: ["Learn a topic","Try a practice","Discover more"],
      travel: ["Explore places","Choose experiences","Plan a journey"],
      restaurant: ["Browse flavors","Customize a choice","Save a favorite"],
      portfolio: ["Featured work","Behind the scenes","Browse collections"],
      community: ["Discover the cause","Find ways to help","Meet the community"],
      event: ["Explore the program","Find activities","Plan your visit"],
      general: ["Discover the subject","Explore key ideas","Learn something new"]
    };
    return {
      version: "1.0.0",
      type,
      cards: (labels[type] || labels.general).map((label, index) => ({
        id: (patterns[type] || patterns.general)[index],
        label
      }))
    };
  }

  function render(sitePlan) {
    const interactionPlan = sitePlan.interactions || plan(sitePlan);
    const type = interactionPlan.type;
    const descriptions = {
      research: [
        "Explore the environments connected to this subject. Replace this starter text with verified habitat information.",
        "Reveal useful information about how this subject behaves. Add researched observations before publishing.",
        "Discover practical conservation ideas and link to trustworthy organizations or local projects."
      ],
      education: [
        "Choose a topic and add a short lesson, explanation, or learning resource.",
        "Try an activity that helps visitors apply what they have learned.",
        "Reveal additional reading, examples, or a next learning step."
      ],
      travel: [
        "Explore destinations and add real places, photos, and useful visitor information.",
        "Choose the kind of experience you are interested in and add relevant suggestions.",
        "Build a simple travel plan using verified places, travel times, and local information."
      ],
      restaurant: [
        "Browse featured flavors and add your real menu items, ingredients, and descriptions.",
        "Choose options for a product or order. Connect this to a real ordering system only when one is available.",
        "Keep a shortlist of items visitors want to ask about or order."
      ],
      portfolio: [
        "Highlight selected work and provide context about each project.",
        "Reveal the creative process, tools, or story behind a project.",
        "Organize work into collections visitors can browse."
      ],
      community: [
        "Introduce the cause, its goals, and the people it serves.",
        "Show practical ways visitors can participate or volunteer.",
        "Share community stories and verified support information."
      ],
      event: [
        "Reveal program details, speakers, or session information.",
        "Explore activities and explain who they are suitable for.",
        "Provide venue, schedule, and attendance information."
      ],
      general: [
        "Introduce an important part of the subject and provide useful context.",
        "Reveal another topic visitors can explore in more detail.",
        "Provide a useful next step, resource, or related idea."
      ]
    };
    const copy = descriptions[type] || descriptions.general;
    const markup = '<section class="ah-interaction" id="interactive-experience"><div class="ah-interaction-heading"><span class="eyebrow">MAKE YOUR DISCOVERY</span><h2>Choose what to explore</h2><p>Pick a path to reveal more. These panels are editable starter content.</p></div><div class="ah-interaction-grid">' +
      interactionPlan.cards.map((card, index) =>
        '<article class="ah-interaction-card"><span class="ah-interaction-number">0' + (index + 1) + '</span><h3>' + escapeHTML(card.label) + '</h3><p>' + escapeHTML(copy[index]) + '</p><button type="button" class="ah-reveal-button" aria-expanded="false" aria-controls="ah-reveal-' + index + '" data-ah-reveal="' + index + '">Explore <span aria-hidden="true">＋</span></button><div class="ah-reveal-panel" id="ah-reveal-' + index + '" hidden><strong>' + escapeHTML(card.label) + '</strong><p>' + escapeHTML(copy[index]) + '</p></div></article>'
      ).join("") + '</div></section>';

    const css = '.ah-interaction{padding:76px 2% 20px}.ah-interaction-heading{margin-bottom:24px}.ah-interaction-heading h2{font-size:clamp(27px,3vw,38px);letter-spacing:-1px;margin:9px 0}.ah-interaction-heading>p{color:var(--muted);font-size:13px;line-height:1.7}.ah-interaction-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}.ah-interaction-card{padding:23px;border:1px solid var(--line);border-radius:19px;background:var(--surface);box-shadow:0 12px 35px #24485b0c}.ah-interaction-number{font-size:11px;font-weight:800;color:var(--accent);letter-spacing:1px}.ah-interaction-card h3{font-size:18px;margin:17px 0 8px}.ah-interaction-card>p,.ah-reveal-panel p{font-size:12px;line-height:1.7;color:var(--muted)}.ah-reveal-button{display:flex;justify-content:space-between;align-items:center;width:100%;margin-top:17px;padding:12px 14px;border:1px solid var(--line);border-radius:11px;background:var(--pale);color:var(--accent);font:700 12px var(--font);cursor:pointer}.ah-reveal-button:hover{filter:brightness(.97)}.ah-reveal-button:focus-visible{outline:3px solid var(--accent);outline-offset:3px}.ah-reveal-panel{margin-top:12px;padding:14px;border-radius:12px;background:var(--page);border:1px solid var(--line)}.ah-reveal-panel[hidden]{display:none}.ah-reveal-panel strong{font-size:12px}.ah-reveal-panel p{margin-bottom:0}@media(max-width:760px){.ah-interaction-grid{grid-template-columns:1fr 1fr}}@media(max-width:480px){.ah-interaction-grid{grid-template-columns:1fr}}';

    const script = ';(()=>{const root=document.getElementById("interactive-experience");if(!root)return;root.addEventListener("click",event=>{const button=event.target.closest("[data-ah-reveal]");if(!button)return;const panel=document.getElementById("ah-reveal-"+button.dataset.ahReveal);if(!panel)return;const opening=panel.hidden;panel.hidden=!opening;button.setAttribute("aria-expanded",String(opening));button.querySelector("span").textContent=opening?"−":"＋";});})();';
    return { markup, css, script };
  }

  function selfTest() {
    const types = ["research","education","travel","restaurant","portfolio","community","event","general"];
    return types.every(type => {
      const result = plan({archetypeId:type});
      return result.cards.length === 3 && result.cards.every(card => card.id && card.label);
    });
  }

  return { version:"1.0.0", plan, render, selfTest };
})();