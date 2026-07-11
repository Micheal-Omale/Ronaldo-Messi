/**
 * Smooth scrolling — the page's single Lenis instance.
 *
 * Module singleton: any section that scrolls imports this once. Lenis is
 * driven by GSAP's ticker and feeds every smoothed scroll event straight
 * into ScrollTrigger.update, so pins and scrubs track the smoothed value.
 * Sections share this instance instead of each spinning up their own.
 */

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

const lenis = new Lenis();
lenis.on("scroll", ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

export default lenis;
