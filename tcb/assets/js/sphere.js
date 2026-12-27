/* ==========================================================================
   Methodology Across Disciplines — Interactive 3D Rotating Sphere & Wires
   Directly modeled on the RT-AIDSIA 2027 neural sphere architecture
   ========================================================================== */
(function () {
  const root = document.getElementById("aix");
  if (!root) return;
  const stage = document.getElementById("aixStage"),
        wires = document.getElementById("aixWires"),
        core = document.getElementById("aixCore"),
        cv = document.getElementById("aixCanvas"),
        ctx = cv.getContext("2d");
  const mBtns = [...document.querySelectorAll("#aixM .aix-btn")],
        aBtns = [...document.querySelectorAll("#aixA .aix-btn")];
  const pauseBtn = document.getElementById("aixPause"),
        live = document.getElementById("aixLive");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  let selM = 2, selA = 2, manualPause = reduce, hover = false,
      lastUser = 0, lastSwitch = performance.now(), visible = true;
  let paths = [], R = 60, pulse = -1e9, particles = [];

  function layout() {
    const s = stage.getBoundingClientRect(), c = core.getBoundingClientRect();
    const cx = c.left - s.left + c.width / 2, cy = c.top - s.top + c.height / 2;
    R = c.width * 0.40;
    wires.setAttribute("viewBox", `0 0 ${s.width} ${s.height}`);
    wires.textContent = "";
    paths = [];
    const add = (b, side, i) => {
      const r = b.getBoundingClientRect();
      const x1 = side < 0 ? r.right - s.left : r.left - s.left,
            y1 = r.top - s.top + r.height / 2;
      const ang = Math.atan2(y1 - cy, x1 - cx),
            ex = cx + Math.cos(ang) * R * 0.98,
            ey = cy + Math.sin(ang) * R * 0.98;
      const dx = ex - x1;
      const d = `M${x1.toFixed(1)} ${y1.toFixed(1)} C${(x1 + dx * 0.55).toFixed(1)} ${y1.toFixed(1)} ${(ex - dx * 0.25).toFixed(1)} ${(ey + (y1 - ey) * 0.15).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
      const glow = document.createElementNS(NS, "path");
      glow.setAttribute("d", d); glow.setAttribute("fill", "none");
      glow.setAttribute("stroke", "#4f86e6"); glow.setAttribute("stroke-width", "9");
      glow.setAttribute("stroke-linecap", "round");
      glow.style.opacity = 0; glow.style.transition = "opacity .45s";

      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", d); p.setAttribute("fill", "none");
      p.setAttribute("stroke-linecap", "round");
      p.style.transition = "stroke .45s, stroke-width .45s, opacity .45s";

      const dot = document.createElementNS(NS, "circle");
      dot.setAttribute("cx", x1); dot.setAttribute("cy", y1); dot.setAttribute("r", "3.5");
      wires.append(glow, p, dot);
      paths.push({ side, i, glow, p, dot, len: 0 });
    };
    mBtns.forEach((b, i) => add(b, -1, i));
    aBtns.forEach((b, i) => add(b, 1, i));
    paths.forEach(o => o.len = o.p.getTotalLength());
    const pg = document.createElementNS(NS, "g");
    pg.id = "aixParts";
    wires.append(pg);
    particles = [];
    styleWires();
  }

  function styleWires() {
    const wireCol = getComputedStyle(root).getPropertyValue("--aix-wire").trim() || "rgba(21,84,192,.22)";
    paths.forEach(o => {
      const on = (o.side < 0 && o.i === selM) || (o.side > 0 && o.i === selA);
      o.on = on;
      o.p.setAttribute("stroke", on ? "#4f86e6" : wireCol);
      o.p.setAttribute("stroke-width", on ? "3" : "1.6");
      o.glow.style.opacity = on ? .22 : 0;
      o.dot.setAttribute("fill", on ? "#f5b800" : wireCol);
    });
    buildParticles();
  }

  function buildParticles() {
    const g = document.getElementById("aixParts");
    if (!g) return;
    g.textContent = "";
    particles = [];
    paths.filter(o => o.on).forEach(o => {
      for (let k = 0; k < 3; k++) {
        const halo = document.createElementNS(NS, "circle");
        halo.setAttribute("r", "7"); halo.setAttribute("fill", "#f5b800"); halo.setAttribute("opacity", ".25");
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("r", "3.6"); c.setAttribute("fill", "#ffcf40");
        g.append(halo, c);
        particles.push({ o, k, c, halo, last: 0 });
      }
    });
    placeParticles(performance.now());
  }

  function placeParticles(now) {
    particles.forEach(pt => {
      let t = reduce ? 0.62 : ((now / 1700) + pt.k / 3) % 1;
      if (!reduce && t < pt.last) pulse = now;
      pt.last = t;
      const e = t < .5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
      const q = pt.o.p.getPointAtLength(e * pt.o.len);
      pt.c.setAttribute("cx", q.x); pt.c.setAttribute("cy", q.y);
      pt.halo.setAttribute("cx", q.x); pt.halo.setAttribute("cy", q.y);
      const fade = Math.min(1, t * 6, (1 - t) * 8);
      pt.c.setAttribute("opacity", fade);
      pt.halo.setAttribute("opacity", (fade * .28).toFixed(2));
    });
  }

  let pts = [], edges = [];
  function buildSphere(n) {
    pts = [];
    const g = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), a = g * i;
      pts.push([Math.cos(a) * r, y, Math.sin(a) * r, i % 9 === 4]);
    }
    edges = [];
    const seen = new Set();
    pts.forEach((p, i) => {
      const d = pts.map((q, j) => [j, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2])
        .filter(x => x[0] !== i).sort((a, b) => a[1] - b[1]).slice(0, 3);
      d.forEach(([j]) => {
        const k = i < j ? i + "-" + j : j + "-" + i;
        if (!seen.has(k)) { seen.add(k); edges.push([i, j]); }
      });
    });
  }

  let rot = 0, W = 0, H = 0, dpr = 1;
  function sizeCanvas() {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildSphere(W < 200 ? 46 : 72);
  }

  function drawSphere(now) {
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, Rs = W / 1.36 * 0.40;
    const pk = Math.max(0, 1 - (now - pulse) / 700);
    const halo = ctx.createRadialGradient(cx, cy, Rs * 0.6, cx, cy, Rs * 1.55);
    halo.addColorStop(0, `rgba(79,134,230,${0.35 + 0.35 * pk})`);
    halo.addColorStop(1, "rgba(79,134,230,0)");
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, Rs * 1.55, 0, 7); ctx.fill();

    const body = ctx.createRadialGradient(cx - Rs * .35, cy - Rs * .4, Rs * .1, cx, cy, Rs);
    body.addColorStop(0, "#4f8cf5"); body.addColorStop(.6, "#1d5fd4"); body.addColorStop(1, "#0d3a8f");
    ctx.fillStyle = body; ctx.beginPath(); ctx.arc(cx, cy, Rs, 0, 7); ctx.fill();

    ctx.strokeStyle = `rgba(143,182,255,${0.35 + 0.4 * pk})`;
    ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, Rs * 1.1, 0, 7); ctx.stroke();
    if (pk > 0) {
      ctx.strokeStyle = `rgba(255,207,64,${0.6 * pk})`;
      ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, Rs * (1.1 + 0.35 * (1 - pk)), 0, 7); ctx.stroke();
    }
    const ca = Math.cos(rot), sa = Math.sin(rot), tl = 0.38, ct = Math.cos(tl), st = Math.sin(tl);
    const P = pts.map(p => {
      const x = p[0] * ca + p[2] * sa, z0 = -p[0] * sa + p[2] * ca;
      const y = p[1] * ct - z0 * st, z = p[1] * st + z0 * ct;
      const f = 1 / (1 - z * 0.18);
      return [cx + x * Rs * 0.96 * f, cy + y * Rs * 0.96 * f, (z + 1) / 2, p[3]];
    });
    ctx.lineWidth = 1;
    edges.forEach(([a, b]) => {
      const A = P[a], B = P[b], d = (A[2] + B[2]) / 2;
      ctx.strokeStyle = `rgba(225,236,255,${(0.08 + 0.62 * d * d).toFixed(3)})`;
      ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
    });
    P.forEach(p => {
      const d = p[2];
      ctx.fillStyle = p[3] ? `rgba(255,207,64,${0.35 + 0.65 * d})` : `rgba(255,255,255,${0.25 + 0.75 * d})`;
      ctx.beginPath(); ctx.arc(p[0], p[1], (p[3] ? 1.8 : 1.3) + 2.2 * d * (W < 200 ? 0.7 : 1), 0, 7); ctx.fill();
    });
  }

  function select(m, a, fromUser) {
    selM = m; selA = a;
    mBtns.forEach((b, i) => b.setAttribute("aria-pressed", i === m));
    aBtns.forEach((b, i) => b.setAttribute("aria-pressed", i === a));
    styleWires();
    lastSwitch = performance.now();
    if (fromUser) lastUser = performance.now();
    live.textContent = `Selected: ${mBtns[m].textContent} applied to ${aBtns[a].textContent}`;
    if (reduce) drawSphere(performance.now());
  }
  function shuffle(fromUser) {
    let m, a;
    do { m = Math.floor(Math.random() * 4); } while (m === selM);
    do { a = Math.floor(Math.random() * 4); } while (a === selA);
    select(m, a, fromUser);
  }
  function setPause(p) {
    manualPause = p;
    pauseBtn.setAttribute("aria-pressed", p);
    pauseBtn.title = p ? "Play" : "Pause";
    pauseBtn.setAttribute("aria-label", p ? "Resume automatic changes" : "Pause automatic changes");
  }
  mBtns.forEach((b, i) => b.addEventListener("click", () => select(i, selA, true)));
  aBtns.forEach((b, i) => b.addEventListener("click", () => select(selM, i, true)));
  core.addEventListener("click", () => { pulse = performance.now(); shuffle(true); });
  pauseBtn.addEventListener("click", () => setPause(!manualPause));
  root.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") hover = true; });
  root.addEventListener("pointerleave", () => { hover = false; });
  setPause(manualPause);

  let prev = performance.now();
  function frame(now) {
    const dt = Math.min(.05, (now - prev) / 1000); prev = now;
    if (visible && !document.hidden) {
      rot += dt * 0.45;
      placeParticles(now);
      drawSphere(now);
      if (!manualPause && !hover && now - lastUser > 12000 && now - lastSwitch > 5000) shuffle(false);
    }
    requestAnimationFrame(frame);
  }
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(root);
  let rw = 0;
  new ResizeObserver(() => {
    const w = stage.clientWidth;
    if (w !== rw) { rw = w; sizeCanvas(); layout(); if (reduce) drawSphere(performance.now()); }
  }).observe(stage);
  sizeCanvas(); layout(); select(2, 2, false); drawSphere(performance.now());
  if (!reduce) requestAnimationFrame(frame);
})();
