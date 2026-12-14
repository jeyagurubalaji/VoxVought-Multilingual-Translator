/**
 * Text Translation Mode
 */

let currentTranslation = "";
let isTranslating = false;

function initTextMode() {
  const sourceText = document.getElementById("sourceText");
  const sourceLang = document.getElementById("sourceLang");
  const targetLang = document.getElementById("targetLang");
  const translateBtn = document.getElementById("translateBtn");
  const swapBtn = document.getElementById("swapBtn");
  const clearBtn = document.getElementById("clearBtn");
  const copyBtn = document.getElementById("copyBtn");
  const outputArea = document.getElementById("outputArea");
  const detectedLang = document.getElementById("detectedLang");

  function enableOutputActions(enabled) {
    if (copyBtn) copyBtn.disabled = !enabled;
  }

  async function handleTranslate() {
    if (window.getCurrentMode && window.getCurrentMode() === "document") return;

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

      if (from === "auto" && result.detected) {
        const name = getLangName(result.detected) || result.detected;
        if (detectedLang) detectedLang.textContent = `Detected: ${name}`;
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
    }
  }

  // Events
  translateBtn?.addEventListener("click", () => {
    if (window.getCurrentMode && window.getCurrentMode() === "document") return;
    handleTranslate();
  });

  sourceText?.addEventListener("input", updateCharCount);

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
    if (detectedLang) detectedLang.textContent = "";
    enableOutputActions(false);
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

  // Initial
  updateCharCount();
  enableOutputActions(false);
}
