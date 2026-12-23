/**
 * Practice Mode (Nova AI-style drills, speaking & spaced repetition)
 */

const PRACTICE_STORAGE_KEY = "voxvought_practice_state_v1";

const PRACTICE_PROMPTS = [
  {
    id: "jumble-1",
    type: "jumble",
    level: "Foundation",
    prompt: "Arrange the words into a natural spoken sentence.",
    words: ["meeting", "the", "rescheduled", "they", "morning", "for", "tomorrow"],
    answer: "They rescheduled the meeting for tomorrow morning",
    tip: "Subject + verb + object + time phrase keeps spoken English clear.",
  },
  {
    id: "translate-1",
    type: "translate",
    level: "Daily",
    prompt: "Say or type how you would politely ask for a deadline extension.",
    source: "Could we push the review to Friday so I can double-check the edge cases?",
    answer: "Could we push the review to Friday so I can double-check the edge cases",
    tip: "Using 'Could we' softens a request in workplace conversations.",
  },
  {
    id: "speaking-1",
    type: "speaking",
    level: "Fluency",
    prompt: "Speak for 20–30 seconds: Explain a bug you recently fixed without jargon.",
    keywords: ["fixed", "caused", "tested", "because", "now"],
    answer: "The page crashed because of a missing check, so I added a guard and tested it.",
    tip: "Structure answers as Problem → Cause → Fix → Result.",
  },
  {
    id: "jumble-2",
    type: "jumble",
    level: "Daily",
    prompt: "Build a natural follow-up question in a standup.",
    words: ["blocking", "anything", "is", "deployment", "the", "right", "now"],
    answer: "Is anything blocking the deployment right now",
    tip: "Invert 'is' before the subject to form a direct yes/no question.",
  },
  {
    id: "speaking-2",
    type: "speaking",
    level: "Interview",
    prompt: "Summarize your favorite project in two clear sentences.",
    keywords: ["built", "users", "solved", "learned"],
    answer: "I built a browser-based translator that works offline for history and favorites.",
    tip: "Lead with impact, then mention the core workflow.",
  },
];

function getPracticeState() {
  try {
    const raw = localStorage.getItem(PRACTICE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object") {
      return {
        streak: Number(parsed.streak) || 0,
        completed: Number(parsed.completed) || 0,
        dueIds: Array.isArray(parsed.dueIds) ? parsed.dueIds : [],
        lastActiveDate: parsed.lastActiveDate || "",
      };
    }
  } catch {
    // ignore storage errors
  }
  return { streak: 0, completed: 0, dueIds: [], lastActiveDate: "" };
}

