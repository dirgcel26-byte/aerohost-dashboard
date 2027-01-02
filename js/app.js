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
    catch (error) { console.error("AeroHost project save failed:", error); showToast("Could not save project details. Browser storage may be full."); return false; }
  }
  const BINARY_PREFIX = "__AEROHOST_IDB__:";
  let dbPromise;
  let previewUrls = [];
  function openAssetDB() {
    if (!("indexedDB" in window)) return Promise.reject(new Error("IndexedDB is unavailable in this browser."));
    if (!dbPromise) dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open("aerohost-assets", 1);
      request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains("assets")) request.result.createObjectStore("assets"); };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Could not open asset storage."));
    });
    return dbPromise;
  }
  async function putAsset(key, blob) {
    const db = await openAssetDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("assets", "readwrite"); tx.objectStore("assets").put(blob, key);
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error || new Error("Could not store asset."));
      tx.onabort = () => reject(tx.error || new Error("Asset storage was interrupted."));
    });
  }
  async function getAsset(key) {
    const db = await openAssetDB();
    return new Promise((resolve, reject) => {
      const request = db.transaction("assets", "readonly").objectStore("assets").get(key);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error("Could not read asset."));
    });
  }
  async function deleteAsset(key) {
    try { const db = await openAssetDB(); await new Promise((resolve, reject) => {
      const tx = db.transaction("assets", "readwrite"); tx.objectStore("assets").delete(key);
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    }); } catch (error) { console.warn("Asset cleanup failed:", error); }
  }
  function isBinaryRef(value) { return typeof value === "string" && value.startsWith(BINARY_PREFIX); }
  function assetKey(projectId, path) { return projectId + ":" + path; }
  function clearPreviewUrls() { previewUrls.forEach(URL.revokeObjectURL); previewUrls = []; }
  async function hydratePreviewHtml(project, html) {
    let output = html;
    for (const [path, value] of Object.entries(project.files || {})) {
      if (!isBinaryRef(value)) continue;
      const blob = await getAsset(assetKey(project.id, path));
      if (!blob) continue;
      const url = URL.createObjectURL(blob); previewUrls.push(url);
      const escaped = path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const base = path.split("/").pop().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pattern = new RegExp("([\\\"'])((?:\\./)?" + escaped + "|(?:\\./)?" + base + ")([\\\"'])", "g");
      output = output.replace(pattern, "$1" + url + "$3");
    }
    return output;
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
    if (type === "blank-canvas") return { "index.html": `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>${title}</title>\n<link rel="stylesheet" href="style.css">\n</head>\n<body>\n</body>\n</html>`, "style.css": "" };
    let heading = "Hello, world.", subtitle = "A fresh space for your next idea.";
    if (type === "portfolio") { heading = "Hi, I'm Alex."; subtitle = "Designer, maker, and curious human. Here's a little of what I do."; }
    if (type === "landing") { heading = "Make your next idea happen."; subtitle = "A simple landing page for something wonderful."; }
    const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><link rel="stylesheet" href="style.css"></head>
<body><main class="hero"><span class="tag">${type === "blank" ? "A NEW BEGINNING" : type.toUpperCase()}</span><h1>${heading}</h1><p>${subtitle}</p><a href="#about">Explore the page ↓</a></main><section id="about"><h2>Made with AeroHost</h2><p>Edit this page by opening your project's files in the AeroHost dashboard.</p></section></body></html>`;
    const css = `*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;color:#173b55;background:#f2faff}.hero{min-height:78vh;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;padding:10vw;background:linear-gradient(135deg,#e4f7ff,#f4fbff)}.tag{font-size:11px;letter-spacing:2px;color:#298cc5;font-weight:bold}h1{font-size:clamp(40px,8vw,76px);max-width:800px;letter-spacing:-3px;margin:18px 0}p{color:#6b8496;line-height:1.7;max-width:600px}.hero a{margin-top:18px;background:#258dce;color:white;padding:13px 19px;border-radius:8px;text-decoration:none}section{padding:80px 10vw;background:white}section h2{font-size:30px}`;
    return { "index.html": html, "style.css": css };
  }
  function updateTemplatePreview(type) {
    const frame = $("#template-preview-frame");
    const title = $("#template-preview-title");
    if (!frame || !title) return;
    const samples = {
      blank: { title:"Blank site preview", html:"<main style='font:16px Arial;color:#31536b;padding:30px'><small style='color:#2992c9;letter-spacing:2px'>A NEW BEGINNING</small><h1>Hello, world.</h1><p>A fresh space for your next idea.</p></main>" },
      portfolio: { title:"Portfolio preview", html:"<main style='font:16px Arial;color:#31536b;padding:30px'><small style='color:#2992c9'>PORTFOLIO</small><h1>Hi, I'm Alex.</h1><p>Designer, maker, and curious human.</p></main>" },
      landing: { title:"Landing page preview", html:"<main style='font:16px Arial;color:#31536b;padding:30px'><small style='color:#2992c9'>WELCOME</small><h1>Make your next idea happen.</h1><p>A simple landing page for something wonderful.</p></main>" },
      "blank-canvas": { title:"Blank canvas preview", html:"<div style='min-height:145px;background:#fff'></div>" }
    };
    const sample = samples[type] || samples.blank;
    title.textContent = sample.title;
    frame.srcdoc = "<!doctype html><html><head><meta name='viewport' content='width=device-width,initial-scale=1'><style>body{margin:0;background:white}</style></head><body>" + sample.html + "</body></html>";
  }
  function createProject(name, type) {
    const project = { id:makeId(), name:name.trim(), type, createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(), files:starterFiles(name, type) };
    projects.unshift(project); if (saveProjects()) { render(); closeModal($("#project-modal .close-modal")); showToast("Project created in this browser."); }
  }
  window.AeroHost = window.AeroHost || {};
  window.AeroHost.addGeneratedProject = function(name, files) {
    const now = new Date().toISOString();
    const project = {
      id: makeId(),
      name: String(name || "AI Website").trim().slice(0, 48) || "AI Website",
      type: "ai-generated",
      createdAt: now,
      updatedAt: now,
      files
    };
    projects.unshift(project);
    if (!saveProjects()) return false;
    render();
    showView("projects");
    showToast("AI website added to My projects!");
    return true;
  };
  function projectCard(project) {
    const fileCount = Object.keys(project.files || {}).length;
    return `<article class="project-card"><div class="project-preview"><div class="preview-window"><div class="preview-dot"></div><div class="preview-line"></div><div class="preview-line short"></div><div class="preview-line"></div></div></div><div class="project-meta"><strong title="${escapeHtml(project.name)}">${escapeHtml(project.name)}</strong><span class="project-type">${escapeHtml(project.type || "website")}</span></div><p class="project-date">Updated ${formatDate(project.updatedAt || project.createdAt)} · ${fileCount} files</p><div class="project-actions"><button class="mini-button edit-project-button" data-edit-project="${project.id}">✎ Edit Project</button><button class="mini-button" data-preview="${project.id}">Preview</button><button class="mini-button" data-export="${project.id}">Export</button><button class="mini-button" data-publish="${project.id}">Publish</button><button class="mini-button" data-delete="${project.id}" aria-label="Delete ${escapeHtml(project.name)}">Delete</button></div>${project.publishedUrl ? `<div class="published-link"><span>Published URL</span><a href="${escapeHtml(project.publishedUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(project.publishedUrl)}</a><button class="mini-button" data-copy-published="${project.id}">Copy link</button></div>` : ""}</article>`;
  }
  async function checkHostingStatus() {
    const status = $(".stat-status");
    if (!status) return;
    status.textContent = "Checking…";
    status.dataset.connection = "checking";
    const settings = (() => {
      try { return JSON.parse(localStorage.getItem(SETTINGS) || "{}"); }
      catch { return {}; }
    })();
    const workerUrl = (settings.workerUrl || DEFAULT_WORKER_URL).replace(/\/$/, "");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    try {
      const response = await fetch(workerUrl + "/", { mode: "cors", signal: controller.signal });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.status !== "online") throw new Error("Worker is not online");
      status.textContent = "Connected";
      status.dataset.connection = "connected";
    } catch {
      status.textContent = "Not connected";
      status.dataset.connection = "disconnected";
    } finally {
      clearTimeout(timeout);
    }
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
    $("#breadcrumb-current").textContent = ({overview:"Overview",projects:"My projects","ai-builder":"Quick Builder",arcade:"AeroHost Arcade"})[name] || name;
    window.scrollTo({ top:0, behavior:"smooth" });
  }
  function startCreate() {
    $("#project-name").value = "";
    selectedTemplate = "blank";
    $(".template-option").forEach(button => button.classList.toggle("selected", button.dataset.template === "blank"));
    updateTemplatePreview("blank");
    openModal("project-modal"); setTimeout(() => $("#project-name").focus(), 50);
  }
  function getProject(id) { return projects.find(project => project.id === id); }
  function openFiles(id) {
    const project = getProject(id); if (!project) return;
    activeProjectId = id; activeFilePath = null;
    $("#files-title").textContent = project.name; $("#files-project-name").textContent = Object.keys(project.files).length + " files in this local project";
    $("#file-list").innerHTML = Object.keys(project.files).sort().map(path => `<button class="file-entry" data-file-path="${escapeHtml(path)}">▤ &nbsp;${escapeHtml(path)}</button>`).join("");
    $("#file-editor").value = ""; $("#file-editor").disabled = true; $("#save-file-button").disabled = true; $("#editor-filename").textContent = "Select a file";
    clearPreviewUrls();
    updateLivePreview();
    openModal("files-modal");
  }
  function buildLivePreview(project, overridePath = activeFilePath, overrideValue = $("#file-editor").value) {
    const files = { ...(project.files || {}) };
    if (overridePath && typeof overrideValue === "string") files[overridePath] = overrideValue;
    let html = files["index.html"];
    if (typeof html !== "string") return "<!doctype html><p style='font:16px Arial;padding:24px;color:#567'>This project needs an index.html file to preview.</p>";
    for (const [path, content] of Object.entries(files)) {
      if (typeof content !== "string" || !/\.css$/i.test(path)) continue;
      html = html.replace(/<link\b[^>]*>/gi, tag => {
        const match = tag.match(/href=["']([^"']+)["']/i);
        if (!match) return tag;
        const href = match[1].replace(/^\.\//, "");
        return href === path ? "<style>\n" + content + "\n</style>" : tag;
      });
    }
    for (const [path, content] of Object.entries(files)) {
      if (typeof content !== "string" || !/\.js$/i.test(path)) continue;
      html = html.replace(/<script\b[^>]*src=["'][^"']+["'][^>]*>\s*<\/script>/gi, tag => {
        const match = tag.match(/src=["']([^"']+)["']/i);
        if (!match) return tag;
        const src = match[1].replace(/^\.\//, "");
        return src === path ? "<script>\n" + content.replace(/<\/script/gi, "<\\/script") + "\n</script>" : tag;
      });
    }
    return html;
  }
  async function updateLivePreview() {
    const project = getProject(activeProjectId);
    if (!project) return;
    clearPreviewUrls();
    $("#live-preview-frame").srcdoc = await hydratePreviewHtml(project, buildLivePreview(project));
  }
  function selectFile(path) {
    const project = getProject(activeProjectId);
    if (!project || typeof project.files[path] !== "string" || isBinaryRef(project.files[path]) || Array.isArray(project.files[path])) {
      showToast("This file is binary or cannot be edited here.");
      return;
    }
    activeFilePath = path;
    $("#file-editor").value = project.files[path];
    $("#file-editor").disabled = false;
    $("#save-file-button").disabled = false;
    $("#editor-filename").textContent = path;
    $$(".file-entry").forEach(button => button.classList.toggle("selected", button.dataset.filePath === path));
    updateLivePreview();
  }
  function saveCurrentFile() {
    const project = getProject(activeProjectId);
    if (!project || !activeFilePath) return;
    project.files[activeFilePath] = $("#file-editor").value;
    project.updatedAt = new Date().toISOString();
    if (saveProjects()) {
      render();
      showToast("File saved.");
      updateLivePreview();
    }
  }
  async function previewProject(id) {
    const project = getProject(id);
    if (!project) {
      showToast("Project not found. Open the project again and retry.");
      return;
    }

    // Open the tab directly during the click gesture, then write the preview.
    // This is more reliable than opening a Blob URL after creating it.
    const previewTab = window.open("about:blank", "_blank");
    if (!previewTab) {
      showToast("Preview was blocked. Allow pop-ups for dirgcel26-byte.github.io, then click Preview again.");
      return;
    }

    clearPreviewUrls();
    const html = await hydratePreviewHtml(project, buildLivePreview(project, null, ""));
    try {
      previewTab.document.open();
      previewTab.document.write(html);
      previewTab.document.close();
      previewTab.document.title = project.name + " | AeroHost Preview";
    } catch (error) {
      previewTab.close();
      showToast("Could not open the preview tab. Check your browser pop-up settings.");
    }
  }

  async function publishProject(id) {
    const project = getProject(id);
    if (!project) return;
    if (typeof project.files?.["index.html"] !== "string") {
      showToast("This project needs a text-based index.html file before publishing.");
      return;
    }
    const settings = (() => { try { return JSON.parse(localStorage.getItem(SETTINGS) || "{}"); } catch { return {}; } })();
    const workerUrl = (settings.workerUrl || DEFAULT_WORKER_URL).replace(/\/$/, "");
    const key = prompt("Enter your private AeroHost publishing key. It will not be saved.");
    if (!key) return;
    const slug = project.publishedSlug || (project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 35) + "-" + project.id.slice(-5));
    const files = {};
    const entries = Object.entries(project.files || {});
    if (entries.length > 30) {
      showToast("This prototype supports up to 30 files per published website.");
      return;
    }

    const imageExtensions = /\.(png|jpe?g|gif|webp|avif|ico|svg)$/i;
    const mediaChunkSize = 48 * 1024;
    const mediaMarker = "__AEROHOST_MEDIA__:";

    try {
      // Upload image assets first, then publish the text manifest.
      for (const [path, content] of entries) {
        if (isBinaryRef(content)) {
          if (!imageExtensions.test(path)) {
            throw new Error("Unsupported media file: " + path + ". This Worker currently supports image files only.");
          }
          const blob = await getAsset(assetKey(project.id, path));
          if (!blob) throw new Error("Missing stored media file: " + path);
          if (blob.size < 1 || blob.size > 2 * 1024 * 1024) {
            throw new Error("Image " + path + " must be smaller than 2 MB.");
          }

          const total = Math.ceil(blob.size / mediaChunkSize);
          if (total > 44) throw new Error("Image " + path + " exceeds the upload chunk limit.");

          for (let index = 0; index < total; index++) {
            const chunk = blob.slice(index * mediaChunkSize, Math.min((index + 1) * mediaChunkSize, blob.size));
            const params = new URLSearchParams({
              slug,
              path,
              index: String(index),
              total: String(total)
            });
            const upload = await fetch(workerUrl + "/api/media-chunk?" + params.toString(), {
              method: "POST",
              headers: {
                "Authorization": "Bearer " + key,
                "Content-Type": "application/octet-stream"
              },
              body: chunk
            });
            const uploadData = await upload.json().catch(() => ({}));
            if (!upload.ok) {
              throw new Error(uploadData.error || "Media upload failed for " + path + " (HTTP " + upload.status + ").");
            }
          }
          files[path] = mediaMarker + path;
        } else if (typeof content === "string") {
          files[path] = content;
        } else {
          throw new Error("Unsupported file content: " + path);
        }
      }

      const response = await fetch(workerUrl + "/api/sites", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + key },
        body: JSON.stringify({ name: project.name, slug, files })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Publishing failed (" + response.status + ").");
      project.publishedSlug = slug;
      project.publishedUrl = (data.url || workerUrl + "/sites/" + slug).replace(/\/$/, "") + "/";
      project.updatedAt = new Date().toISOString();
      if (saveProjects()) {
        render();
        showToast("Published! Your full website link is now shown below the project.");
      }
    } catch (error) {
      showToast(error.message || "Could not publish this project.");
    }
  }

  async function exportProject(id) {
    const project = getProject(id); if (!project) return;
    if (!window.JSZip) { showToast("ZIP library is still loading. Try again in a moment."); return; }
    const zip = new JSZip();
    for (const [path, content] of Object.entries(project.files || {})) {
      if (isBinaryRef(content)) {
        const asset = await getAsset(assetKey(project.id, path));
        if (!asset) throw new Error("Missing stored asset: " + path);
        zip.file(path, asset);
      } else if (Array.isArray(content)) zip.file(path, new Uint8Array(content));
      else zip.file(path, content);
    }
    const blob = await zip.generateAsync({ type:"blob" });
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = project.name.toLowerCase().replace(/[^a-z0-9]+/g,"-") + ".zip"; link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000); showToast("ZIP export created.");
  }
  async function deleteProject(id) {
    const project = getProject(id); if (!project || !confirm('Delete "' + project.name + '" from this browser? Export it first if you want a backup.')) return;
    projects = projects.filter(p => p.id !== id);
    if (saveProjects()) {
      for (const [path, value] of Object.entries(project.files || {})) if (isBinaryRef(value)) await deleteAsset(assetKey(project.id, path));
      render(); showToast("Project deleted.");
    }
  }
  async function importZip(file) {
    if (!file) return;
    if (!window.JSZip) { showToast("ZIP library is still loading. Try again in a moment."); return; }
    if (file.size > 20 * 1024 * 1024) { showToast("ZIP is too large. Maximum size is 20 MB."); return; }
    const projectId = makeId();
    const storedAssetKeys = [];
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
        if (textLike) files[path] = await blob.text();
        else {
          const key = assetKey(projectId, path);
          await putAsset(key, blob); storedAssetKeys.push(key);
          files[path] = BINARY_PREFIX + path;
        }
      }
      if (!Object.prototype.hasOwnProperty.call(files, "index.html")) throw new Error("Please put index.html at the top level of the ZIP.");
      const name = file.name.replace(/\.zip$/i, "") || "Imported website";
      const project = { id:projectId, name, type:"imported", createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(), files };
      projects.unshift(project);
      if (saveProjects()) {
        render(); showView("projects");
        showToast("Website imported. Opening the live editor…");
        openFiles(project.id);
      } else {
        projects = projects.filter(item => item.id !== projectId);
        for (const key of storedAssetKeys) await deleteAsset(key);
      }
    } catch (error) {
      for (const key of storedAssetKeys) await deleteAsset(key);
      console.error("AeroHost ZIP import failed:", error);
      showToast(error.message || "Could not read this ZIP file.");
    }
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
    if (target.classList.contains("template-option")) { selectedTemplate = target.dataset.template; $(".template-option").forEach(button => button.classList.toggle("selected", button === target)); updateTemplatePreview(selectedTemplate); }
    if (target.dataset.openFiles) openFiles(target.dataset.openFiles);
    if (target.dataset.editProject) openFiles(target.dataset.editProject);
    if (target.dataset.preview) previewProject(target.dataset.preview);
    if (target.dataset.export) exportProject(target.dataset.export);
    if (target.dataset.publish) publishProject(target.dataset.publish);
    if (target.dataset.copyPublished) {
      const project = getProject(target.dataset.copyPublished);
      if (project?.publishedUrl) {
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(project.publishedUrl).then(() => showToast("Published link copied.")).catch(() => prompt("Copy your published link:", project.publishedUrl));
        else prompt("Copy your published link:", project.publishedUrl);
      }
    }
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
  $$("[data-drop-import]").forEach(zone => {
    zone.addEventListener("click", () => $("#zip-input").click());
    zone.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); $("#zip-input").click(); }
    });
    zone.addEventListener("dragover", event => {
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
      zone.classList.add("drag-over");
    });
    zone.addEventListener("dragleave", event => {
      if (!zone.contains(event.relatedTarget)) zone.classList.remove("drag-over");
    });
    zone.addEventListener("drop", event => {
      event.preventDefault();
      zone.classList.remove("drag-over");
      const file = [...(event.dataTransfer?.files || [])].find(item => /\.zip$/i.test(item.name) || item.type === "application/zip");
      if (!file) { showToast("Please drop a website ZIP file."); return; }
      importZip(file);
    });
  });
  $("#file-editor").addEventListener("input", updateLivePreview);
  $("#live-preview-reload").addEventListener("click", updateLivePreview);
  $("#project-search").addEventListener("input", render);
  $$(".modal-backdrop").forEach(backdrop => backdrop.addEventListener("click", event => { if (event.target === backdrop) closeModal(backdrop.querySelector(".close-modal")); }));
  document.addEventListener("keydown", event => { if (event.key === "Escape") $$(".modal-backdrop.open").forEach(modal => closeModal(modal.querySelector(".close-modal"))); });
  render();
  checkHostingStatus();
})();