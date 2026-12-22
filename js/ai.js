let worker = null;
let generatedFiles = null;
let isGenerating = false;

const $ = (selector) => document.querySelector(selector);
const status = $("#ai-progress");
const generateButton = $("#ai-generate-button");
const cancelButton = $("#ai-cancel-button");
const saveButton = $("#ai-save-button");
const preview = $("#ai-preview-frame");
const resultLabel = $("#ai-result-label");

function setStatus(message) {
  if (status) status.textContent = message;
}

function safeJsonFromText(text) {
  const cleaned = String(text).trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/, "");
  try { return JSON.parse(cleaned); } catch {}
  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first >= 0 && last > first) return JSON.parse(cleaned.slice(first, last + 1));
  throw new Error("The model did not return valid website JSON. Try a shorter description.");
}

function setBusy(busy) {
  isGenerating = busy;
  if (generateButton) generateButton.disabled = busy;
  if (cancelButton) cancelButton.hidden = !busy;
}

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL("./ai-worker.js", import.meta.url), { type: "module" });

  worker.addEventListener("message", (event) => {
    const data = event.data || {};
    if (data.type === "progress") {
      const percent = typeof data.progress === "number"
        ? " " + Math.round(data.progress * 100) + "%"
        : "";
      setStatus("Loading " + data.text + percent);
    } else if (data.type === "status") {
      setStatus(data.text);
    } else if (data.type === "complete") {
      try {
        const parsed = safeJsonFromText(data.content);
        if (!parsed.files || typeof parsed.files["index.html"] !== "string" ||
            typeof parsed.files["style.css"] !== "string") {
          throw new Error("The AI response is missing index.html or style.css. Try a simpler prompt.");
        }

        generatedFiles = {};
        for (const [path, value] of Object.entries(parsed.files)) {
          if (["index.html", "style.css", "script.js"].includes(path) && typeof value === "string") {
            generatedFiles[path] = value;
          }
        }
        if (!generatedFiles["script.js"]) generatedFiles["script.js"] = "";

        let html = generatedFiles["index.html"];
        if (!/<link\b[^>]*href=["']style\.css["']/i.test(html)) {
          html = html.replace("</head>", '<link rel="stylesheet" href="style.css"></head>');
        }
        if (!/<script\b[^>]*src=["']script\.js["']/i.test(html)) {
          html = html.replace("</body>", '<script src="script.js"><\/script></body>');
        }
        generatedFiles["index.html"] = html;

        let previewHtml = html.replace(
          /<link\b[^>]*href=["']style\.css["'][^>]*>/i,
          "<style>" + generatedFiles["style.css"] + "</style>"
        );
        previewHtml = previewHtml.replace(
          /<script\b[^>]*src=["']script\.js["'][^>]*><\/script>/i,
          "<script>" + generatedFiles["script.js"] + "<\/script>"
        );

        preview.srcdoc = previewHtml;
        resultLabel.textContent = "Website generated. Preview it, then add it to your projects.";
        saveButton.disabled = false;
        setStatus("Website generated successfully!");
      } catch (error) {
        generatedFiles = null;
        setStatus(error.message || "The AI returned an invalid result.");
      } finally {
        setBusy(false);
      }
    } else if (data.type === "error") {
      setStatus(data.message);
      setBusy(false);
    }
  });

  worker.addEventListener("error", (event) => {
    setStatus("AI worker error: " + (event.message || "Unknown worker error."));
    setBusy(false);
    worker?.terminate();
    worker = null;
  });

  return worker;
}

generateButton?.addEventListener("click", () => {
  const description = $("#ai-prompt").value.trim();
  const name = $("#ai-project-name").value.trim() || "My AI Website";

  if (!description) {
    setStatus("Please describe the website you want to create.");
    $("#ai-prompt").focus();
    return;
  }
  if (description.length > 1200) {
    setStatus("Please shorten your description to 1,200 characters or fewer.");
    return;
  }

  generatedFiles = null;
  saveButton.disabled = true;
  setBusy(true);
  setStatus("Starting the background AI worker…");

  try {
    getWorker().postMessage({ type: "generate", name, description });
  } catch (error) {
    setStatus(error?.message || "Could not start the AI worker.");
    setBusy(false);
  }
});

cancelButton?.addEventListener("click", () => {
  if (worker) worker.terminate();
  worker = null;
  generatedFiles = null;
  saveButton.disabled = true;
  setBusy(false);
  setStatus("Generation cancelled. The model will reload next time.");
});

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
