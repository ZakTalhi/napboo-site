const one = (selector) => document.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));
const toggle = one("#toggle");
const tour = one("#tour");
const slides = all("[data-index]");
const dots = all("[data-slide]");
const picture = one(".shot img");
let index = 0;
// The next screen lies to the left where people read from the right.
const onward = document.documentElement.dir === "rtl" ? -1 : 1;

function menu(open) {
  toggle.setAttribute("aria-expanded", String(open));
  one("#menu").classList.toggle("open", open);
}
toggle.addEventListener("click", () => menu(toggle.getAttribute("aria-expanded") !== "true"));
document.addEventListener("click", (event) => {
  if (!toggle.contains(event.target)) menu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
    menu(false);
    toggle.focus();
  }
});

function showSlide(n) {
  index = (n + slides.length) % slides.length;
  const slide = slides[index];
  const article = slide.closest("article");
  picture.src = "assets/screen-" + (index + 1) + ".webp";
  picture.alt = slide.dataset.alt;
  one("#count").textContent = index + 1 + " / " + slides.length + "   ·   " + slide.dataset.tab;
  one("#slide-title").textContent = article.querySelector("h3").textContent;
  one("#slide-info").textContent = article.querySelector("p").textContent;
  dots.forEach((dot, i) => dot.setAttribute("aria-current", String(i === index)));
}
all("[data-open]").forEach((opener) =>
  opener.addEventListener("click", (event) => {
    event.preventDefault();
    const dialog = document.getElementById(opener.dataset.open);
    if (dialog === tour) showSlide(Number(opener.dataset.index || 0));
    if (dialog.id === "launch") {
      const platform = opener.dataset.platform;
      one("#launch .choose").hidden = !!platform;
      one("#launch .selected").hidden = !platform;
      one("#launch .selected strong").textContent = platform || "";
      for (const link of all("[data-os]")) {
        link.hidden = !!platform && platform !== link.dataset.os;
      }
    }
    if (opener.closest("#menu") && toggle.offsetWidth) toggle.focus();
    menu(false);
    dialog.showModal();
    dialog.scrollTop = 0;
  }),
);
all("dialog").forEach((dialog) => {
  dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    )
      dialog.close();
  });
});
one("#prev").addEventListener("click", () => showSlide(index - 1));
one("#next").addEventListener("click", () => showSlide(index + 1));
dots.forEach((dot, n) => dot.addEventListener("click", () => showSlide(n)));
tour.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") showSlide(index - onward);
  if (e.key === "ArrowRight") showSlide(index + onward);
});
let start;
picture.addEventListener(
  "touchstart",
  (e) => {
    start = e.touches[0];
  },
  { passive: true },
);
picture.addEventListener(
  "touchend",
  (e) => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(40, Math.abs(dy))) showSlide(index + (dx > 0 ? -onward : onward));
    start = null;
  },
  { passive: true },
);

// The plan as Google Play has it: its price in the visitor's country and what it
// includes (prices.mjs). Until the Worker answers, or where Google sells none, the
// page says that the store shows the price, and keeps its own list.
function showPrices({ country, currency, monthly, yearly }) {
  // Written the country's way, where its own dollar is a plain $. From the right, a
  // price is written as in English and kept in one piece.
  const written = (value, how) => {
    const said = new Intl.NumberFormat((onward > 0 ? active : "en") + "-" + country, how).format(value);
    return onward > 0 ? said : "\u2066" + said + "\u2069";
  };
  const money = (value) => written(value, { style: "currency", currency, trailingZeroDisplay: "stripIfInteger" });
  for (const [period, amount] of Object.entries({ monthly, yearly })) {
    const rate = one('[data-rate="' + period + '"]');
    rate.hidden = !amount;
    if (amount) rate.querySelector("b").textContent = money(amount);
  }
  const say = (place, key, value) => (place.textContent = place.dataset.say.replace("{" + key + "}", value));
  if (yearly) say(one(".rates [data-say]"), "price", money(yearly / 12));
  const saved = monthly && yearly ? Math.floor(100 * (1 - yearly / (monthly * 12))) / 100 : 0;
  one(".rates em").hidden = one("[data-saving]").hidden = saved <= 0;
  if (saved > 0) say(one(".rates em"), "percent", written(saved, { style: "percent" }));
  one(".rates").hidden = one("[data-priced]").hidden = false;
  one("[data-unpriced]").hidden = true;
}
async function askGooglePlay() {
  const answer = await fetch("/api/plans?language=" + active, { signal: AbortSignal.timeout(12000) });
  if (!answer.ok) return;
  const plan = await answer.json();
  if (plan.benefits) {
    const list = one(".plan.best .ticks");
    list.replaceChildren(...plan.benefits.map((benefit) => {
      const point = list.firstElementChild.cloneNode(true);
      point.querySelector("span").textContent = benefit;
      return point;
    }));
  }
  if (plan.monthly || plan.yearly) showPrices(plan);
}
if (["https:", "http:"].includes(location.protocol)) askGooglePlay().catch(() => {});

const signup = one("#signup");
signup.addEventListener("submit", async event => {
  event.preventDefault();
  const status = signup.querySelector('[role="status"]');
  if (!["https:", "http:"].includes(location.protocol)) {
    status.textContent = signup.dataset.offline;
    return;
  }
  const button = signup.querySelector("button");
  if (button.disabled) return;
  button.disabled = true;
  status.textContent = "…";
  try {
    const form = new FormData(signup);
    const response = await fetch("/api/newsletter", {
      method: "POST", headers: {"Content-Type":"application/json"},
      body: JSON.stringify({ email: form.get("email"), consent: form.has("consent"),
        language: document.documentElement.lang, company: form.get("company") }),
      signal: AbortSignal.timeout(12000)
    });
    if (response.status === 503) {
      status.textContent = signup.dataset.offline;
    } else if (response.ok && (await response.json()).accepted === true) {
      signup.reset();
      status.textContent = signup.dataset.success;
    } else {
      status.textContent = signup.dataset.error;
    }
  } catch {
    status.textContent = signup.dataset.error;
  } finally {
    button.disabled = false;
  }
});

// A section with data-scroll is told how far the page has moved through it, as
// --p from 0 to 1. Its styles pin a scene in it and take their positions from
// that, inside @media (scripting: enabled) and (prefers-reduced-motion: no-preference).
// Its script can listen for the same number in a "through" event.
const scenes = all("[data-scroll]").map((section) => ({ section, at: -1 }));
if (scenes.length && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  let asked = false;
  const follow = () => {
    asked = false;
    for (const scene of scenes) {
      const { top, height } = scene.section.getBoundingClientRect();
      const goal = Math.min(1, Math.max(0, -top / Math.max(1, height - innerHeight)));
      // A mouse wheel moves in steps: the scene glides from one to the next.
      const next = scene.at < 0 || Math.abs(goal - scene.at) < 0.0006 ? goal : scene.at + (goal - scene.at) * 0.22;
      if (next === scene.at) continue;
      scene.at = next;
      scene.section.style.setProperty("--p", next.toFixed(4));
      scene.section.dispatchEvent(new CustomEvent("through", { detail: next }));
      ask();
    }
  };
  const ask = () => {
    if (asked) return;
    asked = true;
    requestAnimationFrame(follow);
  };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  follow();
}
