/**
 * Verdict section — the question, then the vote.
 *
 * Two beats, two sections:
 *
 *   Beat A (.question) — pinned for 150% of scroll, scrubbed 1:1. The
 *   headline unmasks word by word — "GOAT?" lands last with an overshoot
 *   punch — while tinted ghost numerals drift on parallax behind it.
 *
 *   Beat B (.vote) — not pinned. The panels enter once on approach; from
 *   there everything is event-driven: paused hover timelines that bloom a
 *   side's glow, a cursor-follow parallax on the active cutout, and a vote
 *   timeline built at click time. The vote slams the chosen color
 *   edge-to-edge, walks the winner to center stage while the screen is
 *   solid, then thins the flood into a tinted afterglow as the verdict
 *   stamps in and the share bar runs. The pick persists in localStorage;
 *   a return visitor lands on the verdict already settled.
 *
 * Transforms + autoAlpha only; every viewport-relative distance is a
 * function so refreshes re-resolve it. Reduced motion skips the pin,
 * parallax and entrances but keeps the vote working — states snap instead
 * of tween.
 */

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
// One shared Lenis instance for the whole page (gsap.ticker + ScrollTrigger).
import "./smooth-scroll.js";

gsap.registerPlugin(ScrollTrigger);

// --- Vote shares — presentational constants, edit freely (should sum to 100).
const cr7Pct = 48;
const leoPct = 52;

const STORAGE_KEY = "goat-vote";

