// Engram landing page: download links, the visitor's OS first, theme with the ink-bleed switch, reveal on scroll.
const REPO = "X3i-DEV/engram";   // GitHub repo whose Releases hold Engram-mac.zip and Engram-windows.zip
const LINKS = {
  mac: `https://github.com/${REPO}/releases/latest/download/Engram-mac.zip`,
  win: `https://github.com/${REPO}/releases/latest/download/Engram-windows.zip`,
  all: `https://github.com/${REPO}/releases`,
};

const root = document.documentElement;
const saved = (() => { try { return localStorage.getItem("engram-theme"); } catch { return null; } })();
root.dataset.theme = saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

document.addEventListener("DOMContentLoaded", () => {
  // Downloads
  for (const a of document.querySelectorAll("[data-dl]")) a.href = LINKS[a.dataset.dl];
  // Put the visitor's platform first and mark its install card.
  const ua = navigator.userAgent, os = /Windows/i.test(ua) ? "win" : /Mac/i.test(ua) ? "mac" : null;
  if (os) {
    document.querySelectorAll(`#cta [data-dl]`).forEach((a) => {
      const mine = a.dataset.dl === os;
      a.classList.toggle("is-primary", mine);
      a.classList.toggle("btn--ink", mine); a.classList.toggle("btn--line", !mine);
    });
    document.querySelector(`.os[data-os="${os}"]`)?.classList.add("is-yours");
  }

  // Theme: the new theme bleeds out from the button like ink (View Transitions); instant otherwise.
  const btn = document.getElementById("themeBtn");
  const label = () => { const d = root.dataset.theme === "dark"; btn.setAttribute("aria-label", d ? "Switch to light theme" : "Switch to dark theme"); btn.title = btn.getAttribute("aria-label"); };
  label();
  btn.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    const set = () => { root.dataset.theme = next; try { localStorage.setItem("engram-theme", next); } catch { /* private mode */ } label(); };
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) { set(); return; }
    const r = btn.getBoundingClientRect();
    root.style.setProperty("--ink-x", `${r.left + r.width / 2}px`);
    root.style.setProperty("--ink-y", `${r.top + r.height / 2}px`);
    root.classList.add("ink-switching");
    document.startViewTransition(set).finished.finally(() => root.classList.remove("ink-switching"));
  });

  // Reveal sections as they scroll in; the hero screenshot tilts flat.
  const els = document.querySelectorAll(".card, .fact, .os, .showcase, details, .display--md");
  els.forEach((el) => el.classList.add("reveal"));
  const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  els.forEach((el) => io.observe(el));
  const hero = document.querySelector(".shot--hero");
  if (hero) requestAnimationFrame(() => setTimeout(() => hero.classList.add("is-in"), 250));
});
