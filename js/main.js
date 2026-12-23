/**
 * VoxVought - Main Entry Point
 */

document.addEventListener("DOMContentLoaded", () => {
  populateLanguageSelects();

  initStorageFeatures();
  initMenu();
  initTextMode();
  initDocumentMode();
  initPracticeMode();

  console.log("VoxVought ready");
});