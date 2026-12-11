(() => {
  const $ = (s) => document.querySelector(s);
  const KEY_STORAGE = "ls_vault_rawkey_v1";
  const USED_CAP_STORAGE = "ls_used_captions_v1";

  let cryptoKey = null;
  let meta = null;
  let catalog = null;
  let activeTab = "all";
  let capFilter = "all";
  let searchQ = "";
  let currentItem = null;
  const thumbCache = new Map();
  const videoBlobCache = new Map();

  function loadUsedCaps() {
    try { return new Set(JSON.parse(localStorage.getItem(USED_CAP_STORAGE) || "[]")); }
    catch { return new Set(); }
  }
  function saveUsedCaps(set) {
    try { localStorage.setItem(USED_CAP_STORAGE, JSON.stringify([...set])); } catch {}
  }

  const KEYWORD_CAPTIONS = [
    {
      id: "c01",
      num: "01",
      title: "No-Ladder Shortcut",
      band: "short",
      words: 39,
      cta: "line1",
      dmSend: true,
      lever: "DM-Send + Comments",
      caption: "Comment CHRISTMAS for the link to skip ladders and tangled christmas lights this year. One mini projector and your phone run 3D christmas projection on any wall, window, or house in 2 minutes. Send this to whoever hates decorating.\n\n#christmaslights #christmasprojector #projectionmapping #christmasdecor",
      alt: "Animated 3D christmas projection lighting up a dark surface using one mini projector and a smartphone with no ladders or tangled wires.",
      ocr: "skip ladders and tangled christmas lights in 2 mins",
      keywords: "christmas lights, mini projector, 3D christmas projection, no ladder"
    },
    {
      id: "c02",
      num: "02",
      title: "Drawer Mini-Projector Revival",
      band: "mid",
      words: 56,
      cta: "end",
      dmSend: false,
      lever: "Save + Utility",
      caption: "If you already own a mini projector collecting dust from movie night, pull it out for a diy christmas light show tonight.\n\nLightSpell works with any projector over HDMI or wireless with no laptop. Outline walls, windows, or house exteriors on your phone and pick from 94+ built-in 3D loops. Comment CHRISTMAS for the link.\n\n#miniprojector #christmasprojector #projectionmapping #christmasdiy",
      alt: "Everyday mini projector connected to a phone running a diy christmas light show with built-in 3D holiday projection loops.",
      ocr: "if you already own a mini projector, try this tonight",
      keywords: "mini projector, diy christmas light show, HDMI or wireless, no laptop"
    },
    {
      id: "c03",
      num: "03",
      title: "\"Not AI\" Real 3D Proof",
      band: "short",
      words: 36,
      cta: "end",
      dmSend: false,
      lever: "Loop + Comments",
      caption: "People keep asking if this 3D christmas projection is AI. Real christmas projection mapping from a phone and regular mini projector stays locked to the exact edges on any dark surface. Comment CHRISTMAS for the link.\n\n#christmasprojectionmapping #projectionmapping #videomapping #lightspell",
      alt: "Real 3D christmas projection mapping displayed cleanly inside exact surface edges from a smartphone and mini projector.",
      ocr: "not AI, real 3D christmas projection mapping",
      keywords: "3D christmas projection, christmas projection mapping, not AI, mini projector"
    },
    {
      id: "c04",
      num: "04",
      title: "Cozy After-Dark Mood",
      band: "short",
      words: 33,
      cta: "line1",
      dmSend: false,
      lever: "Save + Loop",
      caption: "Want cozy christmas projector vibes after dark? Comment CHRISTMAS for the link.\n\nPoint any mini projector at a wall, window, or house and play warm 3D holiday projection loops straight from your phone.\n\n#cozychristmas #christmasdecor #miniprojector #projectionmapping",
      alt: "Warm cozy christmas projector scene glowing after dark across a mapped surface straight from a mobile phone.",
      ocr: "cozy christmas projector vibes in 2 mins",
      keywords: "cozy christmas, christmas projector, mini projector, holiday projection"
    },
    {
      id: "c05",
      num: "05",
      title: "2-Step No-Laptop How-To",
      band: "mid",
      words: 60,
      cta: "end",
      dmSend: false,
      lever: "Save + Search",
      caption: "How to do christmas projection mapping at home in 2 minutes with no laptop.\n\nPlug your iPhone, iPad, or Android into any mini projector over HDMI or wireless. Open LightSpell, drag the corners to fit your wall, window, or house, and tap any of the 94+ 3D Christmas loops. Save this for weekend decorating and comment CHRISTMAS for the link.\n\n#christmasdiy #projectionmapping #videomapping #christmasprojector",
      alt: "Step-by-step christmas projection mapping at home setup showing a phone and mini projector running 3D holiday loops without a laptop.",
      ocr: "how to do christmas projection mapping in 2 steps",
      keywords: "christmas projection mapping, projection mapping at home, no laptop, how to"
    },
    {
      id: "c06",
      num: "06",
      title: "Renter, Apartment & HOA Zero-Damage",
      band: "mid",
      words: 59,
      cta: "line1",
      dmSend: true,
      lever: "DM-Send + Save",
      caption: "Renting an apartment or stuck with strict HOA rules? Comment CHRISTMAS for the link.\n\nMost apartment christmas decor eats up closet space all year or leaves nail holes behind. This christmas projector app maps indoors or outdoors with zero nails, zero outdoor outlets, and zero storage bins in January. Send this to a friend who hates packing boxes away.\n\n#apartmentdecor #christmasdecor #holidaydecor #miniprojector",
      alt: "Renter-friendly apartment christmas decor projected cleanly onto a dark surface with zero nails, outlets, or storage boxes.",
      ocr: "zero nails, zero HOA drama, zero january storage bins",
      keywords: "apartment christmas decor, renter friendly, HOA rules, christmas projector app"
    },
    {
      id: "c07",
      num: "07",
      title: "Weekend Flex + Partner DM Ping",
      band: "short",
      words: 38,
      cta: "end",
      dmSend: true,
      lever: "DM-Send",
      caption: "Everyone thinks this christmas light show took all weekend. Really it's one mini projector and your phone mapping whatever surface you point it at in 2 minutes. Send this to your partner and comment CHRISTMAS for the link.\n\n#christmaslights #christmasprojectionmapping #holidaydecor #lightspell",
      alt: "Glowing christmas light show mapped onto a dark surface in two minutes using one mini projector and the LightSpell phone app.",
      ocr: "looks like all weekend, took 2 mins from my phone",
      keywords: "christmas light show, mini projector, in 2 minutes, partner share"
    },
    {
      id: "c08",
      num: "08",
      title: "94+ Built-In Loops vs $300 Software",
      band: "mid",
      words: 67,
      cta: "end",
      dmSend: false,
      lever: "Search + Utility",
      caption: "Desktop projection mapping software costs $300+ and still leaves you hunting down christmas projector videos one pack at a time.\n\nLightSpell puts a full projection mapping app on iPhone, iPad, or Android with 94+ built-in 3D holiday loops already inside. Point any mini projector at an indoor wall, front window, or house, drag the corners in 2 steps, and hit play. Comment CHRISTMAS for the link.\n\n#projectionmapping #christmasprojectionmapping #christmasprojector #lightspell",
      alt: "Mobile projection mapping app on iPhone and Android playing built-in 3D christmas projector videos without desktop software.",
      ocr: "skip $300 desktop mapping software and per-pack video fees",
      keywords: "projection mapping software, christmas projector videos, projection mapping app"
    },
    {
      id: "c09",
      num: "09",
      title: "Kids & Family Holiday Magic",
      band: "short",
      words: 37,
      cta: "line1",
      dmSend: true,
      lever: "DM-Send (Parents)",
      caption: "Need a christmas projector trick the kids won't stop watching? Comment CHRISTMAS for the link.\n\nRun 94+ animated 3D christmas projection loops onto walls, windows, or outside surfaces straight from your phone. Send this to another parent.\n\n#christmasprojector #cozychristmas #christmasdecor #holidaydecor",
      alt: "Animated 3D christmas projector holiday loop lighting up a dark surface for family Christmas magic from a smartphone.",
      ocr: "christmas projector trick that keeps kids glued all night",
      keywords: "christmas projector, 3D christmas projection loops, family kids magic"
    },
    {
      id: "c10",
      num: "10",
      title: "Quiet Seamless Loop Mood",
      band: "short",
      words: 32,
      cta: "end",
      dmSend: false,
      lever: "Watch-Time Loop",
      caption: "Sometimes a quiet 3D christmas projection loop beats every loud decoration in the store. One mini projector and your phone cover any dark wall, window, or house. Comment CHRISTMAS for the link.\n\n#cozychristmas #christmasprojectionmapping #miniprojector #lightspell",
      alt: "Seamless 3D christmas projection loop softly illuminating a dark holiday surface using a mini projector and phone.",
      ocr: "quiet 3D christmas projection loop from one phone",
      keywords: "3D christmas projection loop, mini projector, cozy christmas"
    },
    {
      id: "c11",
      num: "11",
      title: "Mid-Dec Last-Minute 2-Min Save",
      band: "mid",
      words: 60,
      cta: "line1",
      dmSend: true,
      lever: "DM-Send + Urgency",
      caption: "Still haven't put up christmas lights and the holidays are right here? Comment CHRISTMAS for the link.\n\nSkip the freezing weather, broken bulbs, and tangled cords. Connect your iPhone or Android to any mini projector, trace any surface indoors or out in 2 steps, and launch a full christmas light show tonight. Send this to whoever procrastinates decorating every year.\n\n#christmaslights #christmasdiy #miniprojector #christmasdecor",
      alt: "Fast last-minute christmas lights projection mapping setup running an animated holiday light show from a phone and mini projector.",
      ocr: "still no christmas lights up? try this 2-min setup",
      keywords: "christmas lights, christmas light show, mini projector, last minute"
    },
    {
      id: "c12",
      num: "12",
      title: "Cheap Projector Reality Check",
      band: "short",
      words: 37,
      cta: "end",
      dmSend: false,
      lever: "Utility + Comments",
      caption: "You don't need a $2,000 laser rig for christmas projection mapping at home. Any cheap mini projector plugged into your phone runs 3D holiday visuals on any wall, window, or house. Comment CHRISTMAS for the link.\n\n#miniprojector #videomapping #christmasprojector #projectionmapping",
      alt: "Budget mini projector running real 3D christmas projection mapping at home directly from a connected smartphone.",
      ocr: "any cheap mini projector + phone = christmas light show",
      keywords: "christmas projection mapping at home, cheap mini projector, budget"
    },
    {
      id: "c13",
      num: "13",
      title: "Exact-Edge 3D Masking (Zero Spill)",
      band: "mid",
      words: 58,
      cta: "end",
      dmSend: false,
      lever: "Save + Search",
      caption: "Regular holiday projector lights splash a sloppy rectangle everywhere. That's why projection mapping looks like a real 3D optical illusion instead.\n\nInside LightSpell, you drag 4 corners on your phone so the animation only lights up the exact edges you pick. Zero laptop, works with any mini projector, and comes with 94+ loops. Comment CHRISTMAS for the link.\n\n#projectionmapping #videomapping #christmasdiy #lightspell",
      alt: "Clean 3D optical illusion projection mapping masked to exact surface boundaries using the LightSpell mobile app and a mini projector.",
      ocr: "why projection mapping looks 3D (zero messy light spill)",
      keywords: "holiday projector, projection mapping, 3D optical illusion, mini projector"
    },
    {
      id: "c14",
      num: "14",
      title: "7-Day Free Trial App Discovery",
      band: "short",
      words: 38,
      cta: "line1",
      dmSend: false,
      lever: "Search + App Installs",
      caption: "Looking for a projection mapping app for iPhone or Android? Comment CHRISTMAS for the link.\n\nLightSpell gives you a 7-day free trial and 94+ 3D christmas projector loops for any wall, window, or house, no laptop needed.\n\n#projectionmapping #christmasprojector #holidaydecor #lightspell",
      alt: "LightSpell christmas projector and projection mapping app for iPhone and Android displaying 3D holiday animations with no laptop.",
      ocr: "projection mapping app for iphone and android (7-day trial)",
      keywords: "projection mapping app, iPhone or Android, 7-day free trial, christmas projector"
    },
    {
      id: "c15",
      num: "15",
      title: "Unplug One Cord in January",
      band: "mid",
      words: 63,
      cta: "end",
      dmSend: true,
      lever: "DM-Send + Relatability",
      caption: "January takedown is the worst part of christmas decor. Packing tangled cords and giant plastic tubs back into storage ruins the whole vibe.\n\nWith christmas projection mapping on your phone, you run 3D holiday visuals indoors or outside all month, then unplug one cord when the season ends. Send this to whoever always gets stuck cleaning up and comment CHRISTMAS for the link.\n\n#christmasdecor #christmaslights #miniprojector #christmasprojectionmapping",
      alt: "Easy christmas decor created with smartphone christmas projection mapping that packs away by unplugging a single mini projector cord.",
      ocr: "january takedown = unplug 1 cord and you're done",
      keywords: "christmas decor, christmas projection mapping, january takedown, unplug one cord"
    }
  ];

  const MANYCHAT_QUICK = [
    { label: "Global Bio Link", value: "https://lightspell.app" },
    { label: "Global iOS App Store", value: "https://apps.apple.com/app/id6842616167" },
    { label: "ManyChat DM #1 (No URL)", value: "hey! glad you liked the christmas projection reel. quick one so I send the right store link, are you on iPhone/iPad or Android?" },
    { label: "ManyChat DM #2 (iOS Link)", value: "here you go! grab LightSpell on iPhone/iPad here (7-day free trial, works with any mini projector over HDMI or AirPlay): https://apps.apple.com/app/id6842616167" }
  ];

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
    ["painting", "Painting Loops"],
    ["tiles", "Tile Games"],
    ["captions", "Keyword Captions"],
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
    $("#vaultCount").textContent = `${items.length} reels · 15 captions · encrypted`;
    const tabsEl = $("#tabs");
    tabsEl.innerHTML = GROUPS.map(([id, label]) => {
      if (id === "igkit") return `<button type="button" class="tab ${activeTab === id ? "active" : ""}" data-tab="igkit">IG Profile Kit</button>`;
      if (id === "captions") return `<button type="button" class="tab ${activeTab === id ? "active" : ""}" data-tab="captions">Keyword Captions (${KEYWORD_CAPTIONS.length})</button>`;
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
    if (group === "painting") return "badge painting";
    if (group === "tiles") return "badge tiles";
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

  function escHtml(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function renderCaptions(grid) {
    const used = loadUsedCaps();
    const filtered = KEYWORD_CAPTIONS.filter((c) => {
      if (capFilter === "dm" && !c.dmSend) return false;
      if (capFilter === "short" && c.band !== "short") return false;
      if (capFilter === "mid" && c.band !== "mid") return false;
      if (capFilter === "line1" && c.cta !== "line1") return false;
      if (capFilter === "unused" && used.has(c.id)) return false;
      if (searchQ) {
        const hay = `${c.num} ${c.title} ${c.lever} ${c.caption} ${c.alt} ${c.ocr} ${c.keywords}`.toLowerCase();
        if (!hay.includes(searchQ)) return false;
      }
      return true;
    });

    const unusedCount = KEYWORD_CAPTIONS.length - used.size;
    const filters = [
      ["all", `All (${KEYWORD_CAPTIONS.length})`],
      ["unused", `Unused (${unusedCount})`],
      ["dm", `DM-Send (${KEYWORD_CAPTIONS.filter((c) => c.dmSend).length})`],
      ["short", `Short 32-39w (${KEYWORD_CAPTIONS.filter((c) => c.band === "short").length})`],
      ["mid", `Mid 56-67w (${KEYWORD_CAPTIONS.filter((c) => c.band === "mid").length})`],
      ["line1", `Line-1 CTA (${KEYWORD_CAPTIONS.filter((c) => c.cta === "line1").length})`],
    ];

    grid.innerHTML = `
      <div class="cap-section">
        <div class="cap-toolbar">
          <div class="cap-toolbar-top">
            <div>
              <h2 class="cap-toolbar-title">15 Universal Christmas Keyword Captions</h2>
              <p class="cap-toolbar-sub">Works on every LightSpell Christmas Reel · First-125c IG SEO · 4 unique tags · Comment CHRISTMAS for link · ${unusedCount} unused</p>
            </div>
            <div class="cap-toolbar-actions">
              <button type="button" id="copyNextCapBtn" class="btn-primary" style="padding:9px 14px;min-height:38px;font-size:13px;">Copy Next Unused</button>
              ${used.size ? `<button type="button" id="resetUsedBtn" class="btn-ghost">Reset Used (${used.size})</button>` : ""}
            </div>
          </div>
          <div class="cap-filters">
            ${filters.map(([fid, flabel]) => `<button type="button" class="cap-chip ${capFilter === fid ? "active" : ""}" data-cap-filter="${fid}">${flabel}</button>`).join("")}
          </div>
          <div class="cap-quick-bar">
            ${MANYCHAT_QUICK.map((q, i) => `
              <div class="cap-quick-card">
                <div class="kit-head">
                  <span class="kit-label">${escHtml(q.label)}</span>
                  <button type="button" class="btn-mini" data-quick-idx="${i}">Copy</button>
                </div>
                <p class="cap-quick-val">${escHtml(q.value)}</p>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="cap-grid">
          ${filtered.length ? filtered.map((c) => {
            const isUsed = used.has(c.id);
            return `
              <article class="cap-card ${isUsed ? "used" : ""}" data-cap-id="${c.id}">
                <div class="cap-card-head">
                  <div class="cap-card-title-wrap">
                    <div class="cap-num-row">
                      <span class="cap-num">#${c.num}</span>
                      <span class="cap-tag ${c.dmSend ? "dm" : ""}">${escHtml(c.lever)}</span>
                      <span class="cap-tag ${c.cta === "line1" ? "line1" : ""}">${c.words}w · ${c.cta === "line1" ? "Line-1 CTA" : "End CTA"}</span>
                    </div>
                    <h3 class="cap-title">${escHtml(c.title)}</h3>
                  </div>
                  <button type="button" class="cap-used-btn ${isUsed ? "active" : ""}" data-toggle-used="${c.id}">${isUsed ? "Used ✓" : "Mark Used"}</button>
                </div>
                <p class="cap-body">${escHtml(c.caption)}</p>
                <div class="cap-meta-block">
                  <div class="cap-meta-row">
                    <p class="cap-meta-text"><strong>0-3s Hook:</strong> ${escHtml(c.ocr)}</p>
                    <button type="button" class="btn-mini" data-copy-ocr="${c.id}">Copy</button>
                  </div>
                  <div class="cap-meta-row">
                    <p class="cap-meta-text"><strong>Alt Text:</strong> ${escHtml(c.alt)}</p>
                    <button type="button" class="btn-mini" data-copy-alt="${c.id}">Copy</button>
                  </div>
                </div>
                <div class="cap-actions">
                  <button type="button" class="btn-primary" data-copy-cap="${c.id}">Copy Caption + Tags</button>
                </div>
              </article>
            `;
          }).join("") : `<p style="color:var(--muted);grid-column:1/-1;text-align:center;padding:30px 0;">No captions match that filter.</p>`}
        </div>
      </div>
    `;

    grid.querySelectorAll("[data-cap-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        capFilter = btn.dataset.capFilter;
        renderCaptions(grid);
      });
    });
    grid.querySelectorAll("[data-quick-idx]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const q = MANYCHAT_QUICK[Number(btn.dataset.quickIdx)];
        await copyText(q.value);
        showToast("Copied " + q.label);
      });
    });
    const nextBtn = $("#copyNextCapBtn");
    if (nextBtn) {
      nextBtn.addEventListener("click", async () => {
        const pick = KEYWORD_CAPTIONS.find((c) => !used.has(c.id)) || KEYWORD_CAPTIONS[0];
        await copyText(pick.caption);
        used.add(pick.id);
        saveUsedCaps(used);
        showToast(`Copied #${pick.num} ${pick.title} (marked used)`);
        renderCaptions(grid);
      });
    }
    const resetBtn = $("#resetUsedBtn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        saveUsedCaps(new Set());
        showToast("Reset used captions");
        renderCaptions(grid);
      });
    }
    grid.querySelectorAll("[data-toggle-used]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.toggleUsed;
        if (used.has(id)) used.delete(id); else used.add(id);
        saveUsedCaps(used);
        renderCaptions(grid);
      });
    });
    grid.querySelectorAll("[data-copy-cap]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const c = KEYWORD_CAPTIONS.find((x) => x.id === btn.dataset.copyCap);
        if (!c) return;
        await copyText(c.caption);
        btn.textContent = "Copied ✓";
        showToast(`Copied #${c.num} caption`);
        setTimeout(() => { btn.textContent = "Copy Caption + Tags"; }, 1600);
      });
    });
    grid.querySelectorAll("[data-copy-ocr]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const c = KEYWORD_CAPTIONS.find((x) => x.id === btn.dataset.copyOcr);
        if (!c) return;
        await copyText(c.ocr);
        showToast(`Copied #${c.num} 0-3s hook`);
      });
    });
    grid.querySelectorAll("[data-copy-alt]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const c = KEYWORD_CAPTIONS.find((x) => x.id === btn.dataset.copyAlt);
        if (!c) return;
        await copyText(c.alt);
        showToast(`Copied #${c.num} Alt Text`);
      });
    });
  }

  function renderGrid() {
    if (activeTab === "captions") { renderCaptions($("#grid")); return; }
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
