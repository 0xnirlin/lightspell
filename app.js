(() => {
  const $ = (s) => document.querySelector(s);
  const KEY_STORAGE = "ls_vault_rawkey_v1";

  let cryptoKey = null;
  let meta = null;
  let catalog = null;
  let activeTab = "all";
  let searchQ = "";
  let currentItem = null;
  const thumbCache = new Map();
  const videoBlobCache = new Map();

  const b64ToBytes = (b64) => {
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  };
  const bytesToB64 = (bytes) => {
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  };

  function showToast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => t.classList.add("hidden"), 2200);
  }

  async function copyText(str) {
    try {
      await navigator.clipboard.writeText(str);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = str;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
  }

  async function loadMeta() {
    if (meta) return meta;
    const r = await fetch("meta.json?v=" + Date.now(), { cache: "no-store" });
    if (!r.ok) throw new Error("Missing vault metadata");
    meta = await r.json();
    return meta;
  }

  async function deriveKeyFromPassword(password, saltB64, iterations) {
    const enc = new TextEncoder();
    const baseKey = await crypto.subtle.importKey(
      "raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]
    );
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt: b64ToBytes(saltB64), iterations, hash: "SHA-256" },
      baseKey, 256
    );
    const raw = new Uint8Array(bits);
    const aesKey = await crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["decrypt"]);
    return { aesKey, raw };
  }

  async function decryptBuffer(buf, key) {
    const u8 = new Uint8Array(buf);
    const iv = u8.slice(0, 12);
    const ct = u8.slice(12);
    return await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
  }

  async function fetchWithProgress(url, onProgress) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const total = Number(r.headers.get("content-length") || 0);
    if (!r.body || !total) {
      const b = await r.arrayBuffer();
      if (onProgress) onProgress(1, b.byteLength, b.byteLength);
      return b;
    }
    const reader = r.body.getReader();
    const chunks = [];
    let got = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.byteLength;
      if (onProgress) onProgress(got / total, got, total);
    }
    const out = new Uint8Array(got);
    let offset = 0;
    for (const c of chunks) { out.set(c, offset); offset += c.byteLength; }
    return out.buffer;
  }

  async function unlockWithKey(aesKey) {
    const r = await fetch("a/d?v=" + Date.now(), { cache: "no-store" });
    if (!r.ok) throw new Error("Failed to load vault index");
    const encBuf = await r.arrayBuffer();
    const plain = await decryptBuffer(encBuf, aesKey);
    catalog = JSON.parse(new TextDecoder().decode(plain));
    cryptoKey = aesKey;
    $("#gate").classList.add("hidden");
    $("#app").classList.remove("hidden");
    renderApp();
  }

  // Try auto-unlock from localStorage if remembered
  async function tryAutoUnlock() {
    try {
      const saved = localStorage.getItem(KEY_STORAGE);
      if (!saved) return;
      const raw = b64ToBytes(saved);
      const aesKey = await crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["decrypt"]);
      await unlockWithKey(aesKey);
    } catch {
      localStorage.removeItem(KEY_STORAGE);
    }
  }

  $("#togglePw").addEventListener("click", () => {
    const inp = $("#pwInput");
    const show = inp.type === "password";
    inp.type = show ? "text" : "password";
    $("#togglePw").textContent = show ? "Hide" : "Show";
  });

  $("#unlockForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const pw = $("#pwInput").value;
    const btn = $("#unlockBtn");
    const err = $("#gateErr");
    err.textContent = "";
    btn.disabled = true;
    btn.textContent = "Unlocking…";
    try {
      const m = await loadMeta();
      const { aesKey, raw } = await deriveKeyFromPassword(pw, m.salt, m.iterations);
      await unlockWithKey(aesKey);
      if ($("#rememberChk").checked) {
        localStorage.setItem(KEY_STORAGE, bytesToB64(raw));
      } else {
        localStorage.removeItem(KEY_STORAGE);
      }
      $("#pwInput").value = "";
    } catch {
      err.textContent = "Incorrect password";
      const card = document.querySelector(".gate-card");
      card.classList.remove("shake");
      void card.offsetWidth;
      card.classList.add("shake");
    } finally {
      btn.disabled = false;
      btn.textContent = "Unlock Vault";
    }
  });

  $("#lockBtn").addEventListener("click", () => {
    localStorage.removeItem(KEY_STORAGE);
    cryptoKey = null;
    catalog = null;
    $("#app").classList.add("hidden");
    $("#gate").classList.remove("hidden");
    $("#pwInput").focus();
  });

  $("#searchInput").addEventListener("input", (e) => {
    searchQ = e.target.value.trim().toLowerCase();
    renderGrid();
  });

  const GROUPS = [
    ["all", "All"],
    ["cozy", "Cozy 30s"],
    ["cozy_tt", "Cozy TT/YT"],
    ["split", "Split-Screen"],
    ["xmas", "Christmas VO"],
    ["viral", "Viral B-Roll"],
    ["holo", "AI 3D Holo"],
    ["door", "Door Flow"],
    ["wall", "Wall Flow"],
    ["cinematic", "Cinematic Zoom"],
    ["real", "Real Footage"],
    ["igkit", "IG Profile Kit"],
  ];

  function renderApp() {
    const items = catalog.items || [];
    $("#vaultCount").textContent = `${items.length} reels · encrypted`;
    const tabsEl = $("#tabs");
    tabsEl.innerHTML = GROUPS.map(([id, label]) => {
      if (id === "igkit") return `<button type="button" class="tab ${activeTab === id ? "active" : ""}" data-tab="igkit">IG Profile Kit</button>`;
      const n = id === "all" ? items.length : items.filter((x) => x.group === id).length;
      return `<button type="button" class="tab ${activeTab === id ? "active" : ""}" data-tab="${id}">${label} (${n})</button>`;
    }).join("");
    tabsEl.querySelectorAll(".tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.tab;
        tabsEl.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b === btn));
        btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        renderGrid();
      });
    });
    renderGrid();
  }

  let io = null;
  function ensureObserver() {
    if (io) io.disconnect();
    io = new IntersectionObserver((entries) => {
      for (const ent of entries) {
        if (!ent.isIntersecting) continue;
        const img = ent.target;
        io.unobserve(img);
        loadThumb(img.dataset.id, img.dataset.path, img);
      }
    }, { rootMargin: "240px" });
  }

  async function loadThumb(id, path, imgEl) {
    if (thumbCache.has(id)) {
      imgEl.src = thumbCache.get(id);
      imgEl.classList.add("loaded");
      return;
    }
    try {
      const r = await fetch(path);
      if (!r.ok) return;
      const plain = await decryptBuffer(await r.arrayBuffer(), cryptoKey);
      const url = URL.createObjectURL(new Blob([plain], { type: "image/jpeg" }));
      thumbCache.set(id, url);
      imgEl.src = url;
      imgEl.classList.add("loaded");
    } catch {}
  }

  function badgeClass(group) {
    if (group === "cozy") return "badge cozy";
    if (group === "cozy_tt") return "badge cozytt";
    if (group === "split") return "badge split";
    if (group === "xmas") return "badge xmas";
    if (group === "viral") return "badge viral";
    if (group === "holo") return "badge holo";
    if (group === "cinematic") return "badge cin";
    if (group === "real") return "badge real";
    if (group === "wall") return "badge wall";
    return "badge";
  }


  let pfpBlobCache = null;
  async function loadPfpBlob() {
    if (pfpBlobCache) return pfpBlobCache;
    const p = catalog?.ig_kit?.pfp_path;
    if (!p) return null;
    const r = await fetch(p);
    if (!r.ok) return null;
    const plain = await decryptBuffer(await r.arrayBuffer(), cryptoKey);
    const blob = new Blob([plain], { type: "image/png" });
    const url = URL.createObjectURL(blob);
    pfpBlobCache = { blob, url };
    return pfpBlobCache;
  }

  async function renderIgKit(grid) {
    const k = catalog?.ig_kit;
    if (!k) { grid.innerHTML = ""; return; }
    const fields = k.fields || [];
    const canShareFiles = !!(navigator.canShare && navigator.share);
    grid.innerHTML = `
      <div class="ig-kit">
        <div class="kit-card pfp-preview-wrap">
          <div class="ig-ring"><div class="ig-ring-inner"><img id="igPfpImg" class="pfp-img" alt="LightSpell Instagram Logo"></div></div>
          <div>
            <h2 style="margin:0;font-size:18px;">Instagram Profile Picture</h2>
            <p class="kit-hint" style="margin-top:4px;">1080×1080 · Circle-cropped safe · Mint 3D Cube</p>
          </div>
          <div style="display:flex;gap:8px;width:100%;">
            ${canShareFiles ? `<button type="button" id="sharePfpBtn" class="btn-primary" style="flex:1;">Save to Photos</button>` : ""}
            <button type="button" id="dlPfpBtn" class="${canShareFiles ? "btn-secondary" : "btn-primary"}" style="flex:1;">Download PNG</button>
          </div>
        </div>
        <div class="kit-card">
          <h2 style="margin:0;font-size:18px;">Copy-Paste Instagram Profile</h2>
          ${fields.map((f, idx) => `
            <div class="kit-field">
              <div class="kit-head">
                <span class="kit-label">${f.label}</span>
                <button type="button" class="btn-mini" data-copy-idx="${idx}">Copy</button>
              </div>
              <p class="kit-val">${f.value.replace(/&/g,"&amp;").replace(/</g,"&lt;")}</p>
              ${f.hint ? `<p class="kit-hint">${f.hint}</p>` : ""}
            </div>
          `).join("")}
        </div>
      </div>
    `;
    grid.querySelectorAll("[data-copy-idx]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const f = fields[Number(btn.dataset.copyIdx)];
        await copyText(f.value);
        showToast("Copied " + f.label);
      });
    });
    const entry = await loadPfpBlob();
    if (entry) {
      const img = $("#igPfpImg");
      if (img) img.src = entry.url;
      const dlBtn = $("#dlPfpBtn");
      if (dlBtn) dlBtn.addEventListener("click", () => {
        triggerDownload(entry.blob, "LightSpell_Instagram_Profile_Pic.png");
        showToast("Downloaded Profile Pic PNG");
      });
      const shBtn = $("#sharePfpBtn");
      if (shBtn) shBtn.addEventListener("click", async () => {
        const file = new File([entry.blob], "LightSpell_Instagram_Profile_Pic.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try { await navigator.share({ files: [file], title: "LightSpell Profile Picture" }); return; } catch {}
        }
        triggerDownload(entry.blob, "LightSpell_Instagram_Profile_Pic.png");
      });
    }
  }

  function renderGrid() {
    if (activeTab === "igkit") { renderIgKit($("#grid")); return; }
    const items = (catalog?.items || []).filter((it) => {
      if (activeTab !== "all" && it.group !== activeTab) return false;
      if (searchQ) {
        const hay = `${it.title} ${it.subtitle} ${it.badge} ${it.filename}`.toLowerCase();
        if (!hay.includes(searchQ)) return false;
      }
      return true;
    });
    const grid = $("#grid");
    ensureObserver();
    if (!items.length) {
      grid.innerHTML = `<p style="color:var(--muted);grid-column:1/-1;text-align:center;padding:40px 0;">No reels match.</p>`;
      return;
    }
    grid.innerHTML = items.map((it) => `
      <article class="card" data-id="${it.id}">
        <div class="thumb-wrap" data-play="${it.id}">
          <img class="thumb-img" data-id="${it.id}" data-path="${it.thumb}" alt="${it.title}">
          <div class="play-pill"><div class="play-circle">▶</div></div>
          <div class="thumb-pills">
            <span class="pill">${it.duration}s</span>
            <span class="pill">${it.size_mb} MB</span>
          </div>
        </div>
        <div class="card-body">
          <span class="${badgeClass(it.group)}">${it.badge}</span>
          <h3 class="card-title">${it.title}</h3>
          <p class="card-sub">${it.subtitle}</p>
          <div class="card-btns">
            <button type="button" class="btn-card primary" data-play="${it.id}">Watch</button>
            <button type="button" class="btn-card" data-dl="${it.id}">Save</button>
          </div>
        </div>
      </article>
    `).join("");

    grid.querySelectorAll(".thumb-img").forEach((img) => io.observe(img));
    grid.querySelectorAll("[data-play]").forEach((el) => {
      el.addEventListener("click", () => openModal(el.dataset.play));
    });
    grid.querySelectorAll("[data-dl]").forEach((el) => {
      el.addEventListener("click", () => quickSave(el.dataset.dl, el));
    });
  }

  async function getDecryptedVideo(item, onProgress) {
    if (videoBlobCache.has(item.id)) {
      return videoBlobCache.get(item.id);
    }
    const encBuf = await fetchWithProgress(item.video, onProgress);
    const plain = await decryptBuffer(encBuf, cryptoKey);
    const blob = new Blob([plain], { type: "video/mp4" });
    const url = URL.createObjectURL(blob);
    const entry = { blob, url };
    videoBlobCache.set(item.id, entry);
    return entry;
  }

  async function openModal(id) {
    const item = catalog.items.find((x) => x.id === id);
    if (!item) return;
    currentItem = item;
    $("#modalBadge").className = badgeClass(item.group);
    $("#modalBadge").textContent = `${item.badge} · ${item.duration}s · ${item.size_mb} MB`;
    $("#modalTitle").textContent = item.title;

    // Optional caption / DM box (for R1-R6 real footage reels)
    if (item.caption) {
      $("#modalCaption").textContent = item.caption;
      $("#modalCaptionBox").classList.remove("hidden");
      if (item.dm) {
        $("#modalKwLabel").textContent = item.keyword ? `DM Reply (Keyword: ${item.keyword})` : "DM Reply";
        $("#modalDm").textContent = item.dm;
        $("#modalDmWrap").classList.remove("hidden");
      } else {
        $("#modalDmWrap").classList.add("hidden");
      }
    } else {
      $("#modalCaptionBox").classList.add("hidden");
    }

    // Show native Share/Save to Photos button on iOS/mobile if supported
    const canShareFiles = !!(navigator.canShare && navigator.share);
    $("#shareBtn").classList.toggle("hidden", !canShareFiles);

    const player = $("#player");
    player.pause();
    player.removeAttribute("src");
    player.load();

    $("#modal").classList.remove("hidden");
    document.body.classList.add("modal-open");
    const mb = document.querySelector(".modal-body");
    if (mb) mb.scrollTop = 0;
    const loader = $("#playerLoader");
    const bar = $("#loaderBar");
    const ltxt = $("#loaderText");
    loader.classList.remove("hidden");
    bar.style.width = "6%";
    ltxt.textContent = `Decrypting ${item.size_mb} MB…`;

    try {
      const { url } = await getDecryptedVideo(item, (frac, got, total) => {
        bar.style.width = `${Math.max(8, Math.round(frac * 95))}%`;
        ltxt.textContent = `Loading ${(got / 1e6).toFixed(1)} / ${(total / 1e6).toFixed(1)} MB…`;
      });
      if (currentItem?.id !== item.id) return;
      bar.style.width = "100%";
      player.src = url;
      loader.classList.add("hidden");
      player.play().catch(() => {});
    } catch (e) {
      ltxt.textContent = "Failed to decrypt video.";
    }
  }

  function closeModal() {
    const player = $("#player");
    player.pause();
    player.removeAttribute("src");
    player.load();
    currentItem = null;
    $("#modal").classList.add("hidden");
    document.body.classList.remove("modal-open");
  }

  $("#modalClose").addEventListener("click", closeModal);
  $("#modalBackdrop").addEventListener("click", closeModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("#modal").classList.contains("hidden")) closeModal();
  });

  function triggerDownload(blob, filename) {
    const a = document.createElement("a");
    const u = URL.createObjectURL(blob);
    a.href = u;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
  }

  async function saveOrShare(item, preferShare) {
    showToast(`Preparing ${item.size_mb} MB MP4…`);
    const { blob } = await getDecryptedVideo(item);
    const file = new File([blob], item.filename, { type: "video/mp4" });
    if (preferShare && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: item.title });
        return;
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    triggerDownload(blob, item.filename);
    showToast("Downloaded " + item.filename);
  }

  async function quickSave(id, btn) {
    const item = catalog.items.find((x) => x.id === id);
    if (!item) return;
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = "…";
    try {
      await saveOrShare(item, true);
    } finally {
      btn.disabled = false;
      btn.textContent = orig;
    }
  }

  $("#shareBtn").addEventListener("click", () => currentItem && saveOrShare(currentItem, true));
  $("#downloadBtn").addEventListener("click", () => currentItem && saveOrShare(currentItem, false));
  $("#copyCapBtn").addEventListener("click", async () => {
    if (!currentItem?.caption) return;
    await copyText(currentItem.caption);
    showToast("Caption copied");
  });
  $("#copyDmBtn").addEventListener("click", async () => {
    if (!currentItem?.dm) return;
    await copyText(currentItem.dm);
    showToast("DM reply copied");
  });

  tryAutoUnlock();
})();
