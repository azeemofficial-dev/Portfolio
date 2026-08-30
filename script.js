/* ── Year ── */
const yearNode = document.getElementById("year");
if (yearNode) {
  yearNode.textContent = String(new Date().getFullYear());
}

/* ── Reveal Setup ── */
const cards = Array.from(document.querySelectorAll(".card, .achievement-card, .cert-card"));
for (const card of cards) {
  card.classList.add("reveal", "reveal-card");
}

const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
      }
    }
  },
  { threshold: 0.12 }
);

const revealNodes = Array.from(document.querySelectorAll(".reveal"));
for (const [index, node] of revealNodes.entries()) {
  node.style.transitionDelay = `${Math.min(index * 90, 420)}ms`;
  observer.observe(node);
}

/* ── Motion Check ── */
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ═══════════════════════════════════════════
   CINEMATIC ENTRANCE ANIMATIONS (GSAP)
   ═══════════════════════════════════════════ */
if (typeof gsap !== "undefined" && !prefersReducedMotion) {
  gsap.set("[data-anim='title-azeem'] .letter, [data-anim='title-ahmed'] .letter", { x: -80, opacity: 0, filter: "blur(12px)" });
  gsap.set("[data-anim='red-disc']", { scale: 0 });
  gsap.set(".poster-cutout", { y: 80, opacity: 0 });
  gsap.set("[data-anim='nav-item']", { y: -20, opacity: 0 });
  gsap.set("[data-anim='meta-bar']", { y: 20, opacity: 0 });
  gsap.set("[data-anim='bottom-bar'] p", { opacity: 0 });
  gsap.set("[data-anim='cta']", { scale: 0.85, opacity: 0 });

  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

  tl.to("[data-anim='title-azeem'] .letter", {
    x: 0,
    opacity: 1,
    filter: "blur(0px)",
    duration: 0.8,
    stagger: 0.08
  })
    .to("[data-anim='title-ahmed'] .letter", {
      x: 0,
      opacity: 1,
      filter: "blur(0px)",
      duration: 0.8,
      stagger: 0.08
    }, "<0.2")
    .to("[data-anim='red-disc']", {
      scale: 1,
      duration: 1.2,
      ease: "back.out(1.4)",
      onComplete: () => {
        const disc = document.querySelector("[data-anim='red-disc']");
        if (disc) disc.classList.add("disc-animated");
      }
    }, "<0.3")
    .to(".poster-cutout", {
      y: 0,
      opacity: 1,
      duration: 1,
      ease: "power2.out"
    }, "-=0.5")
    .to("[data-anim='nav-item']", {
      y: 0,
      opacity: 1,
      duration: 0.6,
      stagger: 0.08,
      ease: "power2.out"
    }, "-=0.8")
    .to("[data-anim='meta-bar']", {
      y: 0,
      opacity: 1,
      duration: 0.6,
      ease: "power2.out"
    }, "<0.2")
    .to("[data-anim='bottom-bar'] p", {
      opacity: 1,
      duration: 0.6
    }, "-=0.2")
    .to("[data-anim='cta']", {
      scale: 1,
      opacity: 1,
      duration: 0.5,
      stagger: 0.1,
      ease: "back.out(1.5)"
    }, "-=0.2");
}

/* ── Poster Depth on Scroll ── */
const poster = document.querySelector(".poster");

if (poster && !prefersReducedMotion) {
  const updatePosterDepth = () => {
    const rect = poster.getBoundingClientRect();
    const viewportHeight = window.innerHeight || 1;
    const centerOffset = rect.top + rect.height / 2 - viewportHeight / 2;
    const normalized = Math.max(-1, Math.min(1, centerOffset / viewportHeight));

    const rotateX = normalized * 3.6;
    const rotateY = -normalized * 6.2;
    const shiftY = -normalized * 14;
    const titleShift = normalized * 18;
    const cutoutShift = -normalized * 24;
    const glowShift = normalized * 28;

    poster.style.setProperty("--poster-rx", `${rotateX.toFixed(2)}deg`);
    poster.style.setProperty("--poster-ry", `${rotateY.toFixed(2)}deg`);
    poster.style.setProperty("--poster-shift", `${shiftY.toFixed(2)}px`);
    poster.style.setProperty("--title-shift", `${titleShift.toFixed(2)}px`);
    poster.style.setProperty("--cutout-shift", `${cutoutShift.toFixed(2)}px`);
    poster.style.setProperty("--glow-shift", `${glowShift.toFixed(2)}px`);
  };

  let ticking = false;
  const scheduleUpdate = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      updatePosterDepth();
      ticking = false;
    });
  };

  updatePosterDepth();
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
}

