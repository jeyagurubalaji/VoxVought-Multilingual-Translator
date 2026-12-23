/**
 * Text Translation Mode
 */

let currentTranslation = "";
let isTranslating = false;
let lastDetectedLang = "";

function initTextMode() {
  const sourceText = document.getElementById("sourceText");
  const sourceLang = document.getElementById("sourceLang");
  const targetLang = document.getElementById("targetLang");
  const translateBtn = document.getElementById("translateBtn");
  const swapBtn = document.getElementById("swapBtn");
  const clearBtn = document.getElementById("clearBtn");
  const copyBtn = document.getElementById("copyBtn");
  const favBtn = document.getElementById("favBtn");
  const sourceListenBtn = document.getElementById("sourceListenBtn");
  const targetListenBtn = document.getElementById("targetListenBtn");
  const outputArea = document.getElementById("outputArea");
  const detectedLang = document.getElementById("detectedLang");

  function enableOutputActions(enabled) {
    if (copyBtn) copyBtn.disabled = !enabled;
    if (favBtn) favBtn.disabled = !enabled;
    if (targetListenBtn) targetListenBtn.disabled = !enabled;
  }

  async function handleTranslate() {
    if (window.getCurrentMode && window.getCurrentMode() !== "text") return;

    const text = sourceText?.value.trim();
    if (!text) {
      setStatus("Please enter some text to translate.", "error");
      return;
    }

    if (isTranslating) return;

    isTranslating = true;
    setLoading(true);
    setStatus("Working…");
    enableOutputActions(false);
    if (typeof clearDefinitionCard === "function") clearDefinitionCard();
    if (outputArea) outputArea.innerHTML = `<p class="placeholder-text">Translating…</p>`;
    if (detectedLang) detectedLang.textContent = "";

    const from = sourceLang?.value || "auto";
    const to = targetLang?.value || "en";

    try {
      let result;
      try {
        result = await translate(text, from, to);
      } catch (primaryErr) {
        console.warn("Primary translator failed, trying fallback…", primaryErr);
        result = await translateMyMemory(text, from, to);
      }

      currentTranslation = result.translated;
      if (outputArea) outputArea.textContent = currentTranslation || "(empty result)";
      enableOutputActions(!!currentTranslation);

      const resolvedFrom = from === "auto" && result.detected ? result.detected : from;
      lastDetectedLang = resolvedFrom;

      if (from === "auto" && result.detected) {
        const name = getLangName(result.detected) || result.detected;
        if (detectedLang) detectedLang.textContent = `Detected: ${name}`;
      }

      if (currentTranslation && typeof addTranslationHistory === "function") {
        addTranslationHistory({
          mode: "text",
          from: resolvedFrom,
          to,
          source: text,
          translated: currentTranslation,
        });
      }

      // Show dictionary definition & audio for single English words
      if (typeof renderDefinitionCard === "function") {
        const sourceIsEn =
          (resolvedFrom === "en" || from === "en") &&
          typeof isSingleWord === "function" &&
          isSingleWord(text);
        const targetIsEn =
          to === "en" &&
          typeof isSingleWord === "function" &&
          isSingleWord(currentTranslation);

        if (sourceIsEn) {
          renderDefinitionCard(text);
        } else if (targetIsEn) {
          renderDefinitionCard(currentTranslation);
        } else {
          clearDefinitionCard();
        }
      }

      setStatus("Done", "success");
      setTimeout(() => setStatus(""), 2000);
    } catch (err) {
      console.error(err);
      if (outputArea) {
        outputArea.innerHTML = `<p class="placeholder-text">Could not translate. Please try again.</p>`;
      }
      setStatus(err.message || "Translation failed. Check your connection.", "error");
      currentTranslation = "";
    } finally {
      isTranslating = false;
      setLoading(false);
    }
  }

  function handleSwap() {
    const from = sourceLang.value;
    const to = targetLang.value;

    if (from === "auto") {
      sourceLang.value = to;
      return;
    }

    sourceLang.value = to;
    targetLang.value = from;

    if (currentTranslation) {
      const original = sourceText.value;
      sourceText.value = currentTranslation;
      currentTranslation = original;
      if (outputArea) outputArea.textContent = original;
      updateCharCount();
      if (typeof updateFavoriteButtons === "function") updateFavoriteButtons();
    }
  }

  // Events
  translateBtn?.addEventListener("click", () => {
    if (window.getCurrentMode && window.getCurrentMode() !== "text") return;
    handleTranslate();
  });

  sourceText?.addEventListener("input", () => {
    updateCharCount();
    if (typeof updateFavoriteButtons === "function") updateFavoriteButtons();
  });

  sourceText?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleTranslate();
    }
  });

  swapBtn?.addEventListener("click", handleSwap);

  clearBtn?.addEventListener("click", () => {
    if (sourceText) sourceText.value = "";
    if (outputArea) {
      outputArea.innerHTML = `<p class="placeholder-text">Translation will appear here</p>`;
    }
    currentTranslation = "";
    lastDetectedLang = "";
    if (detectedLang) detectedLang.textContent = "";
    enableOutputActions(false);
    if (typeof clearDefinitionCard === "function") clearDefinitionCard();
    if (typeof updateFavoriteButtons === "function") updateFavoriteButtons();
    updateCharCount();
    setStatus("");
    sourceText?.focus();
  });

  copyBtn?.addEventListener("click", async () => {
    if (!currentTranslation) return;
    try {
      await navigator.clipboard.writeText(currentTranslation);
      setStatus("Copied to clipboard!", "success");
      setTimeout(() => setStatus(""), 2000);
    } catch {
      setStatus("Copy failed", "error");
    }
  });

  favBtn?.addEventListener("click", () => {
    const text = sourceText?.value.trim();
    if (!text || !currentTranslation || typeof toggleFavoriteEntry !== "function") return;
    const added = toggleFavoriteEntry({
      mode: "text",
      from: sourceLang?.value || "auto",
      to: targetLang?.value || "en",
      source: text,
      translated: currentTranslation,
    });
    setStatus(added ? "Added to favorites!" : "Removed from favorites", "success");
    setTimeout(() => setStatus(""), 2000);
  });

  sourceListenBtn?.addEventListener("click", () => {
    const text = sourceText?.value.trim();
    if (!text) {
      setStatus("Enter text to listen.", "error");
      return;
    }
    const lang =
      sourceLang?.value && sourceLang.value !== "auto"
        ? sourceLang.value
        : lastDetectedLang || "en";
    if (typeof playPronunciation === "function") {
      playPronunciation(text, lang);
    } else if (typeof speak === "function") {
      speak(text, lang);
    }
  });

  targetListenBtn?.addEventListener("click", () => {
    if (!currentTranslation) return;
    const lang = targetLang?.value || "en";
    if (typeof playPronunciation === "function") {
      playPronunciation(currentTranslation, lang);
    } else if (typeof speak === "function") {
      speak(currentTranslation, lang);
    }
  });

  // Initial
  updateCharCount();
  enableOutputActions(false);
}