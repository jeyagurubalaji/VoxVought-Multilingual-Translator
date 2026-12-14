/**
 * Video Text Translation Mode
 * Backend: Whisper transcription only
 */

const BACKEND_URL = "https://voxvought-backend.onrender.com";

function initVideoMode() {
  const videoInput = document.getElementById("videoInput");
  const videoDropZone = document.getElementById("videoDropZone");
  const videoFileInfo = document.getElementById("videoFileInfo");
  const videoSourceText = document.getElementById("videoSourceText");
  const videoOutputText = document.getElementById("videoOutputText");
  const videoDetectedLang = document.getElementById("videoDetectedLang");
  const videoCopyBtn = document.getElementById("videoCopyBtn");
  const videoDownloadTxtBtn = document.getElementById("videoDownloadTxtBtn");
  const backendStatus = document.getElementById("backendStatus");
  const sourceLang = document.getElementById("sourceLang");
  const targetLang = document.getElementById("targetLang");

  let videoTranscript = "";
  let videoTranslation = "";

  async function checkBackend() {
    if (!backendStatus) return false;
    try {
      const res = await fetch(`${BACKEND_URL}/health`, {
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        backendStatus.textContent = "● Backend online – ready for video translation";
        backendStatus.className = "backend-status online";
        return true;
      }
    } catch (_) {}
    backendStatus.textContent =
      "● Backend Processing - Hang on & It translate as soon as possible";
    backendStatus.className = "backend-status offline";
    return false;
  }

  checkBackend();
  setInterval(checkBackend, 15000);

  videoDropZone?.addEventListener("click", () => videoInput?.click());

  videoDropZone?.addEventListener("dragover", (e) => {
    e.preventDefault();
    videoDropZone.classList.add("dragover");
  });

  videoDropZone?.addEventListener("dragleave", () => {
    videoDropZone.classList.remove("dragover");
  });

  videoDropZone?.addEventListener("drop", (e) => {
    e.preventDefault();
    videoDropZone.classList.remove("dragover");
    if (e.dataTransfer.files.length) handleVideoFile(e.dataTransfer.files[0]);
  });

  videoInput?.addEventListener("change", () => {
    if (videoInput.files.length) handleVideoFile(videoInput.files[0]);
  });

  function setVideoButtonsDisabled(disabled) {
    if (videoCopyBtn) videoCopyBtn.disabled = disabled;
    if (videoDownloadTxtBtn) videoDownloadTxtBtn.disabled = disabled;
  }

  async function handleVideoFile(file) {
    const online = await checkBackend();
    if (!online) {
      setStatus("Backend is offline. Please start the server first.", "error");
      return;
    }

    const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
    if (videoFileInfo) {
      videoFileInfo.innerHTML = `
        <span>🎬</span>
        <span class="file-name">${file.name}</span>
        <span class="file-meta">${sizeMB} MB</span>
      `;
      videoFileInfo.classList.remove("hidden");
    }

    if (videoSourceText) {
      videoSourceText.innerHTML =
        `<p class="placeholder-text">Transcribing… this can take a while for long videos</p>`;
    }
    if (videoOutputText) {
      videoOutputText.innerHTML = `<p class="placeholder-text">…</p>`;
    }
    if (videoDetectedLang) videoDetectedLang.textContent = "";
    setVideoButtonsDisabled(true);
    videoTranscript = "";
    videoTranslation = "";

    setStatus("Uploading & transcribing…");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const srcLang = sourceLang?.value;
      if (srcLang && srcLang !== "auto") {
        formData.append("language", srcLang);
      }

      const res = await fetch(`${BACKEND_URL}/transcribe`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Server error ${res.status}`);
      }

      const data = await res.json();

      if (!data.success || !data.transcript) {
        throw new Error("No speech detected in the file");
      }

      videoTranscript = data.transcript;
      if (videoSourceText) videoSourceText.textContent = videoTranscript;

      const langName = getLangName(data.language) || data.language;
      if (videoDetectedLang) {
        videoDetectedLang.textContent = `Detected: ${langName} (${Math.round(
          data.language_probability * 100
        )}%)`;
      }

      setStatus("Translating…");
      const target = targetLang?.value;
      const from = data.language || "auto";
      const result = await translate(videoTranscript, from, target);
      videoTranslation = result.translated;

      if (videoOutputText) videoOutputText.textContent = videoTranslation;
      setVideoButtonsDisabled(false);
      setStatus(`Done – ${data.duration}s transcribed & translated`, "success");
    } catch (err) {
      console.error(err);
      if (videoSourceText) {
        videoSourceText.innerHTML =
          `<p class="placeholder-text">Transcription failed</p>`;
      }
      setStatus(err.message || "Video processing failed", "error");
    }
  }

  videoCopyBtn?.addEventListener("click", async () => {
    if (videoTranslation) {
      await navigator.clipboard.writeText(videoTranslation);
      setStatus("Copied!", "success");
    }
  });

  videoDownloadTxtBtn?.addEventListener("click", () => {
    if (!videoTranslation) return;
    downloadFile(videoTranslation, "video-translation.txt");
    setStatus("TXT downloaded", "success");
  });
}
