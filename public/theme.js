// Runs before paint. Both portfolios and all dialog portals share the same root.
(() => {
  const device = matchMedia("(prefers-color-scheme: dark)");
  let preference;
  try {
    preference = localStorage.getItem("theme");
  } catch {
    // The device preference still works when storage is blocked.
  }
  function apply() {
    const dark = preference === "dark" || (preference !== "light" && device.matches);
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.classList.toggle("light", !dark);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", dark ? "#101417" : "#f6faf8");
  }
  apply();
  device.addEventListener("change", apply);
  window.addEventListener("storage", (event) => {
    if (event.key !== "theme" && event.key !== null) return;
    preference = event.newValue;
    apply();
  });
  // Handle the first click even while the portfolio is still hydrating.
  document.addEventListener("click", (event) => {
    if (!event.target.closest?.("button[data-toggle-theme]")) return;
    preference = document.documentElement.classList.contains("dark") ? "light" : "dark";
    apply();
    try {
      localStorage.setItem("theme", preference);
    } catch {
      // Keep the selection for the current document.
    }
  });
})();
