// Footer wordmark: a warm spotlight drifts across "engram" continuously; on hover it follows the pointer.
(() => {
  const svg = document.querySelector(".mark-foot");
  const spot = svg && svg.querySelector("#footSpot");
  if (!spot) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let target = null, x = 300, y = 170, raf = 0, visible = false;
  const toSvg = (e) => { const r = svg.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 1200, y: ((e.clientY - r.top) / r.height) * 330 }; };
  svg.addEventListener("pointermove", (e) => { target = toSvg(e); svg.classList.add("is-hover"); });
  svg.addEventListener("pointerleave", () => { target = null; svg.classList.remove("is-hover"); });
  const frame = (now) => {
    const t = now / 1000;
    const goal = target || { x: 600 + Math.sin(t * 0.55) * 470, y: 175 + Math.sin(t * 1.1) * 55 };   // idle: a slow figure-eight
    const ease = target ? 0.18 : 0.06;
    x += (goal.x - x) * ease; y += (goal.y - y) * ease;
    spot.setAttribute("cx", x.toFixed(1)); spot.setAttribute("cy", y.toFixed(1));
    raf = visible ? requestAnimationFrame(frame) : 0;
  };
  if (reduce) { spot.setAttribute("cx", 600); spot.setAttribute("r", 900); return; }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); }).observe(svg);
})();
