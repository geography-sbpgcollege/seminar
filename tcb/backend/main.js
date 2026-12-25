/* ==========================================================================
   ICSSR-Sponsored RMC Portal — Shared Interactivity
   ========================================================================== */

// Set your Google Apps Script Web App URL or PHP Endpoint here:
const SUBMISSION_ENDPOINT_URL = "";
// Set target Course Start Date (ISO Format: YYYY-MM-DDTHH:MM:SS+05:30)
const COURSE_START_DATE = "2027-02-15T09:30:00+05:30";

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initMobileNav();
  initActiveNav();
  initCountdown();
  initFilters();
  initFaq();
  initLightbox();
  initSubmissionForm();
  initStatusLookup();
  initForwardingLetter();
  initContactForm();
});

/* Theme Switcher (persists in localStorage across all pages) */
function initTheme() {
  const saved = localStorage.getItem("rmc_theme") || "default";
  applyTheme(saved);
  document.querySelectorAll("[data-set-theme]").forEach(btn => {
    btn.addEventListener("click", () => {
      const theme = btn.getAttribute("data-set-theme");
      localStorage.setItem("rmc_theme", theme);
      applyTheme(theme);
    });
  });
}

function applyTheme(theme) {
  if (theme === "default") {
    document.documentElement.removeAttribute("data-theme");
  } else {
    document.documentElement.setAttribute("data-theme", theme);
  }
  document.querySelectorAll("[data-set-theme]").forEach(b => {
    b.classList.toggle("active", b.getAttribute("data-set-theme") === theme);
  });
}

/* Mobile Menu */
function initMobileNav() {
  const btn = document.getElementById("hamburgerBtn");
  const nav = document.getElementById("navLinks");
  if (!btn || !nav) return;
  btn.addEventListener("click", () => nav.classList.toggle("open"));
}

/* Highlight Active Page in Navbar */
function initActiveNav() {
  const current = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a").forEach(a => {
    const href = a.getAttribute("href");
    if (href === current) a.classList.add("active");
  });
}

/* Live Countdown */
function initCountdown() {
  const dEl = document.getElementById("cd-days");
  if (!dEl) return;
  const hEl = document.getElementById("cd-hours");
  const mEl = document.getElementById("cd-mins");
  const sEl = document.getElementById("cd-secs");
  const target = new Date(COURSE_START_DATE).getTime();

  function tick() {
    const diff = Math.max(0, target - Date.now());
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);
    dEl.textContent = String(days).padStart(2, "0");
    hEl.textContent = String(hours).padStart(2, "0");
    mEl.textContent = String(mins).padStart(2, "0");
    sEl.textContent = String(secs).padStart(2, "0");
  }
  tick();
  setInterval(tick, 1000);
}

/* Generic Filter System (Curriculum Days, Experts, Gallery) */
function initFilters() {
  document.querySelectorAll("[data-filter-group]").forEach(group => {
    const targetSelector = group.getAttribute("data-filter-group");
    const items = document.querySelectorAll(targetSelector);
    group.querySelectorAll(".filter-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        group.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        const val = btn.getAttribute("data-filter");
        items.forEach(item => {
          const cats = (item.getAttribute("data-cat") || "").split(",");
          const show = val === "all" || cats.includes(val);
          item.style.display = show ? "" : "none";
        });
      });
    });
  });
}

/* FAQ Accordion */
function initFaq() {
  document.querySelectorAll(".faq-q").forEach(btn => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      item.classList.toggle("open");
    });
  });
}

/* Lightbox Gallery */
function initLightbox() {
  const lb = document.getElementById("lightbox");
  if (!lb) return;
  const img = document.getElementById("lbImg");
  const cap = document.getElementById("lbCaption");
  const cards = Array.from(document.querySelectorAll(".gallery-card"));
  let idx = 0;

  function show(i) {
    idx = (i + cards.length) % cards.length;
    const card = cards[idx];
    img.src = card.querySelector("img").src;
    cap.textContent = card.getAttribute("data-title") || "";
    lb.classList.add("open");
  }

  cards.forEach((c, i) => c.addEventListener("click", () => show(i)));
  document.getElementById("lbClose")?.addEventListener("click", () => lb.classList.remove("open"));
  document.getElementById("lbPrev")?.addEventListener("click", () => show(idx - 1));
  document.getElementById("lbNext")?.addEventListener("click", () => show(idx + 1));
  lb.addEventListener("click", e => { if (e.target === lb) lb.classList.remove("open"); });
  document.addEventListener("keydown", e => {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") lb.classList.remove("open");
    if (e.key === "ArrowLeft") show(idx - 1);
    if (e.key === "ArrowRight") show(idx + 1);
  });
}