window.addEventListener("load", () => {
  const question = document.querySelector(".question");
  const vote = document.querySelector(".vote");
  if (!question || !vote) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // --- Responsive helpers — functions, never stale pixel snapshots.
  const ww = () => window.innerWidth;
  const wh = () => window.innerHeight;
  const mobile = () => window.innerWidth < 768;

  // ==========================================================================
  // BEAT A · THE QUESTION (pinned, scrubbed)
  // ==========================================================================

  const headline = question.querySelector(".q-headline");
  const qWords = gsap.utils.toArray(".q-word-inner", question);
  const goatWord = question.querySelector(".q-word--goat");
  const qGhost7 = question.querySelector(".ghost--q7");
  const qGhost10 = question.querySelector(".ghost--q10");

  // Centering via GSAP percents so the scrubbed x/y tweens compose with it.
  // Runs even under reduced motion — it's layout, not animation.
  gsap.set([qGhost7, qGhost10], { xPercent: -50, yPercent: -50 });

  if (!reduced) {
    const qtl = gsap.timeline({
      scrollTrigger: {
        trigger: question,
        start: "top top",
        end: "+=150%",
        scrub: 1,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });

    // Ghost numerals drift up from opposite corners, echoing the face-off.
    qtl.fromTo(
      qGhost7,
      { x: () => -ww() * 0.06, y: () => wh() * 0.1, autoAlpha: 0 },
      { x: 0, y: 0, autoAlpha: 1, duration: 0.3, ease: "power2.out" },
      0.02
    );
    qtl.fromTo(
      qGhost10,
      { x: () => ww() * 0.06, y: () => wh() * 0.12, autoAlpha: 0 },
      { x: 0, y: 0, autoAlpha: 1, duration: 0.3, ease: "power2.out" },
      0.06
    );

    // "WHO IS YOUR" unmasks word by word — the stagger's own ease weights
    // the gaps so the line gathers pace toward the payoff word.
    qtl.fromTo(
      qWords.slice(0, 3),
      { yPercent: 110 },
      {
        yPercent: 0,
        duration: 0.18,
        ease: "power4.out",
        stagger: { each: 0.07, ease: "power1.in" },
      },
      0.1
    );

    // "GOAT?" lands last and largest: the inner span unmasks while the
    // wrapper takes a back.out punch — outer scales, inner slides, the two
    // transforms compose (and the mask scales with its content, so the
    // overshoot never clips).
    qtl.fromTo(
      qWords[3],
      { yPercent: 115 },
      { yPercent: 0, duration: 0.26, ease: "power4.out" },
      0.36
    );
    qtl.fromTo(
      goatWord,
      { scale: 0.82, transformOrigin: "50% 100%" },
      { scale: 1, duration: 0.3, ease: "back.out(1.8)" },
      0.38
    );

    // The rest of the pin breathes: linear parallax drift at three depths —
    // the scrub IS the ease.
    qtl.to(qGhost7, { y: () => -wh() * 0.07, duration: 0.35, ease: "none" }, 0.62);
    qtl.to(qGhost10, { y: () => -wh() * 0.045, duration: 0.35, ease: "none" }, 0.62);
    qtl.to(headline, { y: () => -wh() * 0.025, duration: 0.35, ease: "none" }, 0.62);
  }

  // ==========================================================================
  // BEAT B · THE VOTE (event-driven)
  // ==========================================================================

  const panels = {
    cr7: {
      el: vote.querySelector(".vote-panel--cr7"),
      glow: vote.querySelector(".vote-panel--cr7 .vote-glow"),
      cutout: vote.querySelector(".vote-panel--cr7 .vote-cutout"),
      img: vote.querySelector(".vote-panel--cr7 img"),
      name: vote.querySelector(".vote-panel--cr7 .vote-name"),
      flood: vote.querySelector(".vote-flood--cr7"),
      fullName: "Cristiano Ronaldo / 7",
    },
    leo: {
      el: vote.querySelector(".vote-panel--leo"),
      glow: vote.querySelector(".vote-panel--leo .vote-glow"),
      cutout: vote.querySelector(".vote-panel--leo .vote-cutout"),
      img: vote.querySelector(".vote-panel--leo img"),
      name: vote.querySelector(".vote-panel--leo .vote-name"),
      flood: vote.querySelector(".vote-flood--leo"),
      fullName: "Lionel Messi / 10",
    },
  };
  const other = (side) => (side === "cr7" ? "leo" : "cr7");

  const stamp = vote.querySelector(".result-stamp");
  const resultName = vote.querySelector(".result-name");
  const fillCr7 = vote.querySelector(".result-fill--cr7");
  const fillLeo = vote.querySelector(".result-fill--leo");
  const numCr7 = vote.querySelector(".share-num--cr7");
  const numLeo = vote.querySelector(".share-num--leo");
  const shareTexts = gsap.utils.toArray(".result-shares p", vote);
  const voteAgain = vote.querySelector(".vote-again");

  const cutouts = [panels.cr7.cutout, panels.leo.cutout];
  const imgs = [panels.cr7.img, panels.leo.img];
  const glows = [panels.cr7.glow, panels.leo.glow];
  const names = [panels.cr7.name, panels.leo.name];

  // Layout, set once: centering percents, feet-anchored scale origins, and
  // the bar segment widths from the constants — after this, transforms only.
  gsap.set(cutouts, { xPercent: -50 });
  gsap.set(glows, { xPercent: -50, yPercent: -50 });
  gsap.set(imgs, { transformOrigin: "50% 100%" });
  gsap.set(fillCr7, { width: cr7Pct + "%", scaleX: 0, transformOrigin: "left center" });
  gsap.set(fillLeo, { width: leoPct + "%", scaleX: 0, transformOrigin: "right center" });

  // --- localStorage, defensively (private modes can throw).
  const readVote = () => {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  };
  const writeVote = (side) => {
    try {
      localStorage.setItem(STORAGE_KEY, side);
    } catch {}
  };
  const clearVote = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  // --- Hover: one paused timeline per side, played/reversed on pointer.
  //     Each timeline only ever touches its OWN panel (glow bloom + cutout
  //     scale); dimming the other side is a standalone overwrite-safe tween
  //     on different properties (alpha, never scale/glow) — so overwriting
  //     can never kill a timeline's tweens mid-reverse.
  const buildHoverTl = (side) => {
    const p = panels[side];
    return gsap
      .timeline({
        paused: true,
        defaults: { duration: 0.5, ease: "power2.out", overwrite: "auto" },
      })
      .fromTo(p.glow, { autoAlpha: 0.3, scale: 1 }, { autoAlpha: 1, scale: 1.12 }, 0)
      .to(p.img, { scale: 1.05 }, 0);
  };

  let hoverTls = {};
  const buildHoverTls = () => {
    hoverTls = { cr7: buildHoverTl("cr7"), leo: buildHoverTl("leo") };
  };

  const dimOther = (side, on) => {
    const o = panels[other(side)];
    gsap.to([o.img, o.name], {
      autoAlpha: on ? 0.4 : 1,
      duration: 0.45,
      ease: "power2.out",
      overwrite: "auto",
    });
  };

  // --- Cursor-follow parallax — quickTo on the img's x/y (the hover scale
  //     owns the img's scale, the wrapper owns entrance/recenter moves;
  //     nothing collides). Shift distance is viewport-relative.
  const makeParallax = (side) => {
    const p = panels[side];
    const xTo = gsap.quickTo(p.img, "x", { duration: 0.6, ease: "power3.out" });
    const yTo = gsap.quickTo(p.img, "y", { duration: 0.6, ease: "power3.out" });
    return {
      move(e) {
        const r = p.el.getBoundingClientRect();
        const nx = (e.clientX - (r.left + r.width / 2)) / r.width;
        const ny = (e.clientY - (r.top + r.height / 2)) / r.height;
        const d = ww() * 0.012;
        xTo(nx * d * 2);
        yTo(ny * d);
      },
      reset() {
        xTo(0);
        yTo(0);
      },
    };
  };
  const parallax = { cr7: makeParallax("cr7"), leo: makeParallax("leo") };

  // --- The vote timeline — built fresh at click time so it captures the
  //     live viewport and pointer state, killed again on reset.
  const buildVoteTl = (side) => {
    const win = panels[side];
    const lose = panels[other(side)];
    const horizontal = !mobile();

    // The flood sweeps FROM the chosen side: horizontally on desktop,
    // vertically when the panels are stacked.
    gsap.set(win.flood, {
      transformOrigin: horizontal
        ? side === "cr7"
          ? "left center"
          : "right center"
        : side === "cr7"
          ? "center top"
          : "center bottom",
      scaleX: horizontal ? 0 : 1,
      scaleY: horizontal ? 1 : 0,
      autoAlpha: 1,
    });

    const tl = gsap.timeline({ paused: true, defaults: { overwrite: "auto" } });

    // 1 · Commit — the interactive layer recedes as the color slams across.
    tl.to(names, { autoAlpha: 0, duration: 0.25, ease: "power2.in" }, 0)
      .to(lose.img, { autoAlpha: 0, scale: 0.96, duration: 0.3, ease: "power2.in" }, 0)
      .to(glows, { autoAlpha: 0, duration: 0.3, ease: "power2.in" }, 0)
      .to(
        win.flood,
        horizontal
          ? { scaleX: 1, duration: 0.55, ease: "power3.inOut" }
          : { scaleY: 1, duration: 0.55, ease: "power3.inOut" },
        0.05
      );

    // 2 · While the screen is solid color, the winner walks to center stage —
    //     hidden by the flood, they're simply there when it thins.
    tl.to(
      win.cutout,
      {
        x: horizontal ? (side === "cr7" ? ww() * 0.25 : -ww() * 0.25) : 0,
        y: horizontal ? 0 : side === "cr7" ? wh() * 0.5 : 0,
        scale: horizontal ? 1.1 : 1.15,
        transformOrigin: "50% 100%",
        duration: 0.01,
      },
      0.62
    );

    // 3 · The slam settles into a tinted afterglow; the verdict stamps in.
    tl.to(win.flood, { autoAlpha: 0.16, duration: 0.5, ease: "power2.inOut" }, 0.7)
      .to(win.glow, { autoAlpha: 0.5, scale: 1.5, duration: 0.9, ease: "power2.out" }, 0.72)
      .fromTo(
        stamp,
        { autoAlpha: 0, scale: 0.55 },
        { autoAlpha: 1, scale: 1, duration: 0.5, ease: "back.out(1.8)" },
        0.78
      )
      .fromTo(
        resultName,
        { autoAlpha: 0, y: 16 },
        { autoAlpha: 1, y: 0, duration: 0.45, ease: "power3.out" },
        0.98
      );

    // 4 · The share bar runs: fills sweep, counters climb in whole numbers.
    tl.to([fillCr7, fillLeo], { scaleX: 1, duration: 0.9, ease: "power3.out" }, 1.1)
      .fromTo(shareTexts, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 1.1)
      .to(numCr7, { textContent: cr7Pct, snap: { textContent: 1 }, duration: 0.9, ease: "power3.out" }, 1.1)
      .to(numLeo, { textContent: leoPct, snap: { textContent: 1 }, duration: 0.9, ease: "power3.out" }, 1.1)
      .fromTo(
        voteAgain,
        { autoAlpha: 0, y: 10 },
        { autoAlpha: 1, y: 0, duration: 0.4, ease: "power2.out" },
        1.45
      );

    return tl;
  };

  let activeVoteTl = null;

  const castVote = (side, instant = false) => {
    if (activeVoteTl) return;
    vote.classList.add("is-voted");
    // Freeze hover where it stands — the vote tweens pick up from the live
    // values. Fresh hover timelines are rebuilt on reset.
    hoverTls.cr7?.kill();
    hoverTls.leo?.kill();
    parallax.cr7.reset();
    parallax.leo.reset();
    resultName.textContent = panels[side].fullName;
    writeVote(side);
    activeVoteTl = buildVoteTl(side);
    if (instant) activeVoteTl.progress(1);
    else activeVoteTl.play();
  };

  const resetVote = () => {
    if (!activeVoteTl) return;
    clearVote();
    const finish = () => {
      activeVoteTl.kill();
      activeVoteTl = null;
      // The reverse lands on whatever mid-hover state the vote captured —
      // ease everything back to true idle, then re-arm hover against it.
      const idle = reduced ? gsap.set.bind(gsap) : gsap.to.bind(gsap);
      const opts = reduced ? {} : { duration: 0.35, ease: "power2.out", overwrite: "auto" };
      idle(imgs, { autoAlpha: 1, scale: 1, x: 0, y: 0, ...opts });
      idle(glows, { autoAlpha: 0.3, scale: 1, ...opts });
      idle(names, { autoAlpha: 1, ...opts });
      if (!reduced) buildHoverTls();
      vote.classList.remove("is-voted");
    };
    if (reduced) {
      activeVoteTl.progress(0);
      finish();
    } else {
      activeVoteTl.eventCallback("onReverseComplete", finish);
      activeVoteTl.reverse();
    }
  };

  // --- Wiring ---------------------------------------------------------------
  ["cr7", "leo"].forEach((side) => {
    const p = panels[side];
    p.el.addEventListener("click", () => castVote(side, reduced));
    if (reduced) return; // vote stays functional; hover/parallax motion doesn't.
    p.el.addEventListener("pointerenter", () => {
      hoverTls[side].play();
      dimOther(side, true);
    });
    p.el.addEventListener("pointerleave", () => {
      hoverTls[side].reverse();
      dimOther(side, false);
      parallax[side].reset();
    });
    p.el.addEventListener("pointermove", (e) => parallax[side].move(e));
  });
  voteAgain.addEventListener("click", resetVote);

  const stored = readVote();

  if (!reduced) buildHoverTls();

  if (stored === "cr7" || stored === "leo") {
    // Return visitor: land on the verdict already settled — no animation.
    castVote(stored, true);
  } else if (!reduced) {
    // First visit: the panels rise once as the section scrolls into view.
    const enterTl = gsap
      .timeline({ paused: true })
      .fromTo(
        cutouts,
        { y: () => wh() * 0.14, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.9, ease: "back.out(1.3)", stagger: 0.12 },
        0
      )
      // immediateRender: these sit later in the timeline, but their hidden
      // "from" state must apply at load — not snap on when the playhead
      // reaches them mid-entrance.
      .fromTo(
        glows,
        { autoAlpha: 0, scale: 0.8 },
        { autoAlpha: 0.3, scale: 1, duration: 0.8, ease: "power2.out", stagger: 0.12, immediateRender: true },
        0.05
      )
      .fromTo(
        names,
        { y: 14, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.6, ease: "power3.out", stagger: 0.1, immediateRender: true },
        0.35
      );

    ScrollTrigger.create({
      trigger: vote,
      start: "top 70%",
      once: true,
      onEnter: () => enterTl.play(),
    });
  }

  // --- Resize safety — ScrollTrigger refreshes itself on resize; this
  //     debounced pass catches what it can't see coming (fonts settling,
  //     mobile URL-bar collapse) so the pin distances stay honest.
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => ScrollTrigger.refresh(), 200);
  });
});
