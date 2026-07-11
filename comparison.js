/**
 * Face-off section — a pinned, scrubbed Ronaldo → Messi hand-off.
 *
 * One master timeline, one ScrollTrigger. The section pins for 200% of
 * scroll and the timeline scrubs 1:1 with it, mapped like a script:
 *
 *   0%  – 30%   Ronaldo enters bottom-left, overshoot settle; red glow
 *               bleeds in; ghost "7" scales up; his stats stagger in right.
 *   30% – 50%   Hold: subtle parallax drift while pinned.
 *   50% – 70%   The switch: Ronaldo + stats exit left while Messi sweeps in
 *               from bottom-right — his back.out overshoot carries him past
 *               center so the two visually cross. Glow crossfades red → blue.
 *   70% – 100%  Messi settles center-right; ghost "10" and his stats reveal.
 *
 * Transforms + opacity only; every viewport-relative distance is a
 * function-based value so ScrollTrigger.refresh() re-resolves it on resize
 * (invalidateOnRefresh). Reduced motion gets a static stacked layout.
 */

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
// Smooth scrolling lives in smooth-scroll.js — one shared Lenis instance
// wired into gsap.ticker + ScrollTrigger.update for the whole page.
import "./smooth-scroll.js";

gsap.registerPlugin(ScrollTrigger);

