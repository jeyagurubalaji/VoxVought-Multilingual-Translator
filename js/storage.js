/**
 * Theme, Translation History & Favorites (localStorage)
 */

const STORAGE_KEYS = {
  THEME: "voxvought_theme",
  HISTORY: "voxvought_history",
  FAVORITES: "voxvought_favorites",
};

const MAX_HISTORY_ITEMS = 30;

function getSavedList(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function setSavedList(key, items) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch (err) {
    console.warn("Storage write failed:", err);
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* ========== THEME ========== */

function applyTheme(theme) {
  const isLight = theme === "light";
  document.documentElement.setAttribute("data-theme", isLight ? "light" : "dark");

  const themeBtn = document.getElementById("themeToggleBtn");
  if (themeBtn) {
    themeBtn.textContent = isLight ? "🌙" : "☀️";
    themeBtn.title = isLight ? "Switch to dark mode" : "Switch to light mode";
    themeBtn.setAttribute(
      "aria-label",
      isLight ? "Switch to dark mode" : "Switch to light mode"
    );
  }
}

function initTheme() {
  const saved = localStorage.getItem(STORAGE_KEYS.THEME) || "dark";
  applyTheme(saved);

  const themeBtn = document.getElementById("themeToggleBtn");
  themeBtn?.addEventListener("click", () => {
    const current =
      document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    const next = current === "light" ? "dark" : "light";
    localStorage.setItem(STORAGE_KEYS.THEME, next);
    applyTheme(next);
  });
}

/* ========== HISTORY & FAVORITES ========== */

function isSameEntry(a, b) {
  return (
    a.source === b.source &&
    a.translated === b.translated &&
    a.from === b.from &&
    a.to === b.to &&
    (a.mode || "text") === (b.mode || "text")
  );
}

function isFavoriteEntry(entry) {
  const favs = getSavedList(STORAGE_KEYS.FAVORITES);
  return favs.some((item) => isSameEntry(item, entry));
}

function addTranslationHistory(entry) {
  if (!entry?.source || !entry?.translated) return null;

  const cleanEntry = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    mode: entry.mode || "text",
    from: entry.from || "auto",
    to: entry.to || "en",
    source: entry.source.trim(),
    translated: entry.translated.trim(),
    createdAt: new Date().toISOString(),
  };

  let history = getSavedList(STORAGE_KEYS.HISTORY);
  history = history.filter((item) => !isSameEntry(item, cleanEntry));
  history.unshift(cleanEntry);
  if (history.length > MAX_HISTORY_ITEMS) {
    history = history.slice(0, MAX_HISTORY_ITEMS);
  }

  setSavedList(STORAGE_KEYS.HISTORY, history);
  renderSavedLists();
  updateFavoriteButtons();
  return cleanEntry;
}

function toggleFavoriteEntry(entry) {
  if (!entry?.source || !entry?.translated) return false;

  let favs = getSavedList(STORAGE_KEYS.FAVORITES);
  const existingIndex = favs.findIndex((item) => isSameEntry(item, entry));

  let added = false;
  if (existingIndex >= 0) {
    favs.splice(existingIndex, 1);
    added = false;
  } else {
    favs.unshift({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      mode: entry.mode || "text",
      from: entry.from || "auto",
      to: entry.to || "en",
      source: entry.source.trim(),
      translated: entry.translated.trim(),
      createdAt: new Date().toISOString(),
    });
    added = true;
  }

  setSavedList(STORAGE_KEYS.FAVORITES, favs);
  renderSavedLists();
  updateFavoriteButtons();
  return added;
}

function updateFavoriteButtons() {
  // Text mode favorite button
  const textFavBtn = document.getElementById("favBtn");
  const sourceText = document.getElementById("sourceText");
  const sourceLang = document.getElementById("sourceLang");
  const targetLang = document.getElementById("targetLang");

  if (textFavBtn && typeof currentTranslation !== "undefined") {
    const active =
      !!currentTranslation &&
      isFavoriteEntry({
        mode: "text",
        from: sourceLang?.value || "auto",
        to: targetLang?.value || "en",
        source: sourceText?.value.trim() || "",
        translated: currentTranslation,
      });
    textFavBtn.textContent = active ? "★ Favorited" : "☆ Favorite";
    textFavBtn.classList.toggle("is-fav", active);
  }

  // Document mode favorite button
  const docFavBtn = document.getElementById("docFavBtn");
  const docSourceText = document.getElementById("docSourceText");
  const docOutputText = document.getElementById("docOutputText");

  if (docFavBtn && docOutputText) {
    const docTranslated = docOutputText.textContent || "";
    const hasDocOutput =
      docTranslated && !docOutputText.querySelector(".placeholder-text");
    const active =
      hasDocOutput &&
      isFavoriteEntry({
        mode: "document",
        from: sourceLang?.value || "auto",
        to: targetLang?.value || "en",
        source: docSourceText?.value.trim() || "",
        translated: docTranslated,
      });
    docFavBtn.textContent = active ? "★ Favorited" : "☆ Favorite";
    docFavBtn.classList.toggle("is-fav", active);
  }
}

function loadSavedItemIntoEditor(item) {
  const sourceLang = document.getElementById("sourceLang");
  const targetLang = document.getElementById("targetLang");

  if (sourceLang && item.from) sourceLang.value = item.from;
  if (targetLang && item.to) targetLang.value = item.to;

  if (item.mode === "document") {
    window.switchMode?.("document");
    const docSourceText = document.getElementById("docSourceText");
    const docOutputText = document.getElementById("docOutputText");
    const docCopyBtn = document.getElementById("docCopyBtn");
    const docDownloadBtn = document.getElementById("docDownloadBtn");
    const docFavBtn = document.getElementById("docFavBtn");

    if (docSourceText) docSourceText.value = item.source;
    if (docOutputText) docOutputText.textContent = item.translated;
    if (docCopyBtn) docCopyBtn.disabled = false;
    if (docDownloadBtn) docDownloadBtn.disabled = false;
    if (docFavBtn) docFavBtn.disabled = false;
  } else {
    window.switchMode?.("text");
    const sourceText = document.getElementById("sourceText");
    const outputArea = document.getElementById("outputArea");
    const copyBtn = document.getElementById("copyBtn");
    const favBtn = document.getElementById("favBtn");

    if (sourceText) sourceText.value = item.source;
    if (outputArea) outputArea.textContent = item.translated;
    if (typeof currentTranslation !== "undefined") {
      currentTranslation = item.translated;
    }
    if (copyBtn) copyBtn.disabled = false;
    if (favBtn) favBtn.disabled = false;
    updateCharCount();
  }

  updateFavoriteButtons();
  setStatus("Loaded saved translation", "success");
  setTimeout(() => setStatus(""), 2000);
}

function formatLangPair(from, to) {
  const fromLabel = from === "auto" ? "Auto" : getLangName(from) || from;
  const toLabel = getLangName(to) || to;
  return `${fromLabel} → ${toLabel}`;
}

function renderSavedCards(containerId, items, type) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!items.length) {
    container.innerHTML =
      type === "favorites"
        ? `<p class="empty-saved">No favorites yet. Click <strong>☆ Favorite</strong> on any translation to save it here.</p>`
        : `<p class="empty-saved">No translation history yet. Translate text or a document to see it here.</p>`;
    return;
  }

  container.innerHTML = items
    .map((item) => {
      const favActive = isFavoriteEntry(item);
      const modeBadge = item.mode === "document" ? "📄 Document" : "📝 Text";
      const pair = formatLangPair(item.from, item.to);
      const previewSource =
        item.source.length > 140 ? item.source.slice(0, 140) + "…" : item.source;
      const previewTrans =
        item.translated.length > 140
          ? item.translated.slice(0, 140) + "…"
          : item.translated;

      return `
        <div class="saved-card" data-id="${escapeHtml(item.id)}" data-type="${type}">
          <div class="saved-card-top">
            <span class="saved-meta">${modeBadge} • ${escapeHtml(pair)}</span>
            <div class="saved-card-actions">
              <button class="icon-mini-btn" data-action="load" title="Open in editor">Open</button>
              <button class="icon-mini-btn ${favActive ? "active-star" : ""}" data-action="fav" title="${favActive ? "Remove favorite" : "Add to favorites"}">${favActive ? "★" : "☆"}</button>
              <button class="icon-mini-btn danger" data-action="delete" title="Delete">✕</button>
            </div>
          </div>
          <p class="saved-source">${escapeHtml(previewSource)}</p>
          <p class="saved-translated">${escapeHtml(previewTrans)}</p>
        </div>
      `;
    })
    .join("");
}

