/* ==========================================================================
   ICSSR-RMC Portal — Shared Scripts (RT-AIDSIA 2027 Engine + Portal Tools)
   ========================================================================== */

// 1. Set your Google Apps Script Web App URL (or PHP endpoint) for live submissions:
const SUBMISSION_ENDPOINT_URL = "";
// 2. Set target Course Start & End dates (Year, MonthIndex 0-11, Day):
const COURSE_START = new Date(2027, 1, 15, 9, 30, 0);
const COURSE_END   = new Date(2027, 1, 26, 17, 0, 0);

(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  /* --- Theme Toggle (Light / Dark synced with localStorage & .dk class) --- */
  const tgl = document.getElementById("tgl");
  const tglt = document.getElementById("tglt");
  const isDark = () =>
    root.dataset.theme
      ? root.dataset.theme === "dark"
      : matchMedia("(prefers-color-scheme: dark)").matches;
  const syncT = () => {
    const d = isDark();
    root.classList.toggle("dk", d);
    if (tglt) tglt.textContent = d ? "Light" : "Dark";
    if (tgl) tgl.setAttribute("aria-label", d ? "Switch to light mode" : "Switch to dark mode");
  };
  if (tgl) {
    tgl.addEventListener("click", () => {
      root.dataset.theme = isDark() ? "light" : "dark";
      try { localStorage.setItem("rmc-theme", root.dataset.theme); } catch (e) {}
      syncT();
    });
  }
  new MutationObserver(syncT).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", syncT);
  syncT();

  /* --- Navbar: Active Page, Sliding Hover Pill (.hl), Progress Bar, Back-to-Top --- */
  const nav = document.getElementById("nav");
  const prog = document.getElementById("prog");
  const topBtn = document.getElementById("topBtn");
  const lk = document.getElementById("links");
  const hl = document.getElementById("hl");
  const navLinks = lk ? [...lk.querySelectorAll("a")] : [];

  const currentFile = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  navLinks.forEach(a => {
    const href = (a.getAttribute("href") || "").toLowerCase();
    if (href === currentFile) a.classList.add("on");
  });

  if (hl && lk) {
    const moveHl = a => {
      if (!a) { hl.style.opacity = 0; return; }
      hl.style.left = (a.offsetLeft - 10) + "px";
      hl.style.width = (a.offsetWidth + 20) + "px";
      hl.style.opacity = 1;
    };
    navLinks.forEach(a => {
      a.addEventListener("mouseenter", () => moveHl(a));
      a.addEventListener("focus", () => moveHl(a));
    });
    lk.addEventListener("mouseleave", () => moveHl(null));
  }

  const onScroll = () => {
    const y = scrollY;
    const h = document.documentElement.scrollHeight - innerHeight;
    if (nav) nav.classList.toggle("sh", y > 10);
    if (prog) prog.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
    if (topBtn) topBtn.classList.toggle("show", y > 500);
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (topBtn) {
    topBtn.addEventListener("click", () => scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }));
  }

  /* --- Countdown Timer (Home Hero) --- */
  const cD = document.getElementById("cD");
  if (cD) {
    const cH = document.getElementById("cH"),
          cM = document.getElementById("cM"),
          cS = document.getElementById("cS"),
          cdl = document.getElementById("cdl"),
          cd = document.getElementById("cd");
    const tick = () => {
      const now = new Date();
      let ms = COURSE_START - now;
      if (ms <= 0) {
        clearInterval(timer);
        if (cdl) cdl.textContent = "Status";
        if (cd) cd.outerHTML = `<span>${now <= COURSE_END ? "Course in progress" : "Course concluded"}</span>`;
        return;
      }
      const d = Math.floor(ms / 864e5); ms -= d * 864e5;
      const h = Math.floor(ms / 36e5);  ms -= h * 36e5;
      const m = Math.floor(ms / 6e4);
      const s = Math.floor((ms - m * 6e4) / 1e3);
      cD.textContent = d;
      cH.textContent = String(h).padStart(2, "0");
      cM.textContent = String(m).padStart(2, "0");
      cS.textContent = String(s).padStart(2, "0");
    };
    const timer = setInterval(tick, 1000);
    tick();
  }

  /* --- Staggered Reveal on Scroll & Animated Count-Up Numbers --- */
  const rvs = [...document.querySelectorAll(".rv")];
  const countUp = el => {
    const to = parseFloat(el.dataset.to);
    const dp = +(el.dataset.dp || 0);
    const suffix = el.dataset.suf || "";
    const t0 = performance.now(), dur = 1300;
    const step = t => {
      const k = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = (to * e).toFixed(dp) + suffix;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const show = el => {
    el.addEventListener("transitionend", () => {
      el.style.transitionDelay = "";
      el.classList.add("done");
    }, { once: true });
    el.classList.add("in");
    if (!reduce) el.querySelectorAll("[data-to]").forEach(countUp);
  };
  if ("IntersectionObserver" in window && !reduce) {
    const groups = new Map();
    rvs.forEach(el => {
      const p = el.parentElement;
      const n = groups.get(p) || 0;
      el.style.transitionDelay = (Math.min(n, 6) * 0.08) + "s";
      groups.set(p, n + 1);
    });
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
    }), { threshold: .1, rootMargin: "0px 0px -30px 0px" });
    rvs.forEach(el => io.observe(el));
    setTimeout(() => rvs.forEach(el => { if (!el.classList.contains("in")) show(el); }), 4500);
  } else {
    rvs.forEach(el => el.classList.add("in"));
  }

  /* --- One-Click Copy Buttons --- */
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-copy]");
    if (!b) return;
    const orig = b.textContent;
    const done = t => { b.textContent = t; setTimeout(() => { b.textContent = orig; }, 1600); };
    try {
      navigator.clipboard.writeText(b.dataset.copy).then(() => done("Copied"), () => done("Copy failed"));
    } catch (_) { done("Copy failed"); }
  });

  /* --- Filter Pills (Curriculum, Experts, Gallery) --- */
  document.querySelectorAll("[data-filter-group]").forEach(bar => {
    const selector = bar.getAttribute("data-filter-group");
    const items = [...document.querySelectorAll(selector)];
    bar.querySelectorAll(".fbtn").forEach(btn => {
      btn.addEventListener("click", () => {
        bar.querySelectorAll(".fbtn").forEach(x => x.classList.remove("on"));
        btn.classList.add("on");
        const f = btn.dataset.filter;
        items.forEach(el => {
          const cats = (el.dataset.cat || "").split(",");
          el.style.display = (f === "all" || cats.includes(f)) ? "" : "none";
        });
      });
    });
  });

  /* --- FAQ Accordion --- */
  document.querySelectorAll(".faq-q").forEach(btn => {
    btn.addEventListener("click", () => btn.closest(".faq-item").classList.toggle("open"));
  });

  /* --- Gallery Lightbox --- */
  const lb = document.getElementById("lb");
  if (lb) {
    const img = document.getElementById("lbImg");
    const cap = document.getElementById("lbCap");
    const items = [...document.querySelectorAll(".gitem")];
    let idx = 0;
    const openAt = i => {
      idx = (i + items.length) % items.length;
      const it = items[idx];
      img.src = it.querySelector("img").src;
      cap.textContent = `${idx + 1} / ${items.length} — ${it.dataset.title || ""}`;
      lb.classList.add("open");
    };
    items.forEach((it, i) => it.addEventListener("click", () => openAt(i)));
    document.getElementById("lbClose")?.addEventListener("click", () => lb.classList.remove("open"));
    document.getElementById("lbPrev")?.addEventListener("click", () => openAt(idx - 1));
    document.getElementById("lbNext")?.addEventListener("click", () => openAt(idx + 1));
    lb.addEventListener("click", e => { if (e.target === lb) lb.classList.remove("open"); });
    document.addEventListener("keydown", e => {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") lb.classList.remove("open");
      if (e.key === "ArrowLeft") openAt(idx - 1);
      if (e.key === "ArrowRight") openAt(idx + 1);
    });
  }

  /* --- Online Submission Form + Live Word Count + Printable Receipt --- */
  const appForm = document.getElementById("rmcAppForm");
  if (appForm) {
    const sop = document.getElementById("sop");
    const wc = document.getElementById("sopWords");
    if (sop && wc) {
      sop.addEventListener("input", () => {
        const n = sop.value.trim() ? sop.value.trim().split(/\s+/).length : 0;
        wc.textContent = `${n} / 400 words`;
      });
    }
    const status = document.getElementById("appMsg");
    const receipt = document.getElementById("receiptCard");
    const submitBtn = document.getElementById("appSubmit");

    const fileToB64 = file => new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result.split(",")[1]);
      r.onerror = rej;
      r.readAsDataURL(file);
    });

    appForm.addEventListener("submit", async e => {
      e.preventDefault();
      status.className = "msg";
      if (!appForm.checkValidity()) {
        status.classList.add("err");
        status.textContent = "Please complete all mandatory (*) fields, attach your merged PDF, and check the attendance declaration.";
        return;
      }
      const file = document.getElementById("docPdf")?.files?.[0];
      if (file && file.size > 5 * 1024 * 1024) {
        status.classList.add("err");
        status.textContent = "Merged PDF exceeds 5 MB. Please compress your file and try again.";
        return;
      }
      const refId = `RMC-SBPG-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      const obj = Object.fromEntries(new FormData(appForm).entries());
      obj.referenceId = refId;
      obj.submittedAt = new Date().toLocaleString("en-IN");

      submitBtn.disabled = true;
      submitBtn.textContent = "Submitting...";
      try {
        if (SUBMISSION_ENDPOINT_URL) {
          const pdfBase64 = file ? await fileToB64(file) : "";
          const resp = await fetch(SUBMISSION_ENDPOINT_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ ...obj, fileName: file ? file.name : "", pdfBase64 })
          });
          if (!resp.ok) throw new Error("Server error");
        }
        const db = JSON.parse(localStorage.getItem("rmc_sbpg_apps") || "{}");
        db[refId] = {
          name: obj.fullName,
          quota: obj.quota,
          institution: obj.institution,
          status: "Received — Under Screening Committee Review",
          submittedAt: obj.submittedAt
        };
        localStorage.setItem("rmc_sbpg_apps", JSON.stringify(db));

        status.classList.add("ok");
        status.textContent = `Application submitted successfully! Reference ID: ${refId}`;
        if (receipt) {
          receipt.style.display = "block";
          document.getElementById("rcRef").textContent = refId;
          document.getElementById("rcName").textContent = obj.fullName;
          document.getElementById("rcEmail").textContent = obj.email;
          document.getElementById("rcQuota").textContent = obj.quota;
          document.getElementById("rcInst").textContent = obj.institution;
          document.getElementById("rcTime").textContent = obj.submittedAt;
          receipt.scrollIntoView({ behavior: "smooth" });
        }
        appForm.reset();
        if (wc) wc.textContent = "0 / 400 words";
      } catch (err) {
        status.classList.add("err");
        status.textContent = "Submission could not reach the live backend. Please check SUBMISSION_ENDPOINT_URL or contact the Course Secretariat.";
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Submit Official Application →";
      }
    });
  }

  /* --- Application Status Lookup --- */
  const trackBtn = document.getElementById("trackBtn");
  if (trackBtn) {
    trackBtn.addEventListener("click", () => {
      const id = (document.getElementById("trackInput")?.value || "").trim().toUpperCase();
      const out = document.getElementById("trackMsg");
      out.className = "msg";
      if (!id) {
        out.classList.add("err");
        out.textContent = "Enter a valid Reference ID (e.g., RMC-SBPG-2026-DEMO01).";
        return;
      }
      const db = JSON.parse(localStorage.getItem("rmc_sbpg_apps") || "{}");
      if (db[id]) {
        const a = db[id];
        out.classList.add("inf");
        out.innerHTML = `<strong>${id}</strong> · ${a.name} (${a.quota}, ${a.institution})<br>Status: <strong>${a.status}</strong> · Submitted: ${a.submittedAt}`;
      } else if (id === "RMC-SBPG-2026-DEMO01") {
        out.classList.add("ok");
        out.innerHTML = `<strong>RMC-SBPG-2026-DEMO01</strong> · Demo Scholar (Outside-State Quota)<br>Status: <strong>Provisionally Shortlisted by Screening Committee</strong>`;
      } else {
        out.classList.add("err");
        out.textContent = "No matching record found in browser storage. Connect your Google Sheet endpoint for live server tracking.";
      }
    });
  }

  /* --- Forwarding Letter Generator (Downloads Page) --- */
  const flBtn = document.getElementById("genFlBtn");
  if (flBtn) {
    flBtn.addEventListener("click", () => {
      document.getElementById("lpScholar").textContent = document.getElementById("flName").value.trim() || "[Scholar Full Name]";
      document.getElementById("lpDeg").textContent = document.getElementById("flDeg").value.trim() || "Ph.D. Research Scholar";
      document.getElementById("lpDept").textContent = document.getElementById("flDept").value.trim() || "[Department & University]";
      document.getElementById("lpSup").textContent = document.getElementById("flSup").value.trim() || "[Supervisor / HOD Name]";
      const box = document.getElementById("flPreview");
      box.style.display = "block";
      box.scrollIntoView({ behavior: "smooth" });
    });
  }

  /* --- Contact Form --- */
  const cForm = document.getElementById("contactForm");
  if (cForm) {
    cForm.addEventListener("submit", e => {
      e.preventDefault();
      const box = document.getElementById("cMsgBox");
      box.className = "msg ok";
      box.textContent = "Your inquiry has been logged for Dr. Uma Kant Singh's Course Secretariat. Expect a response within 24–48 working hours.";
      cForm.reset();
    });
  }
})();
