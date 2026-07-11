/**
 * GLSL shaders for the interactive fluid-reveal effect.
 *
 * The effect runs in two passes:
 *   1. Simulation pass (fluidFragmentShader) — maintains a decaying "trail"
 *      texture that grows wherever the pointer moves.
 *   2. Display pass (displayFragmentShader) — uses that trail as a mask to
 *      blend between a top image and a bottom image.
 */

/**
 * Shared vertex shader. Passes UV coordinates straight through to the
 * fragment shaders; used by both the simulation and display passes.
 */
const vertexShader = `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Simulation pass. Reads the previous trail state, fades it by uDecay, and —
 * while the pointer is moving — adds a soft line segment along the path
 * travelled between the previous and current pointer positions.
 *
 * The trail intensity is stored in the red channel.
 */
const fluidFragmentShader = `
  uniform sampler2D uPrevTrails;
  uniform vec2 uMouse;
  uniform vec2 uPrevMouse;
  uniform vec2 uResolution;
  uniform float uDecay;
  uniform bool uIsMoving;

  varying vec2 vUv;

  void main() {
    vec4 prevState = texture2D(uPrevTrails, vUv);

    // Fade the existing trail slightly each frame.
    float newValue = prevState.r * uDecay;

    if (uIsMoving) {
      vec2 mouseDirection = uMouse - uPrevMouse;
      float lineLength = length(mouseDirection);

      if (lineLength > 0.001) {
        vec2 mouseDir = mouseDirection / lineLength;

        // Project this pixel onto the pointer's path to find the closest
        // point on the line segment travelled this frame.
        vec2 toPixel = vUv - uPrevMouse;
        float projAlong = dot(toPixel, mouseDir);
        projAlong = clamp(projAlong, 0.0, lineLength);

        vec2 closestPoint = uPrevMouse + projAlong * mouseDir;
        float dist = length(vUv - closestPoint);

        // Paint a soft-edged stroke centered on the path.
        float lineWidth = 0.09;
        float intensity = smoothstep(lineWidth, 0.0, dist) * 0.3;

        newValue += intensity;
      }
    }

    gl_FragColor = vec4(newValue, 0.0, 0.0, 1.0);
  }
`;

/**
 * Display pass. Samples the trail mask and blends between the top and bottom
 * images: unrevealed areas show the top image, trail areas reveal the bottom.
 *
 * getCoverUV replicates CSS `object-fit: cover`, scaling each image to fill
 * the viewport without distortion.
 */
const displayFragmentShader = `
  uniform sampler2D uFluid;
  uniform sampler2D uTopTexture;
  uniform sampler2D uBottomTexture;
  uniform vec2 uResolution;
  uniform float uDpr;
  uniform vec2 uTopTextureSize;
  uniform vec2 uBottomTextureSize;

  varying vec2 vUv;

  // Map viewport UVs to texture UVs so the image covers the screen without
  // stretching (equivalent to CSS object-fit: cover).
  vec2 getCoverUV(vec2 uv, vec2 textureSize) {
    if (textureSize.x < 1.0 || textureSize.y < 1.0) return uv;

    vec2 s = uResolution / textureSize;
    float scale = max(s.x, s.y);

    vec2 scaledSize = textureSize * scale;
    vec2 offset = (uResolution - scaledSize) * 0.5;

    return (uv * uResolution - offset) / scaledSize;
  }

  void main() {
    float fluid = texture2D(uFluid, vUv).r;

    vec2 topUV = getCoverUV(vUv, uTopTextureSize);
    vec2 bottomUV = getCoverUV(vUv, uBottomTextureSize);

    vec4 topColor = texture2D(uTopTexture, topUV);
    vec4 bottomColor = texture2D(uBottomTexture, bottomUV);

    // Reveal the bottom image where the trail crosses the threshold, with a
    // soft (DPR-adjusted) edge.
    float threshold = 0.02;
    float edgeWidth = 0.004 / uDpr;
    float t = smoothstep(threshold, threshold + edgeWidth, fluid);

    gl_FragColor = mix(topColor, bottomColor, t);
  }
`;

export { vertexShader, fluidFragmentShader, displayFragmentShader };
