/**
 * Word Definition & Pronunciation Audio Helper
 * Uses free dictionaryapi.dev for English word definitions & audio,
 * with browser SpeechSynthesis fallback via speak().
 */

function isSingleWord(text) {
  if (!text) return false;
  const cleaned = text.trim();
  return cleaned.length > 0 && cleaned.length <= 40 && /^[A-Za-z'-]+$/.test(cleaned);
}

function escapeDictHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function playPronunciation(text, langCode, audioUrl = "") {
  if (audioUrl) {
    const audio = new Audio(audioUrl);
    audio.play().catch(() => {
      if (typeof speak === "function") speak(text, langCode);
    });
    return;
  }

  if (typeof speak === "function") {
    speak(text, langCode);
  }
}

async function fetchWordDefinition(word) {
  const cleanWord = word.trim().toLowerCase();
  const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cleanWord)}`;

  const res = await fetch(url);
  if (!res.ok) return null;

  const data = await res.json();
  if (!Array.isArray(data) || !data.length) return null;

  const entry = data[0];
  let phoneticText = entry.phonetic || "";
  let audioUrl = "";

  if (Array.isArray(entry.phonetics)) {
    for (const p of entry.phonetics) {
      if (!phoneticText && p.text) phoneticText = p.text;
      if (!audioUrl && p.audio) audioUrl = p.audio;
    }
  }

  const meanings = (entry.meanings || []).slice(0, 3).map((m) => ({
    partOfSpeech: m.partOfSpeech || "",
    definitions: (m.definitions || []).slice(0, 2).map((d) => ({
      definition: d.definition || "",
      example: d.example || "",
    })),
    synonyms: (m.synonyms || []).slice(0, 5),
  }));

  return {
    word: entry.word || cleanWord,
    phonetic: phoneticText,
    audioUrl,
    meanings,
  };
}

function clearDefinitionCard() {
  const card = document.getElementById("definitionCard");
  if (!card) return;
  card.classList.add("hidden");
  card.innerHTML = "";
}

async function renderDefinitionCard(word) {
  const card = document.getElementById("definitionCard");
  if (!card) return;

  if (!isSingleWord(word)) {
    clearDefinitionCard();
    return;
  }

  card.classList.remove("hidden");
  card.innerHTML = `<p class="dict-loading">Looking up definition for <strong>${escapeDictHtml(word)}</strong>…</p>`;

  try {
    const info = await fetchWordDefinition(word);
    if (!info || !info.meanings.length) {
      clearDefinitionCard();
      return;
    }

    const meaningsHtml = info.meanings
      .map((m) => {
        const defsHtml = m.definitions
          .map(
            (d) => `
              <li>
                <span class="dict-def-text">${escapeDictHtml(d.definition)}</span>
                ${
                  d.example
                    ? `<div class="dict-example">"${escapeDictHtml(d.example)}"</div>`
                    : ""
                }
              </li>
            `
          )
          .join("");

        const synHtml = m.synonyms.length
          ? `<div class="dict-synonyms"><strong>Synonyms:</strong> ${m.synonyms
              .map((s) => `<span class="dict-chip">${escapeDictHtml(s)}</span>`)
              .join("")}</div>`
          : "";

        return `
          <div class="dict-meaning">
            <span class="dict-pos">${escapeDictHtml(m.partOfSpeech)}</span>
            <ul class="dict-defs">${defsHtml}</ul>
            ${synHtml}
          </div>
        `;
      })
      .join("");

    card.innerHTML = `
      <div class="dict-header">
        <div class="dict-title-group">
          <button
            type="button"
            id="dictAudioBtn"
            class="dict-audio-btn"
            title="Listen to pronunciation"
            aria-label="Listen to pronunciation"
          >🔊</button>
          <div>
            <h4 class="dict-word">${escapeDictHtml(info.word)}</h4>
            ${
              info.phonetic
                ? `<span class="dict-phonetic">${escapeDictHtml(info.phonetic)}</span>`
                : ""
            }
          </div>
        </div>
        <span class="dict-badge">Dictionary</span>
      </div>
      <div class="dict-body">${meaningsHtml}</div>
    `;

    document.getElementById("dictAudioBtn")?.addEventListener("click", () => {
      playPronunciation(info.word, "en", info.audioUrl);
    });
  } catch (err) {
    console.warn("Dictionary lookup failed:", err);
    clearDefinitionCard();
  }
}