// "The page remembers you." An engram is a memory trace, so the cursor leaves one: a trail of code glyphs that
// slowly fades but never quite disappears. Passing over an old trail recalls it (it lights up again); a click
// consolidates nearby traces into a lasting, linked cluster. Traces persist in this browser only (localStorage),
// so a returning visitor finds their faint paths from last time. Nothing leaves the device. "Forget" clears it.
(() => {
  const canvas = document.getElementById("bgmem");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const KEY = "engram-site:traces", MAX = 700, STEP = 15, RECALL = 74, BIND = 130;
  const GLYPHS = ["{", "}", "(", ")", "<", ">", "/", ";", "=", ":", "+", "*", "#", "[", "]", "λ", "→", "0", "1", "=>", "</>"];
  let W = 0, H = 0, dpr = 1, traces = [], links = [], pointer = null, lastDrop = null, travelled = 0;
  let pal = {}, raf = 0, last = 0, dirty = false, hint = null;

  const readColors = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    pal = dark ? { ink: [226, 216, 190], fresh: [239, 224, 184], max: 0.62 } : { ink: [52, 58, 76], fresh: [138, 112, 64], max: 0.58 };
  };
  // Positions are stored relative to the page centre and the document top, so traces stay on the content they touched.
  const pageX = (cx) => cx - W / 2, pageY = (cy) => cy + scrollY;

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!saved || !Array.isArray(saved.t)) return false;
      traces = saved.t.slice(-MAX).map(([x, y, g, f]) => ({ x, y, g, f, s: f + 0.12, b: 0, seed: Math.random() * 6.28 }));
      links = (saved.l || []).filter(([a, b]) => traces[a] && traces[b]);
      return traces.length > 0;
    } catch { return false; }
  }
  function save() {
    if (!dirty) return; dirty = false;
    try {
      const keep = traces.filter((t) => t.f > 0.07 || t.s > 0.1);
      const index = new Map(keep.map((t, i) => [t, i]));
      const l = links.map(([a, b]) => [index.get(traces[a]), index.get(traces[b])]).filter(([a, b]) => a != null && b != null);
      localStorage.setItem(KEY, JSON.stringify({ t: keep.map((t) => [Math.round(t.x), Math.round(t.y), t.g, +t.f.toFixed(2)]), l }));
    } catch { /* storage full or blocked: the page just forgets */ }
  }
  function forget() {
    traces = []; links = []; dirty = false;
    try { localStorage.removeItem(KEY); } catch { /* ignore */ }
    showHint("Forgotten. Move around and it starts remembering again.", false);
  }

  function drop(x, y) {
    traces.push({ x: pageX(x) + (Math.random() - 0.5) * 6, y: pageY(y) + (Math.random() - 0.5) * 6, g: (Math.random() * GLYPHS.length) | 0, s: 1, f: 0.06, b: 1, seed: Math.random() * 6.28 });
    if (traces.length > MAX) {   // forget the oldest ordinary traces first; consolidated ones last longest
      const found = traces.findIndex((t) => t.f < 0.3), i = found < 0 ? 0 : found;
      traces.splice(i, 1);
      links = links.filter(([a, b]) => a !== i && b !== i).map(([a, b]) => [a > i ? a - 1 : a, b > i ? b - 1 : b]);
    }
    dirty = true;
    if (traces.length === 40 && !hint) showHint("This page remembers where you've been.", true);
  }

  function consolidate(cx, cy) {
    const px = pageX(cx), py = pageY(cy);
    const group = [];
    traces.forEach((t, i) => { if (Math.hypot(t.x - px, t.y - py) < BIND) { t.f = Math.max(t.f, 0.32); t.s = 1; t.b = 1; group.push(i); } });
    for (const i of group) {   // link each to its two nearest neighbours in the cluster
      const near = group.filter((j) => j !== i).sort((a, b) => Math.hypot(traces[a].x - traces[i].x, traces[a].y - traces[i].y) - Math.hypot(traces[b].x - traces[i].x, traces[b].y - traces[i].y)).slice(0, 2);
      for (const j of near) if (!links.some(([a, b]) => (a === i && b === j) || (a === j && b === i))) links.push([i, j]);
    }
    if (links.length > 900) links = links.slice(-900);
    dirty = true;
  }

  function step(dt) {
    const fade = 1 - Math.exp(-dt / 9000);
    const px = pointer && pageX(pointer.x), py = pointer && pageY(pointer.y);
    for (const t of traces) {
      if (pointer) {
        const d = Math.hypot(t.x - px, t.y - py);
        if (d < RECALL) { const k = 1 - d / RECALL; if (k > t.s) { t.s = k; t.b = Math.max(t.b, k * 0.8); if (Math.random() < 0.02) t.g = (Math.random() * GLYPHS.length) | 0; } }
      }
      t.s += (t.f - t.s) * fade;
      t.b *= 1 - Math.min(1, dt / 1400);
    }
  }

  const rgb = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",");
  function draw(dt, now) {
    if (!reduce) step(dt);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const ox = W / 2, oy = -scrollY, time = reduce ? 0 : now / 1000;
    ctx.lineWidth = 1;
    for (const [a, b] of links) {
      const p = traces[a], q = traces[b];
      if (!p || !q) continue;
      const y1 = p.y + oy, y2 = q.y + oy;
      if ((y1 < -40 && y2 < -40) || (y1 > H + 40 && y2 > H + 40)) continue;
      ctx.strokeStyle = `rgba(${rgb(pal.ink, pal.fresh, Math.max(p.b, q.b))},${Math.min(p.s, q.s) * pal.max * 0.7})`;
      ctx.beginPath(); ctx.moveTo(p.x + ox, y1); ctx.lineTo(q.x + ox, y2); ctx.stroke();
    }
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (const t of traces) {
      const y = t.y + oy;
      if (y < -20 || y > H + 20 || t.s < 0.015) continue;
      const wob = Math.sin(time * 0.8 + t.seed) * 0.8;
      ctx.font = `${t.b > 0.3 ? 600 : 400} ${11 + t.b * 3}px "DM Mono", ui-monospace, monospace`;
      ctx.fillStyle = `rgba(${rgb(pal.ink, pal.fresh, t.b)},${Math.min(1, t.s) * pal.max})`;
      ctx.fillText(GLYPHS[t.g], t.x + ox + wob, y + Math.cos(time * 0.7 + t.seed) * 0.8);
    }
  }

  function showHint(text, offerForget) {
    hint?.remove();
    hint = document.createElement("div");
    hint.className = "memhint"; hint.setAttribute("role", "status");
    hint.innerHTML = `<span class="memhint__dot"></span><span></span>${offerForget ? '<button type="button" class="btn btn--sm btn--sand">Forget</button>' : ""}`;
    hint.children[1].textContent = text;
    hint.querySelector("button")?.addEventListener("click", forget);
    document.body.appendChild(hint);
    requestAnimationFrame(() => hint.classList.add("is-in"));
    clearTimeout(showHint.t); showHint.t = setTimeout(() => hint?.classList.remove("is-in"), 9000);
  }

  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + "px"; canvas.style.height = H + "px";
    draw(0, performance.now());
  };
  const loop = (now) => { draw(Math.min(64, now - (last || now)), now); last = now; raf = requestAnimationFrame(loop); };
  const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  addEventListener("resize", resize);
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    pointer = { x: e.clientX, y: e.clientY };
    if (lastDrop) travelled += Math.hypot(e.clientX - lastDrop.x, e.clientY - lastDrop.y);
    lastDrop = { x: e.clientX, y: e.clientY };
    if (travelled >= STEP) { travelled = 0; drop(e.clientX, e.clientY); }
    if (reduce) draw(16, 0);
  }, { passive: true });
  document.addEventListener("pointerleave", () => { pointer = null; lastDrop = null; });
  addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button, summary, input, .shot, .foot3, .memhint")) return;   // only clicks on empty background
    consolidate(e.clientX, e.clientY);
    if (reduce) draw(16, 0);
  });
  addEventListener("scroll", () => { if (reduce) draw(16, 0); }, { passive: true });
  document.addEventListener("click", (e) => { if (e.target.closest("[data-forget]")) forget(); });
  setInterval(save, 5000);
  addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", () => { if (document.hidden) { save(); stop(); } else if (!reduce) start(); });
  new MutationObserver(() => { readColors(); draw(0, performance.now()); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  readColors();
  const returning = load();
  resize();
  if (!reduce) start();
  if (returning) setTimeout(() => showHint("Welcome back. Your traces from last time are still here.", true), 1200);
})();
