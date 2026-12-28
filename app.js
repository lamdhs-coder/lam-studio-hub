(() => {
  const BATCH_SIZE = 24;
  const RECENT_KEY = "lam_studio_recent_v1";

  const state = {
    apps: [],
    category: "all",
    query: "",
    visibleLimit: BATCH_SIZE,
  };

  const els = {
    stats: document.getElementById("stats-pill"),
    featured: document.getElementById("featured-section"),
    recentSec: document.getElementById("recent-section"),
    recentList: document.getElementById("recent-list"),
    search: document.getElementById("search-input"),
    tabs: document.getElementById("category-tabs"),
    grid: document.getElementById("apps-grid"),
    empty: document.getElementById("empty-state"),
    resetBtn: document.getElementById("reset-filter-btn"),
    loadMoreWrap: document.getElementById("load-more-wrap"),
    loadMoreBtn: document.getElementById("load-more-btn"),
    meta: document.getElementById("hub-meta"),
    toast: document.getElementById("toast"),
  };

  const CATEGORY_LABELS = {
    all: "Tất cả",
    game: "Game",
    app: "Ứng dụng",
    tool: "Công cụ",
  };

  function norm(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase()
      .trim();
  }

  function esc(str) {
    return String(str || "").replace(/[&<>"']/g, (ch) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
    ));
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { els.toast.hidden = true; }, 2200);
  }

  function getRecentIds() {
    try {
      const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch { return []; }
  }

  function recordRecent(id) {
    try {
      const next = [id, ...getRecentIds().filter((x) => x !== id)].slice(0, 5);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      renderRecent();
    } catch { /* ignore storage quota errors */ }
  }

  function renderRecent() {
    const ids = getRecentIds();
    const map = new Map(state.apps.map((a) => [a.id, a]));
    const items = ids.map((id) => map.get(id)).filter(Boolean);
    if (!items.length) {
      els.recentSec.hidden = true;
      return;
    }
    els.recentSec.hidden = false;
    els.recentList.innerHTML = items.map((app) =>
      `<a class="recent-pill" href="${esc(app.url)}" target="_blank" rel="noopener" data-open="${esc(app.id)}">${esc(app.title)} ↗</a>`
    ).join("");
  }

  function renderFeatured() {
    const feat = state.apps.find((a) => a.featured) || state.apps[0];
    if (!feat) {
      els.featured.hidden = true;
      return;
    }
    els.featured.hidden = false;
    const tags = (feat.tags || []).slice(0, 4).map((t) => `<span class="chip">${esc(t)}</span>`).join("");
    const thumbHtml = feat.thumb
      ? `<img src="${esc(feat.thumb)}" alt="${esc(feat.title)}" loading="eager" decoding="async" />`
      : `<div class="card-thumb-fallback">${esc(feat.title.slice(0, 2).toUpperCase())}</div>`;
    els.featured.innerHTML = `
      <div class="featured-media">${thumbHtml}</div>
      <div class="featured-body">
        <div class="badge-row">
          <span class="chip chip-gold">Nổi bật</span>
          <span class="chip chip-live">${esc(feat.status || "Đang hoạt động")}</span>
          ${tags}
        </div>
        <h2 class="featured-title">${esc(feat.title)}</h2>
        <p class="featured-desc">${esc(feat.description || feat.tagline || "")}</p>
        <div class="actions-row">
          <a class="btn btn-primary" href="${esc(feat.url)}" target="_blank" rel="noopener" data-open="${esc(feat.id)}">Chơi / Mở ngay ↗</a>
          <button class="btn btn-secondary" type="button" data-copy="${esc(feat.url)}">Sao chép link</button>
        </div>
      </div>
    `;
  }

  function renderTabs() {
    const counts = { all: state.apps.length };
    for (const a of state.apps) {
      const c = a.category || "app";
      counts[c] = (counts[c] || 0) + 1;
    }
    const keys = ["all", ...Object.keys(counts).filter((k) => k !== "all")];
    els.tabs.innerHTML = keys.map((k) => {
      const label = CATEGORY_LABELS[k] || k;
      const active = state.category === k ? " active" : "";
      return `<button class="tab-btn${active}" type="button" role="tab" aria-selected="${state.category === k}" data-cat="${esc(k)}">${esc(label)} (${counts[k]})</button>`;
    }).join("");
  }

  function getFiltered() {
    const q = norm(state.query);
    return state.apps.filter((app) => {
      if (state.category !== "all" && (app.category || "app") !== state.category) return false;
      if (!q) return true;
      const hay = norm([app.title, app.tagline, app.description, ...(app.tags || [])].join(" "));
      return hay.includes(q);
    });
  }

  function renderGrid() {
    const list = getFiltered();
    const slice = list.slice(0, state.visibleLimit);
    els.empty.hidden = list.length > 0;
    els.loadMoreWrap.hidden = list.length <= state.visibleLimit;

    els.grid.innerHTML = slice.map((app) => {
      const thumb = app.thumb
        ? `<img src="${esc(app.thumb)}" alt="${esc(app.title)}" loading="lazy" decoding="async" />`
        : `<div class="card-thumb-fallback">${esc(app.title.slice(0, 2).toUpperCase())}</div>`;
      const catLabel = CATEGORY_LABELS[app.category] || app.category || "Ứng dụng";
      const plat = (app.platforms || ["Web"]).join(" • ");
      return `
        <article class="card">
          <div class="card-thumb">
            ${thumb}
            <span class="card-cat-float">${esc(catLabel)}</span>
          </div>
          <div class="card-body">
            <div class="badge-row">
              <span class="chip chip-live">${esc(app.status || "Đang hoạt động")}</span>
              <span class="chip">${esc(plat)}</span>
            </div>
            <h3 class="card-title">${esc(app.title)}</h3>
            <p class="card-desc">${esc(app.tagline || app.description || "")}</p>
            <div class="card-actions">
              <a class="btn btn-primary" href="${esc(app.url)}" target="_blank" rel="noopener" data-open="${esc(app.id)}">Chơi / Mở ngay ↗</a>
              <button class="btn btn-secondary" type="button" data-copy="${esc(app.url)}" title="Sao chép đường dẫn">Link</button>
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  document.addEventListener("click", (e) => {
    const catBtn = e.target.closest("[data-cat]");
    if (catBtn) {
      state.category = catBtn.dataset.cat;
      state.visibleLimit = BATCH_SIZE;
      renderTabs();
      renderGrid();
      return;
    }
    const openLink = e.target.closest("[data-open]");
    if (openLink) {
      recordRecent(openLink.dataset.open);
      return;
    }
    const copyBtn = e.target.closest("[data-copy]");
    if (copyBtn) {
      const url = new URL(copyBtn.dataset.copy, window.location.href).href;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(() => showToast("Đã sao chép link: " + url));
      } else {
        showToast(url);
      }
    }
  });

  let searchTimer = null;
  els.search.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.query = els.search.value;
      state.visibleLimit = BATCH_SIZE;
      renderGrid();
    }, 100);
  });

  els.resetBtn.addEventListener("click", () => {
    state.category = "all";
    state.query = "";
    state.visibleLimit = BATCH_SIZE;
    els.search.value = "";
    renderTabs();
    renderGrid();
  });

  els.loadMoreBtn.addEventListener("click", () => {
    state.visibleLimit += BATCH_SIZE;
    renderGrid();
  });

  async function init() {
    try {
      const res = await fetch("./apps.json", { cache: "no-cache" });
      const data = await res.json();
      state.apps = Array.isArray(data.apps) ? data.apps : [];
      els.stats.textContent = `${state.apps.length} dự án đang sẵn sàng`;
      els.meta.textContent = data.updated ? `Cập nhật: ${data.updated}` : "";
      renderFeatured();
      renderRecent();
      renderTabs();
      renderGrid();
    } catch {
      els.stats.textContent = "Lỗi tải danh sách";
      els.grid.innerHTML = `<p style="color:#fca5a5">Không tải được apps.json. Hãy mở qua HTTP server (scripts/dev.ps1).</p>`;
    }
  }

  init();
})();
