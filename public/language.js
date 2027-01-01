const picker = document.querySelector("#language");
const active = document.documentElement.lang;
// For dates and numbers, and the forms of a text about a number: see content.mjs.
const locale = { en: "en-GB", ar: "ar-u-nu-latn" }[active] ?? active;
const counted = (text, n) => {
  const forms = text.split("|");
  const rules = new Intl.PluralRules(active);
  const own = ["zero", "one", "two", "few", "many", "other"].filter((name) => rules.resolvedOptions().pluralCategories.includes(name));
  const form = forms.length === own.length ? own.indexOf(rules.select(n)) : rules.select(n) === "one" ? 0 : 1;
  return forms[Math.min(form, forms.length - 1)].replaceAll("{n}", n);
};
// The Worker opens the site in the language of the visitor's country
// (country.mjs). A choice made here comes first, on every later visit.
picker.addEventListener("change", () => {
  document.cookie = "site-language=" + picker.selectedOptions[0].lang + "; path=/; max-age=31536000; samesite=lax";
  location.assign(picker.value + location.hash);
});
window.addEventListener("pageshow", () => {
  picker.value = [...picker.options].find(o => o.lang === active).value;
});
