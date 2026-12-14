/**
 * VoxVought - Main Entry Point
 */

document.addEventListener("DOMContentLoaded", () => {
  populateLanguageSelects();

  initMenu();
  initTextMode();
  initImageMode();
  initDocumentMode();
  initVideoMode();

  console.log("VoxVought ready");
});