/* ── Active Nav Tracking ── */
const trackedLinks = Array.from(
  document.querySelectorAll(".poster-brand, .poster-nav-link, .poster-icon-link, .footer-links a")
);
const trackedSections = Array.from(document.querySelectorAll("section[id]"));

const refreshActiveNav = () => {
  let activeId = "top";
  for (const section of trackedSections) {
    if (section.getBoundingClientRect().top <= window.innerHeight * 0.36) {
      activeId = section.id;
    }
  }
  if (window.scrollY < 120) {
    activeId = "top";
  }

  for (const link of trackedLinks) {
    const href = link.getAttribute("href");
    if (!href || !href.startsWith("#")) continue;
    link.classList.toggle("active", href === `#${activeId}`);
  }
};

refreshActiveNav();
window.addEventListener("scroll", refreshActiveNav, { passive: true });
window.addEventListener("resize", refreshActiveNav);

/* ═══════════════════════════════════════════
   3D INTERACTIVE EFFECTS & TILT
   ═══════════════════════════════════════════ */
if (!prefersReducedMotion) {
  const cursorGlow = document.querySelector(".cursor-glow");
  let glowX = 0, glowY = 0, currentGlowX = 0, currentGlowY = 0;
  let glowActive = false;

  if (cursorGlow) {
    document.addEventListener("mousemove", (e) => {
      glowX = e.clientX;
      glowY = e.clientY;
      if (!glowActive) {
        glowActive = true;
        cursorGlow.classList.add("active");
      }
    });

    document.addEventListener("mouseleave", () => {
      glowActive = false;
      cursorGlow.classList.remove("active");
    });

    const animateGlow = () => {
      currentGlowX += (glowX - currentGlowX) * 0.12;
      currentGlowY += (glowY - currentGlowY) * 0.12;
      cursorGlow.style.left = `${currentGlowX}px`;
      cursorGlow.style.top = `${currentGlowY}px`;
      requestAnimationFrame(animateGlow);
    };
    animateGlow();
  }

  const tiltElements = Array.from(
    document.querySelectorAll(".card, .tilt-card, .cert-card")
  );

  for (const el of tiltElements) {
    el.addEventListener("mousemove", (e) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const normalizedX = (x - centerX) / centerX;
      const normalizedY = (y - centerY) / centerY;

      const rotateX = -normalizedY * 7;
      const rotateY = normalizedX * 7;

      el.style.setProperty("--card-rx", `${rotateX.toFixed(2)}deg`);
      el.style.setProperty("--card-ry", `${rotateY.toFixed(2)}deg`);
      el.style.setProperty("--glow-x", `${x}px`);
      el.style.setProperty("--glow-y", `${y}px`);

      el.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(4px) scale(1.02)`;
      el.style.transition = "transform 0.1s ease-out, border-color 0.35s ease, box-shadow 0.35s ease";
    });

    el.addEventListener("mouseleave", () => {
      el.style.setProperty("--card-rx", "0deg");
      el.style.setProperty("--card-ry", "0deg");
      el.style.transform = "";
      el.style.transition = "";
    });
  }

  const shapes = Array.from(document.querySelectorAll(".shape"));
  const parallaxFactors = [0.03, -0.025, 0.04, -0.035, 0.02];

  const updateShapeParallax = () => {
    const scrollY = window.scrollY;
    for (let i = 0; i < shapes.length; i++) {
      const factor = parallaxFactors[i] || 0.02;
      const translateY = scrollY * factor;
      shapes[i].style.marginTop = `${translateY.toFixed(1)}px`;
    }
  };

  let shapeTicking = false;
  const scheduleShapeUpdate = () => {
    if (shapeTicking) return;
    shapeTicking = true;
    requestAnimationFrame(() => {
      updateShapeParallax();
      shapeTicking = false;
    });
  };

  updateShapeParallax();
  window.addEventListener("scroll", scheduleShapeUpdate, { passive: true });

  const buttons = Array.from(document.querySelectorAll(".btn, .project-link, .contact-link, .poster-icon-link"));

  for (const btn of buttons) {
    btn.addEventListener("mousemove", (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;

      btn.style.transform = `perspective(600px) translateX(${(x * 0.15).toFixed(1)}px) translateY(${(y * 0.15).toFixed(1)}px) translateZ(6px)`;
    });

    btn.addEventListener("mouseleave", () => {
      btn.style.transform = "";
    });
  }
}

/* ═══════════════════════════════════════════
   CERTIFICATES SLIDER CONTROLS
   ═══════════════════════════════════════════ */
const certTrack = document.getElementById("cert-track");
const prevBtn = document.getElementById("slider-prev");
const nextBtn = document.getElementById("slider-next");

if (certTrack && prevBtn && nextBtn) {
  let scrollAmount = 0;
  const step = 340;

  nextBtn.addEventListener("click", () => {
    certTrack.scrollBy({ left: step, behavior: "smooth" });
  });

  prevBtn.addEventListener("click", () => {
    certTrack.scrollBy({ left: -step, behavior: "smooth" });
  });
}

/* ═══════════════════════════════════════════
   LIGHTBOX & DOCUMENT MODAL VIEWERS
   ═══════════════════════════════════════════ */
const modal = document.getElementById("doc-modal");
const modalTitle = document.getElementById("modal-title");
const modalBody = document.getElementById("modal-body");
const modalDownloadBtn = document.getElementById("modal-download-btn");
const modalCloseBtn = document.getElementById("modal-close-btn");
const modalOkBtn = document.getElementById("modal-ok-btn");

function openModal(title, fileUrl, isPdf = false) {
  if (!modal || !modalBody) return;

  modalTitle.textContent = title || "Document Viewer";
  modalDownloadBtn.href = fileUrl;
  modalBody.innerHTML = "";

  if (fileUrl.toLowerCase().endsWith(".pdf") || isPdf) {
    const iframe = document.createElement("iframe");
    iframe.src = fileUrl;
    modalBody.appendChild(iframe);
  } else {
    const img = document.createElement("img");
    img.src = fileUrl;
    img.alt = title;
    modalBody.appendChild(img);
  }

  modal.classList.add("active");
  modal.setAttribute("aria-hidden", "false");
}

function closeModal() {
  if (!modal) return;
  modal.classList.remove("active");
  modal.setAttribute("aria-hidden", "true");
  if (modalBody) modalBody.innerHTML = "";
}

if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeModal);
if (modalOkBtn) modalOkBtn.addEventListener("click", closeModal);
if (modal) {
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
}

// Certificate card clicks
document.querySelectorAll(".cert-card").forEach((card) => {
  card.addEventListener("click", () => {
    const imgUrl = card.getAttribute("data-img") || card.getAttribute("data-pdf");
    const pdfUrl = card.getAttribute("data-pdf") || imgUrl;
    const title = card.getAttribute("data-title") || "Certificate";
    openModal(title, pdfUrl || imgUrl);
  });
});

// View Document buttons (e.g. Acceptance Letters)
document.querySelectorAll(".view-doc-btn").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const docUrl = btn.getAttribute("data-doc");
    const title = btn.getAttribute("data-title") || "Document";
    if (docUrl) {
      openModal(title, docUrl);
    }
  });
});

/* ── Timeline Connector Lines ── */
const drawTimelineLines = () => {
  const container = document.querySelector('.achievements-timeline');
  const svg = document.getElementById('timeline-svg');
  if (!container || !svg) return;

  const cards = Array.from(container.querySelectorAll('.achievement-card'));
  if (cards.length < 2) return;

  svg.innerHTML = '';
  const containerRect = container.getBoundingClientRect();

  for (let i = 0; i < cards.length - 1; i++) {
    const card1 = cards[i];
    const card2 = cards[i + 1];

    const rect1 = card1.getBoundingClientRect();
    const rect2 = card2.getBoundingClientRect();

    const isMobile = window.innerWidth <= 768;
    let x1, y1, x2, y2;

    if (isMobile) {
      x1 = (rect1.left + rect1.width / 2) - containerRect.left;
      y1 = rect1.bottom - containerRect.top;
      x2 = (rect2.left + rect2.width / 2) - containerRect.left;
      y2 = rect2.top - containerRect.top;
    } else {
      if (card1.classList.contains('left')) {
        x1 = rect1.right - containerRect.left;
        y1 = rect1.top + (rect1.height * 0.7) - containerRect.top;
        x2 = rect2.left - containerRect.left;
        y2 = rect2.top + (rect2.height * 0.3) - containerRect.top;
      } else {
        x1 = rect1.left - containerRect.left;
        y1 = rect1.top + (rect1.height * 0.7) - containerRect.top;
        x2 = rect2.right - containerRect.left;
        y2 = rect2.bottom - containerRect.top;
      }
    }

    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x1);
    line.setAttribute('y1', y1);
    line.setAttribute('x2', x2);
    line.setAttribute('y2', y2);
    line.setAttribute('stroke', 'rgba(16, 185, 129, 0.45)');
    line.setAttribute('stroke-width', '2');
    line.setAttribute('stroke-dasharray', '8 6');

    svg.appendChild(line);
  }
};

window.addEventListener('resize', drawTimelineLines);
window.addEventListener('load', drawTimelineLines);
setTimeout(drawTimelineLines, 150);
