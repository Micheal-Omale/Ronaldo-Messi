/**
 * Footer — the credits rolling on a great match.
 *
 * Three moves, one section:
 *
 *   The marquee — one always-running xPercent loop across a duplicated
 *   track. Scroll velocity never rebuilds it; it only shoves timeScale —
 *   hard down-flicks send it faster, upward flicks run it backwards, then
 *   a settle tween eases it home to baseline.
 *
 *   The reveal — one play-once timeline off a single ScrollTrigger
 *   (top 80%): "GOAT ERA" unmasks word by word with "ERA" taking the
 *   overshoot punch, then the marquee, credit and bar rise in sequence.
 *
 *   The credit — "Mike" is the footer's one interactive accent: an
 *   underline wipes through and the name takes a kit color, alternating
 *   CR7 red / Messi blue on successive hovers. The debate never settles.
 *
 * Transforms + autoAlpha only; viewport-relative distances are functions
 * so they resolve fresh when the tween first renders. Reduced motion adds
 * .is-static — everything sits settled and the loop never starts.
 */

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
// One shared Lenis instance for the whole page (gsap.ticker + ScrollTrigger).
import "./smooth-scroll.js";

gsap.registerPlugin(ScrollTrigger);

window.addEventListener("load", () => {
  const footer = document.querySelector(".footer");
  if (!footer) return;

  // Live year — same pattern as the hero footer's #year.
  const yearEl = document.getElementById("footer-year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // --- Reduced motion: no loop, no reveals — CSS shows everything settled
  //     and gives "Mike" a plain color swap on hover.
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    footer.classList.add("is-static");
    return;
  }

  const wh = () => window.innerHeight;

  // ==========================================================================
  // MARQUEE — always running; scroll only bends its time
  // ==========================================================================

  const marquee = footer.querySelector(".marquee");
  const track = footer.querySelector(".marquee-track");

  // Two identical strips: when each has traveled its own width, strip two
  // sits exactly where strip one began — the wrap is invisible. The band is
  // decorative (aria-hidden in the HTML); the phrase reads in the credit.
  marquee.appendChild(track.cloneNode(true));
  const tracks = gsap.utils.toArray(".marquee-track", marquee);

  // The base loop. It's never rebuilt — velocity only modulates timeScale.
  // Parked until the band scrolls into view; there's nothing to see before.
  const loop = gsap.to(tracks, {
    xPercent: -100,
    duration: 24,
    ease: "none",
    repeat: -1,
    paused: true,
  });

  // Velocity → timeScale, nothing else. Each scroll tick shoves the loop,
  // then one overwrite-safe tween eases it back to baseline 1. Touch flicks
  // report huge velocities, so coarse pointers get a gentler push.
  const push = window.matchMedia("(hover: none)").matches ? 1 / 1200 : 1 / 500;

  ScrollTrigger.create({
    trigger: footer,
    start: "top bottom",
    end: "bottom top",
    onToggle: (self) => (self.isActive ? loop.play() : loop.pause()),
    onUpdate: (self) => {
      loop.timeScale(gsap.utils.clamp(-3, 3, 1 + self.getVelocity() * push));
      gsap.to(loop, { timeScale: 1, duration: 0.8, ease: "power2.out", overwrite: true });
    },
  });

  // ==========================================================================
  // REVEAL — one timeline, played once on approach
  // ==========================================================================

  const words = gsap.utils.toArray(".f-word-inner", footer);
  const era = footer.querySelector(".f-word--era");
  const credit = footer.querySelector(".f-credit");
  const bar = footer.querySelector(".footer-bar");

  const reveal = gsap
    .timeline({ paused: true })
    // "GOAT ERA" unmasks word by word — same masks as "WHO IS YOUR GOAT?".
    .fromTo(
      words,
      { yPercent: 115 },
      { yPercent: 0, duration: 0.8, ease: "power4.out", stagger: 0.1 },
      0
    )
    // "ERA" lands with the overshoot punch: the wrapper scales while the
    // inner span unmasks — the two transforms compose (and the mask scales
    // with its content, so the overshoot never clips).
    // immediateRender: these sit later in the timeline, but their hidden
    // "from" state must apply at load — not snap on when the playhead
    // reaches them mid-reveal.
    .fromTo(
      era,
      { scale: 0.82, transformOrigin: "50% 100%" },
      { scale: 1, duration: 0.9, ease: "back.out(1.8)", immediateRender: true },
      0.08
    )
    .fromTo(
      marquee,
      { autoAlpha: 0, y: () => wh() * 0.04 },
      { autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out", immediateRender: true },
      0.25
    )
    .fromTo(
      [credit, bar],
      { autoAlpha: 0, y: 14 },
      { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out", stagger: 0.12, immediateRender: true },
      0.5
    );

  ScrollTrigger.create({
    trigger: footer,
    start: "top 80%",
    once: true,
    onEnter: () => reveal.play(),
  });

  // ==========================================================================
  // "MIKE" — the one interactive accent
  // ==========================================================================

  const mike = footer.querySelector(".credit-name");
  const underline = footer.querySelector(".credit-underline");

  // The underline lives inside the name's overflow-hidden box — the same
  // masking trick as the word reveals. It always wipes in from the left and
  // exits right, so a mid-wipe pointer-leave just carries it through.
  const kits = ["#e63329", "#75aadb"];
  let hovers = 0;

  gsap.set(underline, { xPercent: -101 });

  mike.addEventListener("pointerenter", () => {
    const kit = kits[hovers++ % kits.length];
    gsap.set(underline, { backgroundColor: kit });
    gsap.fromTo(
      underline,
      { xPercent: -101 },
      { xPercent: 0, duration: 0.35, ease: "power2.out", overwrite: true }
    );
    gsap.to(mike, { color: kit, duration: 0.35, ease: "power2.out", overwrite: "auto" });
  });

  mike.addEventListener("pointerleave", () => {
    gsap.to(underline, { xPercent: 101, duration: 0.35, ease: "power2.out", overwrite: true });
    gsap.to(mike, { color: "#ffffff", duration: 0.35, ease: "power2.out", overwrite: "auto" });
  });
});