function savePracticeState(state) {
  try {
    localStorage.setItem(PRACTICE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function escapePracticeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function analyzeGrammar(text, promptItem) {
  const trimmed = text.trim();
  const notes = [];
  let score = 70;

  if (!trimmed) {
    return { score: 0, notes: ["Enter or speak a response first."] };
  }

  const words = trimmed.split(/\s+/);
  const lower = trimmed.toLowerCase();

  if (words.length >= 5) score += 10;
  if (/^[A-Z]/.test(trimmed)) {
    score += 5;
  } else {
    notes.push("Capitalize the first word of your sentence.");
  }

  if (/\b(um+|uh+|like|basically)\b/i.test(trimmed)) {
    score -= 10;
    notes.push("Trim filler words (um, uh, basically) for sharper delivery.");
  }

  if (/\bi is\b|\bhe are\b|\bshe are\b|\bthey is\b/i.test(lower)) {
    score -= 15;
    notes.push("Check subject-verb agreement (e.g., 'I am', 'they are', 'it is').");
  }

  if (promptItem.type === "jumble" && promptItem.answer) {
    const normUser = lower.replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, " ");
    const normAns = promptItem.answer.toLowerCase().replace(/[^a-z0-9\s]/g, "");
    if (normUser === normAns) {
      score = 100;
      notes.unshift("Exact match — great word order.");
    } else {
      notes.push(`Model order: "${promptItem.answer}"`);
    }
  }

  if (promptItem.type === "speaking" && Array.isArray(promptItem.keywords)) {
    const hit = promptItem.keywords.filter((k) => lower.includes(k)).length;
    score += Math.min(15, hit * 4);
    if (hit === 0) {
      notes.push(`Try linking ideas with words like: ${promptItem.keywords.join(", ")}.`);
    }
  }

  if (!notes.length) {
    notes.push("Clear grammar and natural phrasing.");
  }

  return { score: Math.max(10, Math.min(100, score)), notes };
}

function initPracticeMode() {
  const container = document.getElementById("mode-practice");
  if (!container) return;

  let state = getPracticeState();
  let currentIndex = 0;
  let assembledWords = [];
  let recognition = null;
  let isRecording = false;

  const SpeechRecognitionCtor =
    window.SpeechRecognition || window.webkitSpeechRecognition || null;

  function currentPrompt() {
    if (state.dueIds.length > 0 && currentIndex === -1) {
      const dueId = state.dueIds[0];
      return PRACTICE_PROMPTS.find((p) => p.id === dueId) || PRACTICE_PROMPTS[0];
    }
    const safeIdx = ((currentIndex % PRACTICE_PROMPTS.length) + PRACTICE_PROMPTS.length) % PRACTICE_PROMPTS.length;
    return PRACTICE_PROMPTS[safeIdx];
  }

  function updateStatsBar() {
    const streakEl = document.getElementById("practiceStreak");
    const completedEl = document.getElementById("practiceCompleted");
    const dueEl = document.getElementById("practiceDueCount");
    if (streakEl) streakEl.textContent = String(state.streak);
    if (completedEl) completedEl.textContent = String(state.completed);
    if (dueEl) dueEl.textContent = String(state.dueIds.length);
  }

  function renderPrompt() {
    const item = currentPrompt();
    assembledWords = [];

    const bankHtml =
      item.type === "jumble"
        ? `
          <div class="practice-bank-wrap">
            <div class="practice-bank" id="practiceWordBank">
              ${item.words
                .map(
                  (w, i) =>
                    `<button type="button" class="word-chip" data-word-idx="${i}">${escapePracticeHtml(w)}</button>`
                )
                .join("")}
            </div>
            <button type="button" class="action-btn" id="practiceResetChipsBtn">Reset chips</button>
          </div>
        `
        : "";

    const hintSourceHtml = item.source
      ? `<p class="practice-model-hint"><strong>Reference:</strong> ${escapePracticeHtml(item.source)}</p>`
      : "";

    container.innerHTML = `
      <div class="practice-topbar">
        <div class="practice-stats">
          <span>🔥 Streak: <strong id="practiceStreak">${state.streak}</strong></span>
          <span>✅ Drills: <strong id="practiceCompleted">${state.completed}</strong></span>
          <span>🔁 Review due: <strong id="practiceDueCount">${state.dueIds.length}</strong></span>
        </div>
        <div class="practice-nav">
          <button type="button" class="action-btn" id="practiceReviewDueBtn" ${state.dueIds.length ? "" : "disabled"}>Review Due</button>
          <button type="button" class="action-btn" id="practiceNextBtn">Next Drill →</button>
        </div>
      </div>

      <div class="practice-card">
        <div class="practice-meta">
          <span class="dict-badge">${escapePracticeHtml(item.level)}</span>
          <span class="saved-meta">Nova Coach • ${escapePracticeHtml(item.type.toUpperCase())}</span>
        </div>
        <h3 class="practice-prompt">${escapePracticeHtml(item.prompt)}</h3>
        ${hintSourceHtml}
        ${bankHtml}

        <textarea
          id="practiceResponseInput"
          placeholder="Type your sentence here or tap Speak…"
          rows="4"
        ></textarea>

        <div class="panel-actions">
          <button type="button" class="action-btn" id="practiceMicBtn" ${SpeechRecognitionCtor ? "" : "disabled"}>
            🎙️ ${SpeechRecognitionCtor ? "Speak" : "Mic Unavailable"}
          </button>
          <button type="button" class="action-btn" id="practiceListenModelBtn">🔊 Hear Model</button>
          <button type="button" class="action-btn" id="practiceHintLangBtn">🌐 Hint in Target Lang</button>
          <button type="button" class="translate-btn practice-check-btn" id="practiceCheckBtn">Check Answer</button>
        </div>

        <div id="practiceFeedback" class="practice-feedback hidden"></div>
      </div>
    `;

    bindPromptEvents(item);
  }

  function bindPromptEvents(item) {
    const input = document.getElementById("practiceResponseInput");
    const feedback = document.getElementById("practiceFeedback");

    document.getElementById("practiceWordBank")?.addEventListener("click", (e) => {
      const chip = e.target.closest(".word-chip");
      if (!chip || chip.classList.contains("used")) return;
      const idx = Number(chip.dataset.wordIdx);
      const word = item.words[idx];
      if (!word) return;
      chip.classList.add("used");
      assembledWords.push(word);
      if (input) input.value = assembledWords.join(" ");
    });

    document.getElementById("practiceResetChipsBtn")?.addEventListener("click", () => {
      assembledWords = [];
      if (input) input.value = "";
      document.querySelectorAll("#practiceWordBank .word-chip").forEach((c) => c.classList.remove("used"));
    });

    document.getElementById("practiceListenModelBtn")?.addEventListener("click", () => {
      const text = item.answer || item.source || item.prompt;
      if (typeof playPronunciation === "function") {
        playPronunciation(text, "en");
      } else if (typeof speak === "function") {
        speak(text, "en");
      }
    });

    document.getElementById("practiceHintLangBtn")?.addEventListener("click", async () => {
      const targetLang = document.getElementById("targetLang")?.value || "ta";
      const base = item.source || item.prompt;
      if (typeof translate !== "function" || !feedback) return;
      feedback.classList.remove("hidden");
      feedback.innerHTML = `<p class="dict-loading">Translating coach hint…</p>`;
      try {
        const res = await translate(base, "en", targetLang);
        feedback.innerHTML = `<p><strong>Coach Hint (${escapePracticeHtml(targetLang)}):</strong> ${escapePracticeHtml(res.translated)}</p>`;
      } catch {
        feedback.innerHTML = `<p class="status-msg error">Could not fetch hint right now.</p>`;
      }
    });

    document.getElementById("practiceMicBtn")?.addEventListener("click", () => {
      if (!SpeechRecognitionCtor) return;
      const micBtn = document.getElementById("practiceMicBtn");

      if (isRecording && recognition) {
        recognition.stop();
        return;
      }

      recognition = new SpeechRecognitionCtor();
      recognition.lang = "en-US";
      recognition.interimResults = false;

      recognition.onstart = () => {
        isRecording = true;
        if (micBtn) micBtn.textContent = "⏹ Stop";
        setStatus("Listening… speak clearly", "success");
      };

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || "";
        if (input && transcript) input.value = transcript;
      };

      recognition.onerror = () => {
        setStatus("Microphone capture failed or was blocked.", "error");
      };

      recognition.onend = () => {
        isRecording = false;
        if (micBtn) micBtn.textContent = "🎙️ Speak";
        setStatus("");
      };

      recognition.start();
    });

    document.getElementById("practiceCheckBtn")?.addEventListener("click", () => {
      const text = input?.value || "";
      const analysis = analyzeGrammar(text, item);
      const today = new Date().toISOString().slice(0, 10);

      state.completed += 1;
      if (analysis.score >= 75) {
        if (state.lastActiveDate !== today) {
          state.streak += 1;
          state.lastActiveDate = today;
        }
        state.dueIds = state.dueIds.filter((id) => id !== item.id);
      } else if (!state.dueIds.includes(item.id)) {
        state.dueIds.push(item.id);
      }

      savePracticeState(state);
      updateStatsBar();

      if (feedback) {
        feedback.classList.remove("hidden");
        feedback.innerHTML = `
          <div class="practice-score">Fluency Score: <strong>${analysis.score}/100</strong></div>
          <ul class="dict-defs">
            ${analysis.notes.map((n) => `<li>${escapePracticeHtml(n)}</li>`).join("")}
          </ul>
          <p class="practice-tip"><strong>Tip:</strong> ${escapePracticeHtml(item.tip)}</p>
        `;
      }
    });

    document.getElementById("practiceReviewDueBtn")?.addEventListener("click", () => {
      currentIndex = -1;
      renderPrompt();
    });

    document.getElementById("practiceNextBtn")?.addEventListener("click", () => {
      currentIndex = currentIndex < 0 ? 0 : currentIndex + 1;
      renderPrompt();
    });
  }

  renderPrompt();
}