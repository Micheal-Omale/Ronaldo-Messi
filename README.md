# Ronaldo vs Messi — The GOAT Comparison

An interactive web experience comparing Cristiano Ronaldo and Lionel Messi, built with [Vite](https://vitejs.dev/), [Three.js](https://threejs.org/), [GSAP](https://gsap.com/), and [Lenis](https://lenis.darkroom.engineering/) smooth scrolling.

## Features

- WebGL shader effects (`shaders.js`)
- Animated stat comparisons (`comparison.js`)
- GOAT voting section (`goat-vote.js`)
- Smooth scrolling and scroll-driven animations

## Getting Started

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Then open the local URL printed in the terminal.

## Build

```bash
npx vite build
```

The production build is output to `dist/`.

## Project Structure

- `index.html` — entry point
- `script.js` — main application logic
- `shaders.js` — WebGL shaders
- `comparison.js` — stat comparison animations
- `goat-vote.js` — voting feature
- `footer.js`, `smooth-scroll.js` — supporting modules
- `styles.css` — styling
- `public/` — static image assets
