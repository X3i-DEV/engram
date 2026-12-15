// Round-4 layout: tiles rise in as they scroll into view; the security editor types its lines in, once.
(() => {
  const tiles = document.querySelectorAll(".tile");
  tiles.forEach((t, i) => { t.classList.add("reveal"); t.style.transitionDelay = `${(i % 3) * 70}ms`; });
  document.querySelectorAll(".editor__code li").forEach((li, i) => li.style.setProperty("--i", i));
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: 0.25 });
  [...tiles, ...document.querySelectorAll(".editor")].forEach((el) => io.observe(el));
})();