/* Submission Panel with Word Counter, PDF Check & Printable Receipt */
function initSubmissionForm() {
  const form = document.getElementById("rmcApplicationForm");
  if (!form) return;

  const sop = document.getElementById("sop");
  const wordCountEl = document.getElementById("sopWordCount");
  if (sop && wordCountEl) {
    sop.addEventListener("input", () => {
      const words = sop.value.trim() ? sop.value.trim().split(/\s+/).length : 0;
      wordCountEl.textContent = `${words} / 400 words`;
    });
  }

  const status = document.getElementById("appStatus");
  const receiptBox = document.getElementById("receiptBox");
  const submitBtn = document.getElementById("appSubmitBtn");

  form.addEventListener("submit", async e => {
    e.preventDefault();
    status.className = "alert";
    status.textContent = "";

    if (!form.checkValidity()) {
      status.classList.add("error");
      status.textContent = "Please complete all mandatory fields (*), attach your merged PDF, and accept the attendance declaration.";
      return;
    }

    const fileInput = document.getElementById("docPdf");
    const file = fileInput?.files?.[0];
    if (file && file.size > 5 * 1024 * 1024) {
      status.classList.add("error");
      status.textContent = "Uploaded PDF exceeds 5 MB. Please compress and re-upload.";
      return;
    }

    const refId = "RMC-SBPG-" + new Date().getFullYear() + "-" + Math.floor(100000 + Math.random() * 900000);
    const dataObj = Object.fromEntries(new FormData(form).entries());
    dataObj.referenceId = refId;
    dataObj.submittedAt = new Date().toLocaleString("en-IN");

    submitBtn.disabled = true;
    submitBtn.textContent = "Submitting Application...";

    try {
      if (SUBMISSION_ENDPOINT_URL) {
        let pdfBase64 = "";
        if (file) {
          pdfBase64 = await fileToBase64(file);
        }
        const payload = { ...dataObj, fileName: file ? file.name : "", pdfBase64 };
        const res = await fetch(SUBMISSION_ENDPOINT_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error("Network response was not ok");
      }

      // Save locally for demo status lookup
      const stored = JSON.parse(localStorage.getItem("rmc_apps") || "{}");
      stored[refId] = {
        name: dataObj.fullName,
        quota: dataObj.quota,
        institution: dataObj.institution,
        status: "Received — Pending Screening Committee Review",
        submittedAt: dataObj.submittedAt
      };
      localStorage.setItem("rmc_apps", JSON.stringify(stored));

      status.classList.add("success");
      status.textContent = `Application submitted successfully! Your Reference ID is ${refId}.`;

      if (receiptBox) {
        receiptBox.style.display = "block";
        document.getElementById("rcRef").textContent = refId;
        document.getElementById("rcName").textContent = dataObj.fullName;
        document.getElementById("rcEmail").textContent = dataObj.email;
        document.getElementById("rcQuota").textContent = dataObj.quota;
        document.getElementById("rcInst").textContent = dataObj.institution;
        document.getElementById("rcTime").textContent = dataObj.submittedAt;
        receiptBox.scrollIntoView({ behavior: "smooth" });
      }
      form.reset();
      if (wordCountEl) wordCountEl.textContent = "0 / 400 words";
    } catch (err) {
      status.classList.add("error");
      status.textContent = "Could not connect to the submission backend. Please verify ENDPOINT_URL or try again.";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Submit Official Application";
    }
  });
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* Application Status Lookup (Demo using localStorage + sample ID) */
function initStatusLookup() {
  const btn = document.getElementById("trackBtn");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const id = (document.getElementById("trackInput")?.value || "").trim().toUpperCase();
    const out = document.getElementById("trackResult");
    out.className = "alert";
    if (!id) {
      out.classList.add("error");
      out.textContent = "Please enter a valid Reference ID (e.g., RMC-SBPG-2026-102488).";
      return;
    }
    const stored = JSON.parse(localStorage.getItem("rmc_apps") || "{}");
    if (stored[id]) {
      const a = stored[id];
      out.classList.add("info");
      out.innerHTML = `<strong>${id}</strong> — ${a.name} (${a.quota}, ${a.institution})<br>Status: <strong>${a.status}</strong> · Submitted: ${a.submittedAt}`;
    } else if (id === "RMC-SBPG-2026-DEMO01") {
      out.classList.add("success");
      out.innerHTML = `<strong>RMC-SBPG-2026-DEMO01</strong> — Sample Scholar (Outside-State Quota)<br>Status: <strong>Provisionally Shortlisted by Screening Committee</strong>`;
    } else {
      out.classList.add("error");
      out.textContent = "No application found with that Reference ID in local records. (Connect your live Google Sheet/PHP API to query server records.)";
    }
  });
}

/* Printable Forwarding Letter Generator on Downloads Page */
function initForwardingLetter() {
  const btn = document.getElementById("genLetterBtn");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const name = document.getElementById("flName").value.trim() || "[Scholar Full Name]";
    const deg = document.getElementById("flDeg").value.trim() || "Ph.D. Research Scholar";
    const dept = document.getElementById("flDept").value.trim() || "[Department & University]";
    const sup = document.getElementById("flSup").value.trim() || "[Research Supervisor / HOD Name]";
    const preview = document.getElementById("letterPreview");
    preview.style.display = "block";
    document.getElementById("lpScholar").textContent = name;
    document.getElementById("lpStatus").textContent = deg;
    document.getElementById("lpDept").textContent = dept;
    document.getElementById("lpSup").textContent = sup;
    preview.scrollIntoView({ behavior: "smooth" });
  });
}

/* Contact Inquiry Form */
function initContactForm() {
  const form = document.getElementById("contactForm");
  if (!form) return;
  form.addEventListener("submit", e => {
    e.preventDefault();
    const box = document.getElementById("contactStatus");
    box.className = "alert success";
    box.textContent = "Thank you! Your inquiry has been logged for the RMC Course Secretariat. You will receive a reply within 24–48 working hours.";
    form.reset();
  });
}
