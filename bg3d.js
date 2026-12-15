// The Engram mark ({ } with three linked nodes) as a 3D object behind the whole page.
// Plain canvas with a hand-rolled projection: no libraries, ~1 ms a frame. It idles, tilts toward the
// pointer and turns as you scroll. Static frame for reduced motion; pauses when the tab is hidden.
(() => {
  const canvas = document.getElementById("bg3d");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Sample the logo's SVG paths (32×32 viewBox, same as the app's mark) into 3D polylines.
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("width", "0"); svg.setAttribute("height", "0"); svg.style.position = "absolute";
  document.body.appendChild(svg);
  const sample = (d, n) => {
    const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); svg.appendChild(p);
    const len = p.getTotalLength(), out = [];
    for (let i = 0; i <= n; i++) { const pt = p.getPointAtLength((len * i) / n); out.push([pt.x - 16, pt.y - 15.6]); }
    return out;
  };
  const braces = [
    sample("M10 4.5c-3 0-4 1.6-4 4.2v3.6c0 1.7-1 2.7-2.6 2.7 1.6 0 2.6 1 2.6 2.7v3.6c0 2.6 1 4.2 4 4.2", 90),
    sample("M22 4.5c3 0 4 1.6 4 4.2v3.6c0 1.7 1 2.7 2.6 2.7-1.6 0-2.6 1-2.6 2.7v3.6c0 2.6-1 4.2-4 4.2", 90),
  ];
  svg.remove();
  const DEPTH = 1.5, LAYERS = 16;                        // brace thickness (viewBox units) and slices
  const nodes = [[-3.4, -4.4, 1.4], [3.4, -0.6, -1.2], [-2.6, 4.0, 0.6]];   // x, y, z
  const links = [[0, 1], [1, 2]];

  let W = 0, H = 0, dpr = 1, colors = {}, pointer = [0, 0], tilt = [0, 0], t0 = performance.now(), raf = 0;

  const readColors = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    colors = dark
      ? { face: [226, 216, 190], side: [92, 98, 116], node: [239, 224, 184], glow: "rgba(217,200,156,.30)", alpha: 0.42 }
      : { face: [52, 58, 76], side: [161, 157, 152], node: [43, 48, 64], glow: "rgba(194,178,140,.55)", alpha: 0.2 };
  };
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + "px"; canvas.style.height = H + "px";
    draw();
  };

  const rotate = ([x, y, z], ry, rx) => {
    const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
    const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    return [x1, y * cx - z1 * sx, y * sx + z1 * cx];
  };
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));

  function draw(now = performance.now()) {
    const time = reduce ? 0 : (now - t0) / 1000;
    const max = Math.max(1, document.documentElement.scrollHeight - H);
    const s = Math.min(1, scrollY / max);
    tilt[0] += (pointer[0] - tilt[0]) * 0.05; tilt[1] += (pointer[1] - tilt[1]) * 0.05;

    // Hero: big, to the right. Scrolling: drifts to the centre-left, turns most of a full rotation.
    const k = Math.min(1, s / 0.22);
    const cx = W * (0.86 - 0.36 * k + 0.14 * Math.sin(s * Math.PI * 2) * k);
    const cy = H * (0.5 + 0.04 * Math.sin(time * 0.5));
    const size = Math.min(W, H) * (0.024 - 0.002 * k) * (W < 700 ? 0.75 : 1);
    const ry = -0.5 + Math.sin(time * 0.35) * 0.32 + s * Math.PI * 2 + tilt[0] * 0.5;
    const rx = 0.16 + Math.sin(time * 0.27) * 0.08 + tilt[1] * 0.35;
    const project = (p) => { const [x, y, z] = rotate(p, ry, rx); const f = 60 / (60 + z); return [cx + x * size * f, cy + y * size * f, z, f]; };

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    canvas.style.opacity = colors.alpha;   // fade the whole canvas so overlapping slices stay crisp
    ctx.lineCap = ctx.lineJoin = "round";

    // Draw list sorted back to front: brace slices and node spheres share one depth order.
    const items = [];
    for (let l = 0; l < LAYERS; l++) {
      const z = -DEPTH + (2 * DEPTH * l) / (LAYERS - 1);
      for (const b of braces) {
        const pts = b.map(([x, y]) => project([x, y, z]));
        const depth = pts.reduce((a, p) => a + p[2], 0) / pts.length;
        items.push({ depth, kind: "slice", pts, edge: l === 0 || l === LAYERS - 1, l });
      }
    }
    nodes.forEach((n, i) => items.push({ depth: project(n)[2], kind: "node", p: project(n), i }));
    const linkPts = links.map(([a, b]) => [project(nodes[a]), project(nodes[b])]);
    items.sort((a, b) => b.depth - a.depth);

    // Faint glow under the object.
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 22);
    g.addColorStop(0, colors.glow); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(cx - size * 22, cy - size * 22, size * 44, size * 44);

    ctx.lineWidth = Math.max(1, size * 0.5);
    for (const [a, b] of linkPts) { ctx.strokeStyle = `rgba(${colors.side.join(",")},.9)`; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }

    for (const it of items) {
      if (it.kind === "slice") {
        const front = it.l === LAYERS - 1;
        const facing = Math.cos(ry) > 0 ? front : it.l === 0;
        const col = facing ? colors.face : mix(colors.side, colors.face, it.edge ? 0.55 : 0.25);
        ctx.strokeStyle = `rgb(${col.join(",")})`;
        ctx.lineWidth = Math.max(1, size * (facing ? 1.15 : 0.95) * it.pts[0][3]);
        ctx.beginPath();
        it.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      } else {
        const [x, y, , f] = it.p, r = size * 1.45 * f;
        const sg = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
        sg.addColorStop(0, `rgb(${mix(colors.node, [255, 250, 240], 0.55).join(",")})`);
        sg.addColorStop(1, `rgb(${colors.node.join(",")})`);
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  const loop = (now) => { draw(now); raf = requestAnimationFrame(loop); };
  const start = () => { if (!raf && !reduce) raf = requestAnimationFrame(loop); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  addEventListener("resize", resize);
  addEventListener("pointermove", (e) => { pointer = [(e.clientX / W - 0.5) * 2, (e.clientY / H - 0.5) * 2]; }, { passive: true });
  if (reduce) addEventListener("scroll", () => draw(), { passive: true });
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  new MutationObserver(() => { readColors(); draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  readColors(); resize(); start();
})();
