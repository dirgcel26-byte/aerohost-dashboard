(() => {
  "use strict";
  const STORE = "aerohost_010_projects";
  const SETTINGS = "aerohost_010_settings";
  const DEFAULT_WORKER_URL = "https://aerohost-api.dirgcel26.workers.dev";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  let projects = loadProjects();
  let selectedTemplate = "blank";
  let activeProjectId = null;
  let activeFilePath = null;
  let toastTimer;

  function loadProjects() {
    try { return JSON.parse(localStorage.getItem(STORE) || "[]"); }
    catch { return []; }
  }
  function saveProjects() {
    try { localStorage.setItem(STORE, JSON.stringify(projects)); return true; }
    catch { showToast("Browser storage is full. Export a project and remove unused files."); return false; }
  }
  function makeId() { return "site_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
  }
  function formatDate(value) {
    return new Intl.DateTimeFormat(undefined, { month:"short", day:"numeric", year:"numeric" }).format(new Date(value));
  }
  function showToast(message) {
    const toast = $("#toast"); toast.textContent = message; toast.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
  }
  function openModal(id) { const modal = $("#" + id); modal.classList.add("open"); modal.setAttribute("aria-hidden", "false"); }
  function closeModal(element) {
    const modal = element.closest(".modal-backdrop");
    if (modal) { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); }
  }
  function starterFiles(name, type) {
    const title = escapeHtml(name);
    let heading = "Hello, world.", subtitle = "A fresh space for your next idea.";
    if (type === "portfolio") { heading = "Hi, I'm Alex."; subtitle = "Designer, maker, and curious human. Here's a little of what I do."; }
    if (type === "landing") { heading = "Make your next idea happen."; subtitle = "A simple landing page for something wonderful."; }
    const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><link rel="stylesheet" href="style.css"></head>
<body><main class="hero"><span class="tag">${type === "blank" ? "A NEW BEGINNING" : type.toUpperCase()}</span><h1>${heading}</h1><p>${subtitle}</p><a href="#about">Explore the page ↓</a></main><section id="about"><h2>Made with AeroHost</h2><p>Edit this page by opening your project's files in the AeroHost dashboard.</p></section></body></html>`;
    const css = `*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;color:#173b55;background:#f2faff}.hero{min-height:78vh;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;padding:10vw;background:linear-gradient(135deg,#e4f7ff,#f4fbff)}.tag{font-size:11px;letter-spacing:2px;color:#298cc5;font-weight:bold}h1{font-size:clamp(40px,8vw,76px);max-width:800px;letter-spacing:-3px;margin:18px 0}p{color:#6b8496;line-height:1.7;max-width:600px}.hero a{margin-top:18px;background:#258dce;color:white;padding:13px 19px;border-radius:8px;text-decoration:none}section{padding:80px 10vw;background:white}section h2{font-size:30px}`;
    return { "index.html": html, "style.css": css };
  }
  function createProject(name, type) {
    const project = { id:makeId(), name:name.trim(), type, createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(), files:starterFiles(name, type) };
    projects.unshift(project); if (saveProjects()) { render(); closeModal($("#project-modal .close-modal")); showToast("Project created in this browser."); }
  }
  function projectCard(project) {
    const fileCount = Object.keys(project.files || {}).length;
    return `<article class="project-card"><div class="project-preview"><div class="preview-window"><div class="preview-dot"></div><div class="preview-line"></div><div class="preview-line short"></div><div class="preview-line"></div></div></div><div class="project-meta"><strong title="${escapeHtml(project.name)}">${escapeHtml(project.name)}</strong><span class="project-type">${escapeHtml(project.type || "website")}</span></div><p class="project-date">Updated ${formatDate(project.updatedAt || project.createdAt)} · ${fileCount} files</p><div class="project-actions"><button class="mini-button" data-open-files="${project.id}">Files</button><button class="mini-button" data-preview="${project.id}">Preview</button><button class="mini-button" data-export="${project.id}">Export</button><button class="mini-button" data-publish="${project.id}">Publish</button><button class="mini-button" data-delete="${project.id}" aria-label="Delete ${escapeHtml(project.name)}">Delete</button></div></article>`;
  }
  function render() {
    $("#project-count").textContent = projects.length;
    $("#file-count").textContent = projects.reduce((sum, p) => sum + Object.keys(p.files || {}).length, 0);
    $("#recent-projects").innerHTML = projects.slice(0, 3).map(projectCard).join("");
    $("#empty-state").hidden = projects.length > 0;
    const query = ($("#project-search")?.value || "").toLowerCase();
    const filtered = projects.filter(p => p.name.toLowerCase().includes(query));
    $("#all-projects").innerHTML = filtered.map(projectCard).join("");
    $("#project-total").textContent = filtered.length + (filtered.length === 1 ? " project" : " projects");
    $("#projects-empty").hidden = filtered.length > 0;
  }
  function showView(name) {
    $$(".view").forEach(view => view.classList.toggle("active", view.id === name + "-view"));
    $$(".nav-item[data-view]").forEach(button => button.classList.toggle("active", button.dataset.view === name));
    $("#breadcrumb-current").textContent = name === "overview" ? "Overview" : "My projects";
    window.scrollTo({ top:0, behavior:"smooth" });
  }
  function startCreate() {
    $("#project-name").value = "";
    selectedTemplate = "blank";
    $$(".template-option").forEach(button => button.classList.toggle("selected", button.dataset.template === "blank"));
    openModal("project-modal"); setTimeout(() => $("#project-name").focus(), 50);
  }
  function getProject(id) { return projects.find(project => project.id === id); }
  function openFiles(id) {
    const project = getProject(id); if (!project) return;
    activeProjectId = id; activeFilePath = null;
    $("#files-title").textContent = project.name; $("#files-project-name").textContent = Object.keys(project.files).length + " files in this local project";
    $("#file-list").innerHTML = Object.keys(project.files).sort().map(path => `<button class="file-entry" data-file-path="${escapeHtml(path)}">▤ &nbsp;${escapeHtml(path)}</button>`).join("");
    $("#file-editor").value = ""; $("#file-editor").disabled = true; $("#save-file-button").disabled = true; $("#editor-filename").textContent = "Select a file";
    $("#live-preview-frame").srcdoc = buildLivePreview(project, null, "");
    openModal("files-modal");
  }
  function buildLivePreview(project, overridePath = activeFilePath, overrideValue = $("#file-editor").value) {
    const files = { ...(project.files || {}) };
    if (overridePath && typeof overrideValue === "string") files[overridePath] = overrideValue;
    let html = files["index.html"];
    if (typeof html !== "string") return "<!doctype html><p style='font:16px Arial;padding:24px;color:#567'>This project needs an index.html file to preview.</p>";
    for (const [path, content] of Object.entries(files)) {
      if (typeof content !== "string" || !/\\.css$/i.test(path)) continue;
      html = html.replace(/<link\\b[^>]*>/gi, tag => {
        const match = tag.match(/href=["']([^"']+)["']/i);
        if (!match) return tag;
        const href = match[1].replace(/^\\.\\//, "");
        return href === path ? "<style>\\n" + content + "\\n</style>" : tag;
      });
    }
    for (const [path, content] of Object.entries(files)) {
      if (typeof content !== "string" || !/\\.js$/i.test(path)) continue;
      html = html.replace(/<script\\b[^>]*src=["'][^"']+["'][^>]*>\\s*<\\/script>/gi, tag => {
        const match = tag.match(/src=["']([^"']+)["']/i);
        if (!match) return tag;
        const src = match[1].replace(/^\\.\\//, "");
        return src === path ? "<script>\\n" + content.replace(/<\\/script/gi, "<\\\\/script") + "\\n</script>" : tag;
      });
    }
    return html;
  }
  function updateLivePreview() {
    const project = getProject(activeProjectId);
    if (!project) return;
    $("#live-preview-frame").srcdoc = buildLivePreview(project);
  }
  function selectFile(path) {
    const project = getProject(activeProjectId);
    if (!project || typeof project.files[path] !== "string") { showToast("This file is binary or cannot be edited here."); return; }
    activeFilePath = path;
    $("#file-editor").value = project.files[path];
    $("#file-editor").disabled = false;
    $("#save-file-button").disabled = false;
    $("#editor-filename").textContent = path;
    $$(".file-entry").forEach(button => button.classList.toggle("selected", button.dataset.filePath === path));
    updateLivePreview();
  }
  function saveCurrentFile() {");
        html = html.replace(new RegExp('<link\\b(?=[^>]*href=["\\'](?:\\./)?' + escaped + '["\\'])[^>]*>', "gi"), "<style>\\n" + content + "\\n</style>");
      }
    }
    for (const [path, content] of Object.entries(files)) {
      if (typeof content !== "string" || !/\.js$/i.test(path)) continue;
      const escaped = path.replace(/[.*+?^{}()|[\]\\]/g, "\\  function selectFile(path) {
    const project = getProject(activeProjectId); if (!project || typeof project.files[path] !== "string") { showToast("This file is binary or cannot be edited here."); return; }
    activeFilePath = path; $("#file-editor").value = project.files[path]; $("#file-editor").disabled = false; $("#save-file-button").disabled = false; $("#editor-filename").textContent = path;
    $$(".file-entry").forEach(button => button.classList.toggle("selected", button.dataset.filePath === path));
  }
  function saveCurrentFile() {");
      html = html.replace(new RegExp('<script\\b(?=[^>]*src=["\\'](?:\\./)?' + escaped + '["\\'])[^>]*>\\s*</script>', "gi"), "<script>\\n" + content.replace(/<\\/script/gi, "<\\\\/script") + "\\n</script>");
    }
    return html;
  }
  function updateLivePreview() {
    const project = getProject(activeProjectId);
    if (!project) return;
    $("#live-preview-frame").srcdoc = buildLivePreview(project);
  }
  function selectFile(path) {
    const project = getProject(activeProjectId); if (!project || typeof project.files[path] !== "string") { showToast("This file is binary or cannot be edited here."); return; }
    activeFilePath = path; $("#file-editor").value = project.files[path]; $("#file-editor").disabled = false; $("#save-file-button").disabled = false; $("#editor-filename").textContent = path;
    $(".file-entry").forEach(button => button.classList.toggle("selected", button.dataset.filePath === path));
    updateLivePreview();
  }
  function saveCurrentFile() {
    const project = getProject(activeProjectId); if (!project || !activeFilePath) return;
    project.files[activeFilePath] = $("#file-editor").value; project.updatedAt = new Date().toISOString();
    if (saveProjects()) { render(); showToast("File saved."); }
  }
  function previewProject(id) {
    const project = getProject(id); if (!project) return;
    const html = project.files["index.html"];
    if (typeof html !== "string") { showToast("This project needs an index.html file to preview."); return; }
    const blob = new Blob([html], { type:"text/html" });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, "_blank", "noopener");
    if (!win) showToast("Allow pop-ups to open the preview.");
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  async function publishProject(id) {
    const project = getProject(id);
    if (!project) return;

    const html = project.files && project.files["index.html"];
    if (typeof html !== "string") {
      showToast("This project needs a text-based index.html file.");
      return;
    }

    const fileNames = Object.keys(project.files || {});
    if (fileNames.some(path => typeof project.files[path] !== "string")) {
      showToast("This prototype only publishes text files. Binary images and fonts are not supported yet.");
      return;
    }

    let settings = {};
    try { settings = JSON.parse(localStorage.getItem(SETTINGS) || "{}"); } catch {}
    const workerUrl = (settings.workerUrl || DEFAULT_WORKER_URL).replace(/\/$/, "");

    const baseSlug = project.name.toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 30) || "my-website";
    const slug = baseSlug + "-" + project.id.slice(-5).toLowerCase();

    const key = prompt("Enter your private AeroHost publishing key. It will not be saved by the dashboard:");
    if (!key) {
      showToast("Publishing cancelled.");
      return;
    }

    showToast("Publishing " + project.name + "…");
    try {
      const response = await fetch(workerUrl + "/api/sites", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + key
        },
        body: JSON.stringify({
          name: project.name,
          slug,
          files: project.files
        })
      });

      let data = {};
      try { data = await response.json(); } catch {}
      if (!response.ok || !data.success || !data.url) {
        showToast(data.error || ("Publishing failed (HTTP " + response.status + ")."));
        return;
      }

      const publishedUrl = data.url;
      const copied = await (async () => {
        try { await navigator.clipboard.writeText(publishedUrl); return true; }
        catch { return false; }
      })();

      const message = "Published! " + publishedUrl + (copied ? " (URL copied)" : "");
      showToast(message);
      window.prompt("Your website is live! Copy its public URL:", publishedUrl);
    } catch (error) {
      showToast("Could not reach AeroHost. Check your Worker URL and CORS settings.");
    }
  }
  async function exportProject(id) {
    const project = getProject(id); if (!project) return;
    if (!window.JSZip) { showToast("ZIP library is still loading. Try again in a moment."); return; }
    const zip = new JSZip(); Object.entries(project.files).forEach(([path, content]) => zip.file(path, content));
    const blob = await zip.generateAsync({ type:"blob" });
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = project.name.toLowerCase().replace(/[^a-z0-9]+/g,"-") + ".zip"; link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000); showToast("ZIP export created.");
  }
  function deleteProject(id) {
    const project = getProject(id); if (!project || !confirm('Delete "' + project.name + '" from this browser? Export it first if you want a backup.')) return;
    projects = projects.filter(p => p.id !== id); saveProjects(); render(); showToast("Project deleted.");
  }
  async function importZip(file) {
    if (!file) return;
    if (!window.JSZip) { showToast("ZIP library is still loading. Try again in a moment."); return; }
    if (file.size > 20 * 1024 * 1024) { showToast("ZIP is too large. Maximum size is 20 MB."); return; }
    try {
      const zip = await JSZip.loadAsync(file); const files = {}; const entries = Object.values(zip.files).filter(entry => !entry.dir);
      if (entries.length > 500) throw new Error("This ZIP contains too many files (maximum 500).");
      let total = 0;
      for (const entry of entries) {
        const path = entry.name.replace(/\\/g, "/");
        if (path.startsWith("/") || path.split("/").includes("..")) throw new Error("Unsafe file path found in ZIP.");
        const blob = await entry.async("blob"); total += blob.size;
        if (blob.size > 5 * 1024 * 1024 || total > 20 * 1024 * 1024) throw new Error("An imported file or the ZIP contents exceed the size limit.");
        const textLike = /\.(html?|css|js|json|txt|md|svg|xml)$/i.test(path);
        files[path] = textLike ? await blob.text() : await blob.arrayBuffer().then(buffer => Array.from(new Uint8Array(buffer)));
      }
      const indexPath = Object.keys(files).find(path => path === "index.html");
      if (!indexPath) throw new Error("Please put index.html at the top level of the ZIP.");
      const name = file.name.replace(/\.zip$/i, "") || "Imported website";
      projects.unshift({ id:makeId(), name, type:"imported", createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(), files });
      if (saveProjects()) { render(); showView("projects"); showToast("Website imported into this browser."); }
    } catch (error) { showToast(error.message || "Could not read this ZIP file."); }
    $("#zip-input").value = "";
  }
  function openSettings() {
    let settings = {}; try { settings = JSON.parse(localStorage.getItem(SETTINGS) || "{}"); } catch {}
    $("#worker-url").value = settings.workerUrl || ""; $("#worker-test-result").textContent = "Worker connection has not been checked."; openModal("settings-modal");
  }
  async function saveSettings() {
    const workerUrl = $("#worker-url").value.trim().replace(/\/$/, "");
    if (workerUrl && !/^https:\/\//i.test(workerUrl)) { showToast("Please enter a full HTTPS Worker URL."); return; }
    localStorage.setItem(SETTINGS, JSON.stringify({workerUrl}));
    if (!workerUrl) { $("#worker-test-result").textContent = "No Worker URL saved."; showToast("Settings saved."); return; }
    $("#worker-test-result").textContent = "Checking /api/status…";
    try {
      const response = await fetch(workerUrl + "/api/status", { mode:"cors" });
      const data = await response.json();
      $("#worker-test-result").textContent = response.ok && data.status === "operational" ? "Connected: " + (data.service || "AeroHost API") : "Worker responded, but its status was unexpected.";
    } catch { $("#worker-test-result").textContent = "Could not reach the Worker. Check the URL and its CORS settings."; }
    showToast("Worker settings saved.");
  }

  document.addEventListener("click", event => {
    const target = event.target.closest("button"); if (!target) return;
    if (target.dataset.view) showView(target.dataset.view);
    if (target.id === "new-project-button" || target.id === "projects-new-button" || target.id === "empty-create-button") startCreate();
    if (target.id === "import-project-button") $("#zip-input").click();
    if (target.id === "open-projects-button") showView("projects");
    if (target.id === "settings-button") openSettings();
    if (target.id === "help-button") alert("AeroHost 0.1.0\nA free-first website builder prototype. Projects are stored in this browser. Public customer-site hosting is not connected yet.");
    if (target.classList.contains("close-modal")) closeModal(target);
    if (target.classList.contains("template-option")) { selectedTemplate = target.dataset.template; $$(".template-option").forEach(button => button.classList.toggle("selected", button === target)); }
    if (target.dataset.openFiles) openFiles(target.dataset.openFiles);
    if (target.dataset.preview) previewProject(target.dataset.preview);
    if (target.dataset.export) exportProject(target.dataset.export);
    if (target.dataset.publish) publishProject(target.dataset.publish);
    if (target.dataset.delete) deleteProject(target.dataset.delete);
    if (target.dataset.filePath) selectFile(target.dataset.filePath);
    if (target.id === "create-project-confirm") {
      const name = $("#project-name").value.trim(); if (!name) { showToast("Please enter a project name."); $("#project-name").focus(); return; }
      createProject(name, selectedTemplate);
    }
    if (target.id === "save-file-button") saveCurrentFile();
    if (target.id === "preview-project-button") previewProject(activeProjectId);
    if (target.id === "export-project-button") exportProject(activeProjectId);
    if (target.id === "save-settings-button") saveSettings();
  });
  $("#zip-input").addEventListener("change", event => importZip(event.target.files[0]));
  $("#file-editor").addEventListener("input", updateLivePreview);
  $("#live-preview-reload").addEventListener("click", updateLivePreview);
  $("#project-search").addEventListener("input", render);
  $$(".modal-backdrop").forEach(backdrop => backdrop.addEventListener("click", event => { if (event.target === backdrop) closeModal(backdrop.querySelector(".close-modal")); }));
  document.addEventListener("keydown", event => { if (event.key === "Escape") $$(".modal-backdrop.open").forEach(modal => closeModal(modal.querySelector(".close-modal"))); });
  render();
})();