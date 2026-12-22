const picker = document.querySelector("#language");
const active = document.documentElement.lang;
const key = "site-language";
picker.addEventListener("change", () => {
  try { localStorage.setItem(key, picker.selectedOptions[0].lang); } catch {}
  location.assign(picker.value + location.hash);
});
// Only use the remembered preference when entering the English homepage.
// Explicit links to translated pages and policies always remain shareable.
try {
  const remembered = localStorage.getItem(key);
  const match = [...picker.options].find(o => o.lang === remembered);
  if (active === "en" && match && remembered !== active && picker.dataset.page === "index"
      && !document.referrer && !location.hash) location.replace(match.value);
} catch {}
window.addEventListener("pageshow", () => {
  picker.value = [...picker.options].find(o => o.lang === active).value;
});
