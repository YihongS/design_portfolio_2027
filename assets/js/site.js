// Yihong — portfolio framework. No dependencies.
(() => {
  const root = document.documentElement;
  root.classList.remove("no-js");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Theme ---------- */
  const stored = localStorage.getItem("theme");
  if (stored) root.dataset.theme = stored;
  else if (matchMedia("(prefers-color-scheme: dark)").matches) root.dataset.theme = "dark";
  const themeBtn = document.querySelector(".theme-btn");
  const syncThemeLabel = () => {
    if (!themeBtn) return;
    const dark = root.dataset.theme === "dark";
    themeBtn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    themeBtn.title = dark ? "Light" : "Dark";
  };
  syncThemeLabel();
  themeBtn?.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem("theme", root.dataset.theme);
    syncThemeLabel();
  });

  /* ---------- Nav border on scroll ---------- */
  const nav = document.querySelector(".nav");
  const onScroll = () => nav?.classList.toggle("scrolled", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- London clock ---------- */
  const clock = document.querySelector("[data-clock]");
  if (clock) {
    const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit" });
    const tz = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", timeZoneName: "short" });
    const tick = () => {
      const now = new Date();
      const zone = tz.formatToParts(now).find((p) => p.type === "timeZoneName")?.value ?? "";
      clock.innerHTML = `London <b>${fmt.format(now)}</b> ${zone}`;
    };
    tick();
    setInterval(tick, 15000);
  }

  /* ---------- Reveal on scroll ---------- */
  const rv = document.querySelectorAll(".rv");
  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -8% 0px" });
    rv.forEach((el) => io.observe(el));
  } else rv.forEach((el) => el.classList.add("in"));

  /* ---------- Case card previews: loop raw -> effective ---------- */
  document.querySelectorAll("[data-loop]").forEach((el) => {
    if (reduce) { el.classList.add("is-on"); return; }
    let on = false;
    const run = () => { on = !on; el.classList.toggle("is-on", on); };
    let t = setInterval(run, 2600);
    el.addEventListener("mouseenter", () => { clearInterval(t); el.classList.add("is-on"); });
    el.addEventListener("mouseleave", () => { t = setInterval(run, 2600); });
  });

  /* ---------- Segmented toggles: [data-seg-target] ---------- */
  document.querySelectorAll("[data-seg]").forEach((seg) => {
    const target = document.querySelector(seg.dataset.seg);
    seg.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      seg.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (target) target.dataset.mode = b.dataset.value;
    }));
  });

  /* ---------- Switches: annotation overlays ---------- */
  document.querySelectorAll("[data-switch]").forEach((sw) => {
    const target = document.querySelector(sw.dataset.switch);
    sw.addEventListener("click", () => {
      const on = sw.getAttribute("aria-checked") !== "true";
      sw.setAttribute("aria-checked", String(on));
      target?.classList.toggle("on", on);
    });
  });

  /* ---------- Anchored notes: follow the component, hide when it is gone ---------- */
  document.querySelectorAll(".tb-note[data-for]").forEach((note) => {
    const host = note.closest(".tb-demo");
    const place = () => {
      const t = host.querySelector(note.dataset.for);
      const visible = t && t.offsetParent !== null;
      note.hidden = !visible;
      if (!visible) return;
      const h = host.getBoundingClientRect(), r = t.getBoundingClientRect();
      const box = note.querySelector(".box"), txt = note.querySelector(".txt");
      Object.assign(box.style, { left: r.left - h.left - 6 + "px", top: r.top - h.top - 6 + "px", width: r.width + 12 + "px", height: r.height + 12 + "px" });
      const right = r.right - h.left + 18;
      if (right + 190 < h.width) Object.assign(txt.style, { left: right + "px", top: r.top - h.top - 4 + "px" });
      else Object.assign(txt.style, { left: r.left - h.left - 6 + "px", top: r.bottom - h.top + 12 + "px" });
    };
    new MutationObserver(place).observe(host, { attributes: true, attributeFilter: ["data-mode"] });
    addEventListener("resize", place);
    place();
  });

  /* ---------- Option explorer (tabs) ---------- */
  document.querySelectorAll(".opts").forEach((box) => {
    const tabs = [...box.querySelectorAll('[role="tab"]')];
    const select = (tab) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        box.querySelector("#" + t.getAttribute("aria-controls")).hidden = !on;
      });
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(t));
      t.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        select(n); n.focus();
      });
    });
  });

  /* ---------- TOC scroll-spy + zoom meter ---------- */
  const toc = document.querySelector(".toc");
  if (toc) {
    const links = [...toc.querySelectorAll("a[href^='#']")];
    const meter = [...toc.querySelectorAll(".zoom-meter i")];
    const secs = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
    const bar = document.querySelector(".zoombar");
    const barLabel = bar?.querySelector(".zb-label");
    const barProg = bar?.querySelector(".zb-progress");
    const spy = () => {
      let cur = secs[0];
      for (const s of secs) if (s.getBoundingClientRect().top < innerHeight * 0.35) cur = s;
      links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + cur.id));
      const z = Number(cur.dataset.zoom || 1);
      meter.forEach((m, i) => m.classList.toggle("on", i < z));
      if (bar) {
        const prose = document.querySelector(".prose");
        const r = prose.getBoundingClientRect();
        bar.classList.toggle("show", r.top < 120 && r.bottom > 200);
        bar.querySelectorAll(".zb-meter i").forEach((m, i) => m.classList.toggle("on", i < z));
        const lvl = cur.querySelector(".lvl")?.textContent.trim() || "";
        const [head, ...rest] = lvl.split("·");
        const html = rest.length ? `<b>${head.trim()}</b> · ${rest.join("·").trim()}` : `<b>${head.trim()}</b>`;
        if (barLabel.innerHTML !== html) barLabel.innerHTML = html;
        const p = Math.min(1, Math.max(0, (120 - r.top) / (r.height - innerHeight + 120)));
        barProg.style.transform = `scaleX(${p})`;
      }
    };
    addEventListener("scroll", spy, { passive: true });
    spy();
  }

  /* ---------- Signature: Distill (many signals -> one number) ---------- */
  const cv = document.querySelector("#distill");
  if (cv) {
    const ctx = cv.getContext("2d");
    const labels = [
      "raw capacity", "RAID-6 parity", "operations reserve", "host rebuild reserve",
      "slack space", "metadata", "dedup ratio", "thin provisioning", "snapshots",
    ];
    const N = 34;
    let W = 0, H = 0, dpr = 1, strands = [], mouseY = 0.5, targetY = 0.5;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const build = () => {
      const L = labels.length;
      strands = Array.from({ length: N }, (_, i) => ({
        y0: i < L ? 0.06 + (i + 0.5) / L * 0.88 : rnd(0.04, 0.96),
        at: i < L ? 3 + (i % 2) * 12 : 0,
        amp: i < L ? rnd(2, 5) : rnd(8, 34),
        f: rnd(1.2, 3.2),
        ph: rnd(0, Math.PI * 2),
        sp: rnd(0.25, 0.7),
        label: i < L ? labels[i] : null,
        a: rnd(0.18, 0.55),
      }));
    };
    const size = () => {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const css = (v) => getComputedStyle(root).getPropertyValue(v).trim();
    const ease = (t) => t * t * (3 - 2 * t);
    const draw = (time) => {
      const t = time / 1000;
      mouseY += (targetY - mouseY) * 0.06;
      ctx.clearRect(0, 0, W, H);
      const ink = css("--ink"), accent = css("--accent"), mono = css("--f-mono");
      const cx = W * (W < 700 ? 0.6 : 0.64), cy = H * (0.5 + (mouseY - 0.5) * 0.22);
      ctx.lineCap = "round";
      ctx.font = `11px ${mono}`;
      ctx.textBaseline = "middle";
      for (const s of strands) {
        ctx.beginPath();
        const steps = 60;
        let lx = 0, ly = 0;
        for (let k = 0; k <= steps; k++) {
          const u = k / steps;
          const x = u * cx;
          const e = ease(u);
          const wob = Math.sin(u * s.f * Math.PI * 2 + s.ph + t * s.sp * 2) * s.amp * (1 - e);
          const y = s.y0 * H * (1 - e) + cy * e + wob;
          if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          if (k === s.at) { lx = x; ly = y; }
        }
        ctx.strokeStyle = ink;
        ctx.globalAlpha = s.a;
        ctx.lineWidth = 1;
        ctx.stroke();
        if (s.label && W > 560) {
          const tw = ctx.measureText(s.label).width;
          ctx.globalAlpha = 1;
          ctx.fillStyle = css("--paper");
          ctx.fillRect(lx + 6, ly - 8, tw + 10, 16);
          ctx.fillStyle = ink;
          ctx.globalAlpha = 0.55;
          ctx.fillText(s.label, lx + 11, ly);
        }
      }
      // the distilled line
      ctx.globalAlpha = 1;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(W, cy);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(cx, cy, 6 + Math.sin(t * 2) * 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.18;
      ctx.beginPath();
      ctx.arc(cx, cy, 16 + Math.sin(t * 2) * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      const out = document.querySelector(".distill-out");
      if (out) out.style.top = cy + "px";
      if (!reduce) requestAnimationFrame(draw);
    };
    build(); size();
    addEventListener("resize", () => { size(); if (reduce) draw(0); });
    cv.parentElement.addEventListener("pointermove", (e) => {
      const r = cv.getBoundingClientRect();
      targetY = (e.clientY - r.top) / r.height;
    });
    cv.parentElement.addEventListener("pointerleave", () => (targetY = 0.5));
    new MutationObserver(() => reduce && draw(0)).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    requestAnimationFrame(draw);
  }
})();
