/**
 * VoxVought - Main Entry Point
 */

document.addEventListener("DOMContentLoaded", () => {
  populateLanguageSelects();

  initMenu();
  initTextMode();
  initDocumentMode();

  console.log("VoxVought ready");
});