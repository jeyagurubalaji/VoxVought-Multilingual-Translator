/**
 * Hamburger menu + mode switching
 */

let currentMode = "text";

function initMenu() {
  const menuBtn = document.getElementById("menuBtn");
  const closeMenuBtn = document.getElementById("closeMenuBtn");
  const sideMenu = document.getElementById("sideMenu");
  const menuOverlay = document.getElementById("menuOverlay");
  const menuItems = document.querySelectorAll(".menu-item");
  const modePanels = document.querySelectorAll(".mode-panel");

  function openMenu() {
    sideMenu?.classList.add("open");
    menuOverlay?.classList.add("open");
  }

  function closeMenu() {
    sideMenu?.classList.remove("open");
    menuOverlay?.classList.remove("open");
  }

  function switchMode(mode) {
    currentMode = mode;

    menuItems.forEach((i) => i.classList.toggle("active", i.dataset.mode === mode));
    modePanels.forEach((p) => p.classList.toggle("active", p.id === `mode-${mode}`));

    setStatus("");
  }

  menuBtn?.addEventListener("click", openMenu);
  closeMenuBtn?.addEventListener("click", closeMenu);
  menuOverlay?.addEventListener("click", closeMenu);

  menuItems.forEach((item) => {
    item.addEventListener("click", () => {
      const mode = item.dataset.mode;
      switchMode(mode);
      closeMenu();
    });
  });

  // Expose for other modules
  window.getCurrentMode = () => currentMode;
  window.switchMode = switchMode;
}