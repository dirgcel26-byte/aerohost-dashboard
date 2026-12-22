const MODEL_ID = "MidlightDDK/pocketsql-base-0.5b";
let engine = null;
let generatedFiles = null;
let webllmModule = null;

const $ = (selector) => document.querySelector(selector);
const status = $("#ai-progress");
const generateButton = $("#ai-generate-button");
const saveButton = $("#ai-save-button");
const preview = $("#ai-preview-frame");
const resultLabel = $("#ai-result-label");

function setStatus(message) {
  if (status) status.textContent = message;
}
function safeJsonFromText(text) {
  const cleaned = String(text).trim()
    .replace(/^\`\`\`(?:json)?\s*/i, "")
    .replace(/\`\`\`\s*$/, "");
  try { return JSON.parse(cleaned); } catch {}
  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first >= 0 && last > first) return JSON.parse(cleaned.slice(first, last + 1));
  throw new Error("The model did not return valid website files. Try a shorter, simpler description.");
}
async function loadModel() {
  if (engine) return engine;
  setStatus("Loading the CPU-compatible AI engine…");
  webllmModule ||= await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.0");
  setStatus("Downloading the local AI model (about 310 MB), then preparing it for CPU use…");
  engine = await webllmModule.pipeline("text-generation", MODEL_ID, {
    dtype: "q4",
    progress_callback: (progress) => {
      const file = progress.file || "model files";
      const percent = typeof progress.progress === "number"
        ? " " + Math.round(progress.progress * 100) + "%"
        : "";
      setStatus("Downloading " + file + percent);
    }
  });
  setStatus("CPU model ready on this device.");
  return engine;
}
function makePrompt(description, projectName) {
  return [
    "You are AeroHost AI, an expert beginner-friendly website generator.",
    "Create a polished, responsive, visually attractive small website from the user's description.",
    "Return ONLY valid JSON. No markdown fences and no explanations.",
    'The JSON format must be: {"files":{"index.html":"complete HTML","style.css":"complete CSS","script.js":"complete JavaScript"}}.',
    "Use only these three files. Link style.css and script.js correctly from index.html.",
    "Put all CSS in style.css and all JavaScript in script.js. Use semantic accessible HTML.",
    "Make buttons and navigation interactive when appropriate. Do not use external images or external libraries.",
    "Keep the code compact but complete. Do not include markdown inside file contents.",
    "Project name: " + projectName,
    "Website description: " + description
  ].join("\n\n");
}
async function generateWebsite() {
  const description = $("#ai-prompt").value.trim();
  const name = $("#ai-project-name").value.trim() || "My AI Website";
  if (!description) {
    setStatus("Please describe the website you want to create.");
    $("#ai-prompt").focus();
    return;
  }
  generateButton.disabled = true;
  saveButton.disabled = true;
  generatedFiles = null;
  try {
    const localEngine = await loadModel();
    setStatus("AeroHost AI is designing your website…");
    const response = await localEngine([
      { role: "system", content: "You generate complete website files and follow the required JSON format exactly." },
      { role: "user", content: makePrompt(description, name) }
    ], {
      max_new_tokens: 1500,
      do_sample: true,
      temperature: 0.55,
      return_full_text: false
    });
    const generated = response?.[0]?.generated_text;
    const content = Array.isArray(generated)
      ? (generated[generated.length - 1]?.content || "")
      : String(generated || "");
    const parsed = safeJsonFromText(content);
    if (!parsed.files || typeof parsed.files["index.html"] !== "string" || typeof parsed.files["style.css"] !== "string") {
      throw new Error("The AI response was missing index.html or style.css. Please try generating again with a simpler prompt.");
    }
    generatedFiles = {};
    for (const [path, value] of Object.entries(parsed.files)) {
      if (["index.html", "style.css", "script.js"].includes(path) && typeof value === "string") {
        generatedFiles[path] = value;
      }
    }
    if (!generatedFiles["script.js"]) generatedFiles["script.js"] = "";
    const html = generatedFiles["index.html"]
      .replace(/<script\b[^>]*src=["']script\.js["'][^>]*><\/script>/i, "")
      .replace("</body>", '<script src="script.js"><\/script></body>');
    generatedFiles["index.html"] = html;
    preview.srcdoc = html.replace(/<link\b[^>]*href=["']style\.css["'][^>]*>/i, "<style>" + generatedFiles["style.css"] + "</style>");
    resultLabel.textContent = "Website generated. Preview it, then add it to your projects.";
    saveButton.disabled = false;
    setStatus("Website generated successfully! You can preview it on the right.");
  } catch (error) {
    console.error("AeroHost AI error:", error);
    setStatus(error?.message || "Something went wrong while generating the website.");
  } finally {
    generateButton.disabled = false;
  }
}
generateButton?.addEventListener("click", generateWebsite);
saveButton?.addEventListener("click", () => {
  if (!generatedFiles || !window.AeroHost?.addGeneratedProject) {
    setStatus("Could not connect to the AeroHost project system. Refresh and try again.");
    return;
  }
  const name = $("#ai-project-name").value.trim() || "My AI Website";
  if (window.AeroHost.addGeneratedProject(name, generatedFiles)) {
    saveButton.disabled = true;
    resultLabel.textContent = "Saved to My projects!";
  }
});