window.addEventListener("load", () => {
  const section = document.querySelector(".faceoff");
  if (!section) return;

  // --- Reduced motion: skip the pin and timeline entirely; CSS lays the
  //     section out as a calm stacked composition instead.
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    section.classList.add("is-static");
    return;
  }

  // --- Elements ------------------------------------------------------------
  const cr7 = section.querySelector(".player--cr7");
  const leo = section.querySelector(".player--leo");
  const glowCr7 = section.querySelector(".glow--cr7");
  const glowLeo = section.querySelector(".glow--leo");
  const ghost7 = section.querySelector(".ghost--7");
  const ghost10 = section.querySelector(".ghost--10");
  // Name + stat lines together: the name leads the stagger in and exits with
  // the block during the switch (DOM order puts it first in the array).
  const cr7Lines = gsap.utils.toArray(
    ".stats--cr7 .stats-name, .stats--cr7 .stat-line",
    section
  );
  const leoLines = gsap.utils.toArray(
    ".stats--leo .stats-name, .stats--leo .stat-line",
    section
  );

  // --- Responsive helpers ----------------------------------------------------
  // Everything viewport-relative is a function so invalidateOnRefresh can
  // re-resolve it after a resize/refresh — never a stale pixel snapshot.
  const ww = () => window.innerWidth;
  const wh = () => window.innerHeight;
  const mobile = () => window.innerWidth < 768;

  // Resting offsets from center: Ronaldo center-left, Messi center-right.
  // On mobile both rest dead-center (stats overlay the lower third instead).
  const cr7RestX = () => (mobile() ? 0 : -ww() * 0.16);
  const leoRestX = () => (mobile() ? 0 : ww() * 0.13);

  // Centering is done with GSAP percents (not CSS transforms) so the scale /
  // x / y tweens below compose with it instead of overwriting it.
  gsap.set([cr7, leo], { xPercent: -50 });
  gsap.set([glowCr7, glowLeo, ghost7, ghost10], { xPercent: -50, yPercent: -50 });

  // --- Real-time settle bounces + idle float ---------------------------------
  // The scrub owns position/slide/fade; the bounce plays at real speed the
  // moment an element LANDS at its resting spot — an impact squash, a springy
  // recovery, a small hop — then hands off into an endless smooth bob
  // (sine.inOut + yoyo = seamless loop) so the element keeps breathing while
  // pinned. Everything targets INNER elements (img / .ghost-digit), never the
  // wrappers the scrubbed timeline animates: transforms compose, nothing
  // fights.
  const makeSettleBounce = (target, origin, floatDur, floatY) => {
    // The idle loop. Starts from y:0 and yoyos, so picking it up right after
    // the landing (which also ends at y:0) is seamless.
    const float = gsap.to(target, {
      y: floatY,
      duration: floatDur,
      ease: "sine.inOut",
      yoyo: true,
      repeat: -1,
      paused: true,
    });

    const bounce = gsap.timeline({
      paused: true,
      onComplete: () => float.play(0),
    });
    bounce
      // Impact: quick squash into the landing…
      .to(target, {
        scaleX: 1.05,
        scaleY: 0.9,
        transformOrigin: origin,
        duration: 0.12,
        ease: "power2.out",
      })
      // …then a springy recovery that overshoots and settles.
      .to(target, {
        scaleX: 1,
        scaleY: 1,
        duration: 0.8,
        ease: "elastic.out(1.1, 0.4)",
      })
      // A little hop off the impact, bouncing back down to rest.
      .to(target, { y: -16, duration: 0.16, ease: "power2.out" }, 0.12)
      .to(target, { y: 0, duration: 0.7, ease: "bounce.out" }, 0.28);

    return {
      // Scroll passed the landing going down: play the impact, float after.
      enter() {
        float.pause();
        bounce.restart();
      },
      // Scrolled back up past the landing: stop everything and ease the
      // element back to neutral so the scrubbed exit stays clean.
      exit() {
        bounce.pause();
        float.pause();
        gsap.to(target, {
          y: 0,
          scaleX: 1,
          scaleY: 1,
          duration: 0.4,
          ease: "power2.out",
          overwrite: "auto",
        });
      },
    };
  };

  // Players squash and rebound from their feet; each element bobs on its own
  // rhythm so the loops never read as mechanically synced.
  const cr7Bounce = makeSettleBounce(cr7.querySelector("img"), "50% 100%", 1.9, -12);
  const leoBounce = makeSettleBounce(leo.querySelector("img"), "50% 100%", 2.1, -12);
  const ghost7Bounce = makeSettleBounce(ghost7.querySelector(".ghost-digit"), "50% 50%", 2.6, -10);
  const ghost10Bounce = makeSettleBounce(ghost10.querySelector(".ghost-digit"), "50% 50%", 2.9, -10);

  // --- Master timeline -------------------------------------------------------
  // Total duration is 1, so tween positions read directly as scroll progress.
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: "top top",
      end: "+=200%",
      scrub: 1,
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    },
  });

  // Bounce markers: tl.call fires when the scrub passes the position in
  // either direction — scrolling down plays the landing + idle float,
  // scrolling back up winds the element back to neutral. Each marker sits
  // at the element's LANDING beat (just before its entrance tween finishes)
  // so the bounce reads as the impact of settling.
  const addBounce = (bounce, position) => {
    tl.call(
      () => {
        if (tl.scrollTrigger.direction > 0) bounce.enter();
        else bounce.exit();
      },
      null,
      position
    );
  };

  addBounce(cr7Bounce, 0.2); // Ronaldo touches down (entrance ends at 0.24)
  addBounce(ghost7Bounce, 0.26); // the "7" thumps in a beat later
  addBounce(leoBounce, 0.72); // Messi plants center-right (entrance ends 0.77)
  addBounce(ghost10Bounce, 0.8); // the "10" lands after him

  // ---- ACT 1 · ENTER (0% → 30%) --------------------------------------------
  // Ronaldo rises from bottom-left, 0.9 → 1 scale, back.out overshoot settle.
  tl.fromTo(
    cr7,
    {
      x: () => cr7RestX() - ww() * 0.14,
      y: () => wh() * 0.6,
      scale: 0.9,
      autoAlpha: 0,
    },
    {
      x: cr7RestX,
      y: 0,
      scale: 1,
      autoAlpha: 1,
      duration: 0.22,
      ease: "back.out(1.4)",
    },
    0.02
  );

  // Ghost "7" and the red bleed fade up just behind him.
  tl.fromTo(
    ghost7,
    { scale: 0.85, autoAlpha: 0 },
    { scale: 1, autoAlpha: 1, duration: 0.24, ease: "power3.out" },
    0.05
  );
  tl.fromTo(
    glowCr7,
    { scale: 0.7, autoAlpha: 0 },
    { scale: 1, autoAlpha: 1, duration: 0.2, ease: "power2.out" },
    0.07
  );

  // His stat lines land as he does — staggered, weighted, from the right.
  tl.fromTo(
    cr7Lines,
    { x: 48, autoAlpha: 0 },
    { x: 0, autoAlpha: 1, duration: 0.1, stagger: 0.03, ease: "power3.out" },
    0.16
  );

  // ---- ACT 2 · HOLD + PARALLAX (30% → 50%) ----------------------------------
  // Nothing "happens" — Ronaldo drifts up slightly while the ghost numeral
  // and glow swell behind him. Linear on purpose: the scrub IS the ease.
  tl.to(cr7, { y: () => -wh() * 0.05, duration: 0.15, ease: "none" }, 0.35);
  tl.to(ghost7, { scale: 1.12, duration: 0.15, ease: "none" }, 0.35);
  tl.to(glowCr7, { scale: 1.1, duration: 0.15, ease: "none" }, 0.35);

  // ---- ACT 3 · THE SWITCH (50% → 70%) ---------------------------------------
  // Ronaldo accelerates out left (power2.in — he leaves under momentum)...
  tl.to(
    cr7,
    { x: () => -ww() * 0.75, autoAlpha: 0, duration: 0.16, ease: "power2.in" },
    0.5
  );
  tl.to(
    cr7Lines,
    { x: -40, autoAlpha: 0, duration: 0.08, stagger: 0.015, ease: "power2.in" },
    0.5
  );
  tl.to(ghost7, { scale: 1.25, autoAlpha: 0, duration: 0.13, ease: "power1.in" }, 0.5);
  tl.to(glowCr7, { autoAlpha: 0, duration: 0.14, ease: "power1.inOut" }, 0.52);

  // ...while Messi sweeps in from bottom-right. The back.out overshoot on x
  // carries him past his resting point toward center — crossing Ronaldo's
  // exit path mid-screen — before settling back center-right.
  tl.fromTo(
    leo,
    {
      x: () => ww() * 0.55,
      y: () => wh() * 0.62,
      scale: 0.92,
      autoAlpha: 0,
    },
    {
      x: leoRestX,
      y: 0,
      scale: 1,
      autoAlpha: 1,
      duration: 0.24,
      ease: "back.out(1.2)",
    },
    0.53
  );

  // Glow crossfade completes: red is gone by ~0.66, blue rises from 0.58.
  tl.fromTo(
    glowLeo,
    { scale: 0.7, autoAlpha: 0 },
    { scale: 1, autoAlpha: 1, duration: 0.18, ease: "power2.out" },
    0.58
  );

  // ---- ACT 4 · MESSI REVEAL (70% → 100%) ------------------------------------
  tl.fromTo(
    ghost10,
    { scale: 0.85, autoAlpha: 0 },
    { scale: 1, autoAlpha: 1, duration: 0.2, ease: "power3.out" },
    0.68
  );

  // His stats stagger in from the left once he's planted.
  tl.fromTo(
    leoLines,
    { x: -48, autoAlpha: 0 },
    { x: 0, autoAlpha: 1, duration: 0.1, stagger: 0.03, ease: "power3.out" },
    0.76
  );

  // Closing drift so the last stretch of scroll still breathes.
  tl.to(leo, { y: () => -wh() * 0.03, duration: 0.12, ease: "none" }, 0.88);
  tl.to(ghost10, { scale: 1.08, duration: 0.12, ease: "none" }, 0.88);
});
