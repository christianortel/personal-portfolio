// Apply the preference before first paint without an inline script on route changes.
try {
  const theme = localStorage.getItem("theme") === "light" ? "light" : "dark";
  document.documentElement.classList.add(theme);
} catch {
  // The base palette already covers browsers with storage disabled.
}
