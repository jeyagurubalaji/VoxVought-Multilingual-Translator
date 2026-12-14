/**
 * Core translation functions
 * Uses free Google Translate endpoint + MyMemory fallback
 */

async function translateChunk(text, from, to) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(text)}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Translation service returned ${res.status}`);
  }

  const data = await res.json();

  let translated = "";
  if (data[0]) {
    for (const segment of data[0]) {
      if (segment[0]) translated += segment[0];
    }
  }

  const detected = data[2] || from;
  return { translated: translated.trim(), detected };
}

/**
 * Translate text (auto-chunks long text)
 */
async function translate(text, from, to) {
  const CHUNK_SIZE = 4000;

  if (text.length <= CHUNK_SIZE) {
    return translateChunk(text, from, to);
  }

  // Split long text into chunks
  const chunks = [];
  let remaining = text;

  while (remaining.length > 0) {
    let end = Math.min(CHUNK_SIZE, remaining.length);
    if (end < remaining.length) {
      const lastSpace = remaining.lastIndexOf(" ", end);
      const lastPeriod = remaining.lastIndexOf(".", end);
      const breakAt = Math.max(lastSpace, lastPeriod);
      if (breakAt > CHUNK_SIZE * 0.6) end = breakAt + 1;
    }
    chunks.push(remaining.slice(0, end).trim());
    remaining = remaining.slice(end).trim();
  }

  let fullTranslation = "";
  let detected = from;

  for (let i = 0; i < chunks.length; i++) {
    if (typeof setStatus === "function") {
      setStatus(`Translating part ${i + 1} of ${chunks.length}…`);
    }
    const result = await translateChunk(chunks[i], from, to);
    fullTranslation += (fullTranslation ? " " : "") + result.translated;
    if (i === 0) detected = result.detected;
    if (i < chunks.length - 1) {
      await new Promise((r) => setTimeout(r, 50));
    }
  }

  return { translated: fullTranslation.trim(), detected };
}

/**
 * MyMemory fallback
 */
async function translateMyMemory(text, from, to) {
  const safeText = text.slice(0, 450);
  const langpair = `${from === "auto" ? "en" : from}|${to}`;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(safeText)}&langpair=${langpair}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error("MyMemory service unavailable");

  const data = await res.json();
  if (data.responseStatus !== 200) {
    throw new Error(data.responseDetails || "Translation failed");
  }

  let translated = data.responseData.translatedText;
  if (text.length > 450) {
    translated += "\n\n[Note: Text was too long for fallback service – only first part translated]";
  }

  return { translated, detected: from };
}

/**
 * Text-to-Speech
 */
function speak(text, langCode) {
  if (!window.speechSynthesis) {
    if (typeof setStatus === "function") {
      setStatus("Text-to-speech is not supported in this browser.", "error");
    }
    return;
  }

  speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);

  const langMap = {
    "zh-CN": "zh-CN",
    "zh-TW": "zh-TW",
    zh: "zh-CN",
    iw: "he",
    fil: "fil",
    tl: "fil",
    prs: "fa",
  };

  utterance.lang = langMap[langCode] || langCode || "en";
  utterance.rate = 0.95;
  speechSynthesis.speak(utterance);
}

/**
 * Get language display name from select options
 */
function getLangName(code) {
  if (!code) return null;

  const sourceLang = document.getElementById("sourceLang");
  if (!sourceLang) return code;

  const normalized = {
    "zh-CN": "zh-CN",
    "zh-TW": "zh-TW",
    zh: "zh-CN",
    "zh-cn": "zh-CN",
    "zh-tw": "zh-TW",
    iw: "iw",
    he: "iw",
    fil: "fil",
    tl: "fil",
    nb: "no",
    nn: "no",
  }[code] || code;

  const opt = [...sourceLang.options].find(
    (o) => o.value === normalized || o.value === code || o.value.startsWith(code)
  );
  return opt ? opt.text : code;
}

/**
 * Download helper
 */
function downloadFile(content, filename, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
