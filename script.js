// ---------- Footer year ----------
// Keeps the © year current without editing it every January.
document.getElementById("year").textContent = new Date().getFullYear();

// ---------- Slide-in animations ----------
const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

// No observer when motion is reduced or the browser is too old.
const observer =
  prefersReducedMotion || !("IntersectionObserver" in window)
    ? null
    : new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.15, rootMargin: "0px 0px -40px 0px" },
      );

// Gives each child of a .stagger group a slightly longer delay.
function applyStagger(group) {
  [...group.children].forEach((child, i) => {
    child.style.setProperty("--delay", `${i * 100}ms`);
  });
}

// Starts watching elements so they slide in when scrolled to.
function observeReveals(elements) {
  elements.forEach((el) => {
    if (observer) observer.observe(el);
    else el.classList.add("is-visible");
  });
}

// Everything already in the HTML.
document.querySelectorAll(".stagger").forEach(applyStagger);
observeReveals(document.querySelectorAll(".reveal"));

// ---------- Open outside links in a new tab ----------
document.querySelectorAll('a[href^="http"]').forEach((link) => {
  if (link.hostname !== location.hostname) {
    link.target = "_blank";
    link.rel = "noopener";
  }
});
