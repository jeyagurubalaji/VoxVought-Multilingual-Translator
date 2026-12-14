/**
 * Image Text Translation Mode (OCR + Translate)
 */

function initImageMode() {
  const imageInput = document.getElementById("imageInput");
  const imageDropZone = document.getElementById("imageDropZone");
  const imagePreview = document.getElementById("imagePreview");
  const imageSourceText = document.getElementById("imageSourceText");
  const imageOutputText = document.getElementById("imageOutputText");
  const imageCopyBtn = document.getElementById("imageCopyBtn");
  const sourceLang = document.getElementById("sourceLang");
  const targetLang = document.getElementById("targetLang");

  imageDropZone?.addEventListener("click", () => imageInput?.click());

  imageDropZone?.addEventListener("dragover", (e) => {
    e.preventDefault();
    imageDropZone.classList.add("dragover");
  });

  imageDropZone?.addEventListener("dragleave", () => {
    imageDropZone.classList.remove("dragover");
  });

  imageDropZone?.addEventListener("drop", (e) => {
    e.preventDefault();
    imageDropZone.classList.remove("dragover");
    if (e.dataTransfer.files.length) handleImageFile(e.dataTransfer.files[0]);
  });

  imageInput?.addEventListener("change", () => {
    if (imageInput.files.length) handleImageFile(imageInput.files[0]);
  });

  async function handleImageFile(file) {
    if (!file.type.startsWith("image/")) {
      setStatus("Please select an image file", "error");
      return;
    }

    const url = URL.createObjectURL(file);
    if (imagePreview) {
      imagePreview.innerHTML = `<img src="${url}" alt="Uploaded image" />`;
      imagePreview.classList.remove("hidden");
    }

    if (imageSourceText) {
      imageSourceText.innerHTML = `<p class="placeholder-text">Extracting text (OCR)… this may take a few seconds</p>`;
    }
    if (imageOutputText) {
      imageOutputText.innerHTML = `<p class="placeholder-text">…</p>`;
    }
    if (imageCopyBtn) imageCopyBtn.disabled = true;
    setStatus("Running OCR…");

    try {
      const result = await Tesseract.recognize(file, "eng", {
        logger: (m) => {
          if (m.status === "recognizing text") {
            setStatus(`OCR progress: ${Math.round(m.progress * 100)}%`);
          }
        },
      });

      const extracted = result.data.text.trim();
      if (!extracted) {
        if (imageSourceText) {
          imageSourceText.innerHTML = `<p class="placeholder-text">No text found in the image</p>`;
        }
        setStatus("No text detected", "error");
        return;
      }

      if (imageSourceText) imageSourceText.textContent = extracted;
      setStatus("Translating extracted text…");

      const from = sourceLang?.value === "auto" ? "auto" : sourceLang?.value;
      const to = targetLang?.value;
      const translation = await translate(extracted, from, to);

      if (imageOutputText) imageOutputText.textContent = translation.translated;
      if (imageCopyBtn) imageCopyBtn.disabled = false;
      setStatus("Done", "success");
    } catch (err) {
      console.error(err);
      if (imageSourceText) {
        imageSourceText.innerHTML = `<p class="placeholder-text">OCR failed. Try a clearer image.</p>`;
      }
      setStatus("OCR or translation failed", "error");
    }
  }

  imageCopyBtn?.addEventListener("click", async () => {
    const text = imageOutputText?.textContent;
    if (text) {
      await navigator.clipboard.writeText(text);
      setStatus("Copied!", "success");
    }
  });
}