function renderSavedLists() {
  const history = getSavedList(STORAGE_KEYS.HISTORY);
  const favorites = getSavedList(STORAGE_KEYS.FAVORITES);

  const historyBadge = document.getElementById("historyCountBadge");
  const favBadge = document.getElementById("favCountBadge");
  if (historyBadge) historyBadge.textContent = history.length;
  if (favBadge) favBadge.textContent = favorites.length;

  renderSavedCards("historyList", history, "history");
  renderSavedCards("favoritesList", favorites, "favorites");
}

function initStorageFeatures() {
  initTheme();
  renderSavedLists();

  function handleSavedListClick(e) {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;

    const card = btn.closest(".saved-card");
    if (!card) return;

    const id = card.dataset.id;
    const listType = card.dataset.type;
    const key =
      listType === "favorites" ? STORAGE_KEYS.FAVORITES : STORAGE_KEYS.HISTORY;
    const list = getSavedList(key);
    const item = list.find((entry) => entry.id === id);
    if (!item) return;

    const action = btn.dataset.action;
    if (action === "load") {
      loadSavedItemIntoEditor(item);
    } else if (action === "fav") {
      const added = toggleFavoriteEntry(item);
      setStatus(added ? "Added to favorites" : "Removed from favorites", "success");
      setTimeout(() => setStatus(""), 1800);
    } else if (action === "delete") {
      const updated = list.filter((entry) => entry.id !== id);
      setSavedList(key, updated);
      renderSavedLists();
      updateFavoriteButtons();
    }
  }

  document.getElementById("historyList")?.addEventListener("click", handleSavedListClick);
  document.getElementById("favoritesList")?.addEventListener("click", handleSavedListClick);

  document.getElementById("clearHistoryBtn")?.addEventListener("click", () => {
    setSavedList(STORAGE_KEYS.HISTORY, []);
    renderSavedLists();
    setStatus("History cleared", "success");
    setTimeout(() => setStatus(""), 1800);
  });

  document.getElementById("clearFavoritesBtn")?.addEventListener("click", () => {
    setSavedList(STORAGE_KEYS.FAVORITES, []);
    renderSavedLists();
    updateFavoriteButtons();
    setStatus("Favorites cleared", "success");
    setTimeout(() => setStatus(""), 1800);
  });
}