/**
 * Document Translation Mode
 * Supports: PDF, DOCX, PPTX, TXT, RTF, MD, CSV
 */

function initDocumentMode() {
  const docInput = document.getElementById("docInput");
  const docDropZone = document.getElementById("docDropZone");
  const docSourceText = document.getElementById("docSourceText");
  const docOutputText = document.getElementById("docOutputText");
  const docCopyBtn = document.getElementById("docCopyBtn");
  const docDownloadBtn = document.getElementById("docDownloadBtn");
  const docFavBtn = document.getElementById("docFavBtn");
  const docFileInfo = document.getElementById("docFileInfo");
  const sourceLang = document.getElementById("sourceLang");
  const targetLang = document.getElementById("targetLang");
  const translateBtn = document.getElementById("translateBtn");

  // Configure PDF.js worker
  if (window.pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  }

  docDropZone?.addEventListener("click", () => docInput?.click());

  docDropZone?.addEventListener("dragover", (e) => {
    e.preventDefault();
    docDropZone.classList.add("dragover");
  });

  docDropZone?.addEventListener("dragleave", () => {
    docDropZone.classList.remove("dragover");
  });

  docDropZone?.addEventListener("drop", (e) => {
    e.preventDefault();
    docDropZone.classList.remove("dragover");
    if (e.dataTransfer.files.length) handleDocFile(e.dataTransfer.files[0]);
  });

  docInput?.addEventListener("change", () => {
    if (docInput.files.length) handleDocFile(docInput.files[0]);
  });

  function showDocFileInfo(file, extra = "") {
    if (!docFileInfo) return;
    const sizeKB = (file.size / 1024).toFixed(1);
    docFileInfo.innerHTML = `
      <span>📄</span>
      <span class="file-name">${file.name}</span>
      <span class="file-meta">${sizeKB} KB ${extra}</span>
    `;
    docFileInfo.classList.remove("hidden");
  }

  async function handleDocFile(file) {
    const name = file.name.toLowerCase();
    const type = file.type || "";

    if (docSourceText) docSourceText.value = "";
    if (docOutputText) {
      docOutputText.innerHTML = `<p class="placeholder-text">Extracting text…</p>`;
    }
    if (docCopyBtn) docCopyBtn.disabled = true;
    if (docDownloadBtn) docDownloadBtn.disabled = true;
    if (docFavBtn) docFavBtn.disabled = true;
    setStatus("Reading document…");

    try {
      let text = "";

      if (name.endsWith(".pdf") || type === "application/pdf") {
        text = await extractTextFromPDF(file);
        showDocFileInfo(file, "• PDF");
      } else if (
        name.endsWith(".docx") ||
        type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      ) {
        text = await extractTextFromDocx(file);
        showDocFileInfo(file, "• Word");
      } else if (
        name.endsWith(".pptx") ||
        type === "application/vnd.openxmlformats-officedocument.presentationml.presentation"
      ) {
        text = await extractTextFromPptx(file);
        showDocFileInfo(file, "• PowerPoint");
      } else if (
        name.endsWith(".txt") ||
        name.endsWith(".md") ||
        name.endsWith(".csv") ||
        name.endsWith(".rtf") ||
        name.endsWith(".odt") ||
        type.startsWith("text/")
      ) {
        text = await readAsText(file);
        showDocFileInfo(file, "• Text");
      } else {
        text = await readAsText(file);
        showDocFileInfo(file, "• Unknown (treated as text)");
      }

      text = (text || "").trim();
      if (!text) {
        if (docSourceText) docSourceText.value = "";
        if (docOutputText) {
          docOutputText.innerHTML = `<p class="placeholder-text">No extractable text found in this file.</p>`;
        }
        setStatus("No text could be extracted", "error");
        return;
      }

      if (docSourceText) docSourceText.value = text;
      if (docOutputText) {
        docOutputText.innerHTML = `<p class="placeholder-text">Text extracted – click Translate</p>`;
      }
      setStatus(`Extracted ${text.length.toLocaleString()} characters – click Translate`, "success");
    } catch (err) {
      console.error(err);
      if (docSourceText) docSourceText.value = "";
      if (docOutputText) {
        docOutputText.innerHTML = `<p class="placeholder-text">Failed to read this file.</p>`;
      }
      setStatus(err.message || "Could not read the document", "error");
    }
  }

  function readAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsText(file);
    });
  }

  async function extractTextFromPDF(file) {
    if (!window.pdfjsLib) throw new Error("PDF.js library not loaded");

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = "";

    for (let i = 1; i <= pdf.numPages; i++) {
      setStatus(`Reading PDF page ${i} of ${pdf.numPages}…`);
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items.map((item) => item.str).join(" ");
      fullText += pageText + "\n\n";
    }
    return fullText;
  }

  async function extractTextFromDocx(file) {
    if (!window.mammoth) throw new Error("Mammoth.js library not loaded");
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
  }

  async function extractTextFromPptx(file) {
    if (!window.JSZip) throw new Error("JSZip library not loaded");

    const arrayBuffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(arrayBuffer);
    let fullText = "";

    const slideFiles = Object.keys(zip.files)
      .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
      .sort((a, b) => {
        const numA = parseInt(a.match(/slide(\d+)/i)[1]);
        const numB = parseInt(b.match(/slide(\d+)/i)[1]);
        return numA - numB;
      });

    for (const slideName of slideFiles) {
      const xml = await zip.files[slideName].async("string");
      const matches = xml.match(/<a:t[^>]*>([^<]*)<\/a:t>/g) || [];
      const slideText = matches
        .map((m) => m.replace(/<a:t[^>]*>|<\/a:t>/g, ""))
        .join(" ")
        .trim();
      if (slideText) fullText += slideText + "\n\n";
    }
    return fullText;
  }

  // Translate button for document mode
  translateBtn?.addEventListener(
    "click",
    async () => {
      if (!window.getCurrentMode || window.getCurrentMode() !== "document") return;

      const text = docSourceText?.value.trim();
      if (!text) {
        setStatus("Please load or paste a document first", "error");
        return;
      }

      setLoading(true);
      setStatus("Translating document…");
      if (docOutputText) {
        docOutputText.innerHTML = `<p class="placeholder-text">Translating…</p>`;
      }
      if (docCopyBtn) docCopyBtn.disabled = true;
      if (docDownloadBtn) docDownloadBtn.disabled = true;
      if (docFavBtn) docFavBtn.disabled = true;

      try {
        const from = sourceLang?.value === "auto" ? "auto" : sourceLang?.value;
        const to = targetLang?.value;
        const result = await translate(text, from, to);
        if (docOutputText) docOutputText.textContent = result.translated;
        if (docCopyBtn) docCopyBtn.disabled = false;
        if (docDownloadBtn) docDownloadBtn.disabled = false;
        if (docFavBtn) docFavBtn.disabled = false;

        if (result.translated && typeof addTranslationHistory === "function") {
          addTranslationHistory({
            mode: "document",
            from: from === "auto" && result.detected ? result.detected : from,
            to,
            source: text,
            translated: result.translated,
          });
        }

        setStatus("Done", "success");
      } catch (err) {
        if (docOutputText) {
          docOutputText.innerHTML = `<p class="placeholder-text">Translation failed</p>`;
        }
        setStatus(err.message || "Failed", "error");
      } finally {
        setLoading(false);
      }
    },
    true
  );

  docCopyBtn?.addEventListener("click", async () => {
    const text = docOutputText?.textContent;
    if (text && !docOutputText.querySelector(".placeholder-text")) {
      await navigator.clipboard.writeText(text);
      setStatus("Copied!", "success");
    }
  });

  docDownloadBtn?.addEventListener("click", () => {
    const text = docOutputText?.textContent;
    if (!text || docOutputText.querySelector(".placeholder-text")) return;
    downloadFile(text, "translated-document.txt");
  });

  docFavBtn?.addEventListener("click", () => {
    const source = docSourceText?.value.trim();
    const translated = docOutputText?.textContent || "";
    if (
      !source ||
      !translated ||
      docOutputText.querySelector(".placeholder-text") ||
      typeof toggleFavoriteEntry !== "function"
    ) {
      return;
    }

    const added = toggleFavoriteEntry({
      mode: "document",
      from: sourceLang?.value || "auto",
      to: targetLang?.value || "en",
      source,
      translated,
    });
    setStatus(added ? "Added to favorites!" : "Removed from favorites", "success");
    setTimeout(() => setStatus(""), 2000);
  });
}