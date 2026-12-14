/**
 * Shared UI helpers
 */

function setStatus(message, type = "") {
  const statusMsg = document.getElementById("statusMsg");
  if (!statusMsg) return;
  statusMsg.textContent = message;
  statusMsg.className = "status-msg" + (type ? ` ${type}` : "");
}

function setLoading(loading) {
  const translateBtn = document.getElementById("translateBtn");
  if (!translateBtn) return;

  const btnText = translateBtn.querySelector(".btn-text");
  const spinner = translateBtn.querySelector(".spinner");

  translateBtn.disabled = loading;
  if (spinner) spinner.classList.toggle("hidden", !loading);
  if (btnText) btnText.textContent = loading ? "Translating…" : "Translate";
}

function updateCharCount() {
  const sourceText = document.getElementById("sourceText");
  const charCount = document.getElementById("charCount");
  if (!sourceText || !charCount) return;

  const len = sourceText.value.length;
  charCount.textContent = len === 1 ? "1 character" : `${len.toLocaleString()} characters`;
  charCount.style.color = "";
}
