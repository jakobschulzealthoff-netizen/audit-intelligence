const header = document.querySelector(".site-header");
const nav = document.querySelector("#site-nav");
const navToggle = document.querySelector(".nav-toggle");
const navLinks = [...document.querySelectorAll("[data-nav-link]")];
const spineLinks = [...document.querySelectorAll("[data-spine-link]")];
const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

function setMenuOpen(open) {
  nav?.classList.toggle("is-open", open);
  navToggle?.setAttribute("aria-expanded", String(open));
  navToggle?.setAttribute("aria-label", open ? "Navigation schließen" : "Navigation öffnen");
}

navToggle?.addEventListener("click", (event) => {
  event.stopPropagation();
  setMenuOpen(navToggle.getAttribute("aria-expanded") !== "true");
});

navLinks.forEach((link) => link.addEventListener("click", () => setMenuOpen(false)));

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setMenuOpen(false);
});

document.addEventListener("click", (event) => {
  if (!header?.contains(event.target)) setMenuOpen(false);
});

let scrollFrame = 0;

function updateActiveNavigation() {
  scrollFrame = 0;
  const offset = (header?.offsetHeight || 0) + 56;
  let activeSection = sections[0];

  sections.forEach((section) => {
    if (section.getBoundingClientRect().top <= offset) activeSection = section;
  });

  navLinks.forEach((link) => {
    const active = link.getAttribute("href") === `#${activeSection?.id}`;
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });

  spineLinks.forEach((link) => {
    const active = link.getAttribute("href") === `#${activeSection?.id}`;
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

window.addEventListener("scroll", () => {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateActiveNavigation);
}, { passive: true });

window.addEventListener("resize", () => {
  if (window.innerWidth > 1100) setMenuOpen(false);
  updateActiveNavigation();
});

updateActiveNavigation();

const deckSlides = [...document.querySelectorAll(".deck-slide")];

deckSlides.forEach((slide) => {
  const topLevelChildren = [...slide.children];

  topLevelChildren.forEach((child, index) => {
    if (child.classList.contains("hero-image") || child.classList.contains("hero-shade")) return;
    child.dataset.reveal = "";
    child.style.setProperty("--reveal-delay", `${Math.min(index * 90, 270)}ms`);
  });

  const staggerItems = slide.querySelectorAll("article, .demo-steps > div, .workflow-list > li, .security-links > a, .report-table > div");
  staggerItems.forEach((item, index) => {
    item.dataset.stagger = "";
    item.style.setProperty("--stagger-delay", `${120 + (index * 85)}ms`);
  });

  const marker = document.createElement("span");
  marker.className = "vertebra-marker";
  marker.setAttribute("aria-hidden", "true");
  slide.append(marker);

  const frame = document.createElement("span");
  frame.className = "slide-frame";
  frame.setAttribute("aria-hidden", "true");
  slide.append(frame);

  const scanner = document.createElement("span");
  scanner.className = "slide-scanner";
  scanner.setAttribute("aria-hidden", "true");
  slide.append(scanner);
});

if ("IntersectionObserver" in window) {
  const slideObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        deckSlides.forEach((slide) => slide.classList.toggle("is-active", slide === entry.target));
      }
    });
  }, { rootMargin: "-28% 0px -28%", threshold: 0.12 });

  deckSlides.forEach((slide) => slideObserver.observe(slide));
} else {
  deckSlides.forEach((slide) => slide.classList.add("is-visible"));
}

const spineProgress = document.querySelector(".spine-progress");
const centralSpine = document.querySelector(".central-spine");
const hero = document.querySelector(".hero");
const auditOutcome = document.querySelector(".audit-outcome");
let motionFrame = 0;

function updateMotion() {
  motionFrame = 0;
  const scrollRange = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollRange > 0 ? Math.min(window.scrollY / scrollRange, 1) : 0;
  spineProgress?.style.setProperty("--spine-progress", String(progress));
  centralSpine?.style.setProperty("--spine-progress", String(Math.max(progress, 0.06)));
  centralSpine?.style.setProperty("--spine-float", `${Math.sin(window.scrollY / 520) * 7}px`);
  centralSpine?.style.setProperty("--spine-travel", `${progress * window.innerHeight * 0.78}px`);
  hero?.style.setProperty("--hero-shift", `${Math.min(window.scrollY * 0.14, 110)}px`);
}

window.addEventListener("scroll", () => {
  if (!motionFrame) motionFrame = requestAnimationFrame(updateMotion);
}, { passive: true });

updateMotion();

if (auditOutcome && window.matchMedia("(pointer: fine)").matches) {
  auditOutcome.addEventListener("pointermove", (event) => {
    const bounds = auditOutcome.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    auditOutcome.style.setProperty("--tilt-x", `${y * -5}deg`);
    auditOutcome.style.setProperty("--tilt-y", `${x * 7}deg`);
  });

  auditOutcome.addEventListener("pointerleave", () => {
    auditOutcome.style.setProperty("--tilt-x", "0deg");
    auditOutcome.style.setProperty("--tilt-y", "0deg");
  });
}

const contactForm = document.querySelector("#contact-form");
const formStatus = contactForm?.querySelector(".form-status");

contactForm?.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!contactForm.checkValidity()) {
    contactForm.reportValidity();
    return;
  }

  const formData = new FormData(contactForm);
  if (String(formData.get("Website") || "").trim()) return;

  const subject = `Audit Intelligence Anfrage: ${formData.get("Anfrage")}`;
  const body = [
    `Name: ${formData.get("Name")}`,
    `E-Mail: ${formData.get("E-Mail")}`,
    `Unternehmen: ${formData.get("Unternehmen")}`,
    `Anfrage: ${formData.get("Anfrage")}`,
    "",
    String(formData.get("Nachricht") || "")
  ].join("\n");

  if (formStatus) {
    formStatus.hidden = false;
    formStatus.textContent = "Der E-Mail-Entwurf wurde geöffnet. Bitte prüfe und sende ihn in deinem E-Mail-Programm ab.";
  }

  window.location.href = `mailto:jakob.schulzealthoff@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});
