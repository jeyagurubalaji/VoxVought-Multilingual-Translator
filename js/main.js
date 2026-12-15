/**
 * VoxVought - Main Entry Point
 */

document.addEventListener("DOMContentLoaded", () => {
  populateLanguageSelects();

  initStorageFeatures();
  initMenu();
  initTextMode();
  initDocumentMode();

  console.log("VoxVought ready");
});