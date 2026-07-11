import * as THREE from "three";
import {
  vertexShader,
  fluidFragmentShader,
  displayFragmentShader,
} from "./shaders.js";

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const SIM_SIZE = 500; // Resolution of the fluid simulation render targets.
const TRAIL_DECAY = 0.97; // Per-frame trail fade (higher = longer trails).
const MOVE_TIMEOUT_MS = 50; // Idle time after which the pointer is "not moving".
const MAX_TEXTURE_SIZE = 4096; // Downscale images larger than this on upload.
const MAX_PIXEL_RATIO = 2;

const TOP_IMAGE_URL = "/portrait_top.png";
const BOTTOM_IMAGE_URL = "/portrait_bottom.png";

window.addEventListener("load", init);

function init() {
  // -------------------------------------------------------------------------
  // Renderer, scene & camera
  // -------------------------------------------------------------------------

  const canvas = document.querySelector("canvas");
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    precision: "highp",
  });

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));

  // A full-screen quad rendered through an orthographic camera. The same
  // camera drives both the simulation scene and the display scene.
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // -------------------------------------------------------------------------
  // Pointer state
  // -------------------------------------------------------------------------

  const mouse = new THREE.Vector2(0.5, 0.5);
  const prevMouse = new THREE.Vector2(0.5, 0.5);
  let isMoving = false;
  let lastMoveTime = 0;

  // -------------------------------------------------------------------------
  // Ping-pong render targets
  // -------------------------------------------------------------------------

  // Two float render targets swapped each frame: one holds the previous trail
  // state (read), the other receives the new state (write).
  const renderTargetOptions = {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.FloatType,
  };
  const pingPongTargets = [
    new THREE.WebGLRenderTarget(SIM_SIZE, SIM_SIZE, renderTargetOptions),
    new THREE.WebGLRenderTarget(SIM_SIZE, SIM_SIZE, renderTargetOptions),
  ];
  let currentTarget = 0;

  // -------------------------------------------------------------------------
  // Textures & materials
  // -------------------------------------------------------------------------

  // Solid-color placeholders shown until the real portraits finish loading.
  const topTexture = createPlaceholderTexture("#0000ff");
  const bottomTexture = createPlaceholderTexture("#ff0000");

  // Natural pixel dimensions of each image, used by the cover-fit shader math.
  const topTextureSize = new THREE.Vector2(1, 1);
  const bottomTextureSize = new THREE.Vector2(1, 1);

  const trailsMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uPrevTrails: { value: null },
      uMouse: { value: mouse },
      uPrevMouse: { value: prevMouse },
      uResolution: { value: new THREE.Vector2(SIM_SIZE, SIM_SIZE) },
      uDecay: { value: TRAIL_DECAY },
      uIsMoving: { value: false },
    },
    vertexShader,
    fragmentShader: fluidFragmentShader,
  });

  const displayMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uFluid: { value: null },
      uTopTexture: { value: topTexture },
      uBottomTexture: { value: bottomTexture },
      uResolution: {
        value: new THREE.Vector2(window.innerWidth, window.innerHeight),
      },
      uDpr: { value: window.devicePixelRatio },
      uTopTextureSize: { value: topTextureSize },
      uBottomTextureSize: { value: bottomTextureSize },
    },
    vertexShader,
    fragmentShader: displayFragmentShader,
  });

  loadImage(TOP_IMAGE_URL, topTextureSize, (texture) => {
    displayMaterial.uniforms.uTopTexture.value = texture;
  });
  loadImage(BOTTOM_IMAGE_URL, bottomTextureSize, (texture) => {
    displayMaterial.uniforms.uBottomTexture.value = texture;
  });

  // -------------------------------------------------------------------------
  // Scenes
  // -------------------------------------------------------------------------

  const planeGeometry = new THREE.PlaneGeometry(2, 2);

  // Display scene: draws the final blended image to the screen.
  const displayMesh = new THREE.Mesh(planeGeometry, displayMaterial);
  scene.add(displayMesh);

  // Simulation scene: advances the trail state into a render target.
  const simScene = new THREE.Scene();
  const simMesh = new THREE.Mesh(planeGeometry, trailsMaterial);
  simScene.add(simMesh);

  // Clear both render targets to start from a blank trail state.
  renderer.setRenderTarget(pingPongTargets[0]);
  renderer.clear();
  renderer.setRenderTarget(pingPongTargets[1]);
  renderer.clear();
  renderer.setRenderTarget(null);

  // -------------------------------------------------------------------------
  // Event listeners
  // -------------------------------------------------------------------------

  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("touchmove", onTouchMove, { passive: false });
  window.addEventListener("resize", onWindowResize);

  animate();

  // -------------------------------------------------------------------------
  // Texture helpers
  // -------------------------------------------------------------------------

  /** Creates a 512×512 solid-color texture used as a loading placeholder. */
  function createPlaceholderTexture(color) {
    const placeholderCanvas = document.createElement("canvas");
    placeholderCanvas.width = 512;
    placeholderCanvas.height = 512;

    const ctx = placeholderCanvas.getContext("2d");
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 512, 512);

    const texture = new THREE.CanvasTexture(placeholderCanvas);
    texture.minFilter = THREE.LinearFilter;
    return texture;
  }

  /**
   * Loads an image, records its natural size, downscales it if it exceeds the
   * max GPU texture size, and hands the resulting texture to `onLoad`.
   */
  function loadImage(url, textureSizeVector, onLoad) {
    const img = new Image();
    img.crossOrigin = "Anonymous";

    img.onload = () => {
      const originalWidth = img.width;
      const originalHeight = img.height;
      textureSizeVector.set(originalWidth, originalHeight);

      let newWidth = originalWidth;
      let newHeight = originalHeight;

      // Preserve aspect ratio when clamping to the max texture size.
      if (originalWidth > MAX_TEXTURE_SIZE || originalHeight > MAX_TEXTURE_SIZE) {
        if (originalWidth > originalHeight) {
          newWidth = MAX_TEXTURE_SIZE;
          newHeight = Math.floor(
            originalHeight * (MAX_TEXTURE_SIZE / originalWidth)
          );
        } else {
          newHeight = MAX_TEXTURE_SIZE;
          newWidth = Math.floor(
            originalWidth * (MAX_TEXTURE_SIZE / originalHeight)
          );
        }
      }

      const imageCanvas = document.createElement("canvas");
      imageCanvas.width = newWidth;
      imageCanvas.height = newHeight;
      imageCanvas.getContext("2d").drawImage(img, 0, 0, newWidth, newHeight);

      const texture = new THREE.CanvasTexture(imageCanvas);
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;

      onLoad(texture);
    };

    img.onerror = (err) => {
      console.error(`Error loading image ${url}:`, err);
    };

    img.src = url;
  }

  // -------------------------------------------------------------------------
  // Input handling
  // -------------------------------------------------------------------------

  /** Updates pointer state from a client-space position, if it's over the canvas. */
  function updatePointer(clientX, clientY) {
    const canvasRect = canvas.getBoundingClientRect();

    const insideCanvas =
      clientX >= canvasRect.left &&
      clientX <= canvasRect.right &&
      clientY >= canvasRect.top &&
      clientY <= canvasRect.bottom;

    if (!insideCanvas) {
      isMoving = false;
      return;
    }

    prevMouse.copy(mouse);

    // Normalize to [0, 1] with the Y axis flipped to match texture space.
    mouse.x = (clientX - canvasRect.left) / canvasRect.width;
    mouse.y = 1 - (clientY - canvasRect.top) / canvasRect.height;

    isMoving = true;
    lastMoveTime = performance.now();
  }

  function onMouseMove(event) {
    updatePointer(event.clientX, event.clientY);
  }

  function onTouchMove(event) {
    if (event.touches.length === 0) return;
    event.preventDefault();
    updatePointer(event.touches[0].clientX, event.touches[0].clientY);
  }

  function onWindowResize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
    displayMaterial.uniforms.uResolution.value.set(
      window.innerWidth,
      window.innerHeight
    );
    displayMaterial.uniforms.uDpr.value = window.devicePixelRatio;
  }

  // -------------------------------------------------------------------------
  // Render loop
  // -------------------------------------------------------------------------

  function animate() {
    requestAnimationFrame(animate);

    // Consider the pointer stopped once it has been idle past the timeout.
    if (isMoving && performance.now() - lastMoveTime > MOVE_TIMEOUT_MS) {
      isMoving = false;
    }

    // Swap read/write targets for this frame.
    const prevTarget = pingPongTargets[currentTarget];
    currentTarget = (currentTarget + 1) % 2;
    const currentRenderTarget = pingPongTargets[currentTarget];

    // Simulation pass: advance the trail into the current render target.
    trailsMaterial.uniforms.uPrevTrails.value = prevTarget.texture;
    trailsMaterial.uniforms.uMouse.value.copy(mouse);
    trailsMaterial.uniforms.uPrevMouse.value.copy(prevMouse);
    trailsMaterial.uniforms.uIsMoving.value = isMoving;

    renderer.setRenderTarget(currentRenderTarget);
    renderer.render(simScene, camera);

    // Display pass: blend the images using the fresh trail and draw to screen.
    displayMaterial.uniforms.uFluid.value = currentRenderTarget.texture;

    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }
}

// ---------------------------------------------------------------------------
// Footer: display the current year dynamically.
// ---------------------------------------------------------------------------

const yearEl = document.getElementById("year");
if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}
