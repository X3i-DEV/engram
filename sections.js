// Round-5 sections: install stepper (OS switch, auto-advancing steps with scenes) and the Ask Memory FAQ.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Install ---------- */
  const setup = document.querySelector(".setup");
  if (setup) {
    const sw = setup.querySelector(".ossw"), dl = setup.querySelector("#setupDl"), dlText = setup.querySelector("#setupDlText"), req = setup.querySelector(".setup__req");
    const LINKS = { mac: dl.href.replace(/Engram-windows\.zip$/, "Engram-mac.zip"), win: dl.href.replace(/Engram-mac\.zip$/, "Engram-windows.zip") };
    let os = /Windows/i.test(navigator.userAgent) ? "win" : "mac", step = 0, timer = 0, hovering = false, visible = false;
    const list = () => setup.querySelector(`.steps[data-os="${os}"]`);
    const show = (i) => {
      const buttons = [...list().querySelectorAll("button")];
      step = (i + buttons.length) % buttons.length;
      buttons.forEach((b, j) => b.classList.toggle("is-on", j === step));
      const scene = buttons[step].dataset.scene;
      setup.querySelectorAll(".scene").forEach((s) => s.classList.toggle("is-on", s.dataset.scene === scene));
    };
    const setOs = (next) => {
      os = next;
      sw.classList.toggle("is-win", os === "win");
      sw.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.os === os)));
      setup.querySelectorAll(".steps").forEach((l) => (l.hidden = l.dataset.os !== os));
      dl.href = os === "win" ? `https://github.com/X3i-DEV/engram/releases/latest/download/Engram-windows.zip` : `https://github.com/X3i-DEV/engram/releases/latest/download/Engram-mac.zip`;
      dlText.textContent = os === "win" ? "Download for Windows" : "Download for Mac";
      req.textContent = os === "win" ? "Windows 10 & 11 · 64-bit" : "macOS 13 or later · Apple silicon & Intel";
      show(0);
    };
    const tick = () => { if (visible && !hovering) show(step + 1); };
    sw.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setOs(b.dataset.os); });
    setup.addEventListener("click", (e) => { const b = e.target.closest(".steps button"); if (b) show([...list().querySelectorAll("button")].indexOf(b)); });
    setup.addEventListener("pointerenter", () => (hovering = true));
    setup.addEventListener("pointerleave", () => (hovering = false));
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.3 }).observe(setup);
    setOs(os);
    if (!reduce) timer = setInterval(tick, 3400);
  }

  /* ---------- FAQ as Ask Memory ---------- */
  const ask = document.querySelector(".ask2");
  if (ask) {
    const q = ask.querySelector("#askQ"), a = ask.querySelector("#askA");
    let run = 0;
    const answer = (btn) => {
      const id = ++run;
      ask.querySelectorAll(".ask2__chips button").forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      const text = btn.textContent, reply = btn.dataset.a;
      if (reduce) { q.textContent = text; a.textContent = reply; return; }
      q.textContent = ""; a.textContent = "";
      let i = 0;
      const type = () => {
        if (id !== run) return;
        q.textContent = text.slice(0, ++i);
        if (i < text.length) return setTimeout(type, 18);
        setTimeout(() => {
          if (id !== run) return;
          a.innerHTML = "";
          reply.split(" ").forEach((w, k) => { const s = document.createElement("span"); s.className = "w"; s.style.animationDelay = `${k * 28}ms`; s.textContent = w + " "; a.appendChild(s); });
        }, 220);
      };
      type();
    };
    ask.querySelector(".ask2__chips").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) answer(b); });
  }
})();
