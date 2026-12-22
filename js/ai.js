const MODEL_ID = "Qwen2.5-Coder-0.5B-Instruct-q4f16_1-MLC";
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
  if (!("gpu" in navigator)) {
    throw new Error("This browser does not expose WebGPU. Try an up-to-date desktop version of Chrome or Edge.");
  }
  setStatus("Loading the local AI engine…");
  webllmModule ||= await import("https://esm.run/@mlc-ai/web-llm");
  setStatus("Downloading and preparing the AI model. This may take a while the first time…");
  engine = await webllmModule.CreateMLCEngine(MODEL_ID, {
    initProgressCallback: (progress) => {
      const message = progress.text || "Preparing local model…";
      const percent = typeof progress.progress === "number"
        ? " " + Math.round(progress.progress * 100) + "%"
        : "";
      setStatus(message + percent);
    }
  });
  setStatus("AI model ready on this device.");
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
    const response = await localEngine.chat.completions.create({
      messages: [
        { role: "system", content: "You generate complete website files and follow the required JSON format exactly." },
        { role: "user", content: makePrompt(description, name) }
      ],
      // Avoid WebLLM JSON grammar mode; the model is instructed to return JSON in the prompt.
      temperature: 0.65,
      max_tokens: 2200
    });
    const content = response.choices?.[0]?.message?.content || "";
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
