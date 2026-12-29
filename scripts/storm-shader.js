(function () {
  "use strict";

  const canvas = document.getElementById("storm-shader");
  if (!canvas) return;

  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let gl = null;
  try {
    gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });
  } catch (_err) {
    gl = null;
  }

  if (!gl) {
    canvas.hidden = true;
    return;
  }

  const VERT_SRC = [
    "attribute vec2 a_pos;",
    "varying vec2 v_uv;",
    "void main() {",
    "  v_uv = a_pos * 0.5 + 0.5;",
    "  gl_Position = vec4(a_pos, 0.0, 1.0);",
    "}",
  ].join("\n");

  const FRAG_SRC = [
    "precision mediump float;",
    "varying vec2 v_uv;",
    "uniform float u_time;",
    "uniform vec2 u_res;",
    "uniform vec2 u_mouse;",
    "uniform float u_motion;",
    "",
    "float hash(vec2 p) {",
    "  p = fract(p * vec2(123.34, 456.21));",
    "  p += dot(p, p + 45.32);",
    "  return fract(p.x * p.y);",
    "}",
    "",
    "float noise(vec2 p) {",
    "  vec2 i = floor(p);",
    "  vec2 f = fract(p);",
    "  vec2 u = f * f * (3.0 - 2.0 * f);",
    "  float a = hash(i);",
    "  float b = hash(i + vec2(1.0, 0.0));",
    "  float c = hash(i + vec2(0.0, 1.0));",
    "  float d = hash(i + vec2(1.0, 1.0));",
    "  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);",
    "}",
    "",
    "float fbm(vec2 p) {",
    "  float v = 0.0;",
    "  float amp = 0.5;",
    "  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);",
    "  for (int i = 0; i < 4; i++) {",
    "    v += amp * noise(p);",
    "    p = rot * p * 2.05;",
    "    amp *= 0.5;",
    "  }",
    "  return v;",
    "}",
    "",
    "void main() {",
    "  vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);",
    "  vec2 p = (v_uv - 0.5) * aspect;",
    "  vec2 m = (u_mouse - 0.5) * aspect;",
    "  float t = u_time * 0.22 * u_motion;",
    "",
    "  // Subtle storm cyclone warp centered near upper-right and reactive to pointer",
    "  vec2 center = vec2(0.18, 0.08) + m * 0.14;",
    "  vec2 d = p - center;",
    "  float dist = length(d);",
    "  float angle = atan(d.y, d.x) + 1.35 * exp(-dist * 1.45) - t * 0.45;",
    "  vec2 swirl = vec2(cos(angle), sin(angle)) * dist;",
    "",
    "  float q = fbm(swirl * 2.1 + vec2(t * 0.6, -t * 0.35));",
    "  float r = fbm(p * 2.6 + vec2(q * 1.8 - t * 0.4, q * 1.2 + t * 0.25));",
    "  float bands = fbm(p * 4.2 + r * 2.2 - vec2(t * 0.9, t * 0.18));",
    "",
    "  // Core obsidian storm sky -> cyan cyclone -> neon violet rim -> amber flare",
    "  vec3 colBase = vec3(0.018, 0.028, 0.068);",
    "  vec3 colDeep = vec3(0.045, 0.095, 0.210);",
    "  vec3 colCyan = vec3(0.160, 0.680, 0.960);",
    "  vec3 colViolet = vec3(0.450, 0.180, 0.780);",
    "  vec3 colGold = vec3(0.980, 0.640, 0.140);",
    "",
    "  vec3 col = mix(colBase, colDeep, smoothstep(0.12, 0.84, q));",
    "  col = mix(col, colCyan * 0.72, smoothstep(0.36, 0.92, r) * 0.72);",
    "  col += colViolet * 0.28 * smoothstep(0.48, 0.95, bands);",
    "",
    "  // Subtle electric vortex core + warm horizon flare",
    "  float eyeGlow = exp(-dist * 2.5) * (0.42 + 0.22 * sin(r * 6.2831));",
    "  col += colCyan * eyeGlow * 0.68;",
    "  float warmFlare = exp(-length(p - vec2(-0.52, -0.32)) * 2.1);",
    "  col += colGold * warmFlare * 0.22;",
    "",
    "  // High-speed diagonal storm wind streaks",
    "  float streakCoord = (p.x * 0.94 + p.y * 0.34) * 18.0 + t * 5.0;",
    "  float streakNoise = noise(vec2(streakCoord, floor((p.y * 0.94 - p.x * 0.34) * 26.0)));",
    "  float streak = smoothstep(0.81, 0.97, streakNoise) * 0.14;",
    "  col += mix(colCyan, colGold, hash(floor(p * 12.0))) * streak;",
    "",
    "  // Crisp vignette for high text legibility over cards",
    "  float vig = smoothstep(1.42, 0.22, length(v_uv - 0.5));",
    "  col *= mix(0.55, 1.0, vig);",
    "  gl_FragColor = vec4(col, 1.0);",
    "}",
  ].join("\n");

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vs = compileShader(gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) {
    canvas.hidden = true;
    return;
  }

  const program = gl.createProgram();
  if (!program) {
    canvas.hidden = true;
    return;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    canvas.hidden = true;
    return;
  }

  gl.useProgram(program);

  const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

  const posLoc = gl.getAttribLocation(program, "a_pos");
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const uTime = gl.getUniformLocation(program, "u_time");
  const uRes = gl.getUniformLocation(program, "u_res");
  const uMouse = gl.getUniformLocation(program, "u_mouse");
  const uMotion = gl.getUniformLocation(program, "u_motion");

  let width = 0;
  let height = 0;
  let mouseX = 0.5;
  let mouseY = 0.5;
  let targetMouseX = 0.5;
  let targetMouseY = 0.5;
  let rafId = 0;
  let elapsed = 2.4;
  let lastTs = 0;
  let userPaused = prefersReducedMotion;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const nextW = Math.max(1, Math.floor(window.innerWidth * dpr));
    const nextH = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (nextW !== width || nextH !== height) {
      width = nextW;
      height = nextH;
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
  }

  function renderFrame(ts) {
    rafId = 0;
    resize();
    if (lastTs > 0 && !userPaused && !document.hidden) {
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) * 0.001));
      elapsed += dt;
    }
    lastTs = ts;

    mouseX += (targetMouseX - mouseX) * 0.06;
    mouseY += (targetMouseY - mouseY) * 0.06;

    gl.uniform1f(uTime, elapsed);
    gl.uniform2f(uRes, width, height);
    gl.uniform2f(uMouse, mouseX, mouseY);
    gl.uniform1f(uMotion, userPaused ? 0.0 : 1.0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (!userPaused && !document.hidden) {
      rafId = window.requestAnimationFrame(renderFrame);
    }
  }

  function startLoop() {
    if (!rafId && !userPaused && !document.hidden) {
      lastTs = performance.now();
      rafId = window.requestAnimationFrame(renderFrame);
    }
  }

  function stopLoop() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  window.addEventListener(
    "pointermove",
    function (event) {
      if (event.pointerType === "touch") return;
      targetMouseX = Math.max(0, Math.min(1, event.clientX / Math.max(1, window.innerWidth)));
      targetMouseY = 1.0 - Math.max(0, Math.min(1, event.clientY / Math.max(1, window.innerHeight)));
    },
    { passive: true }
  );

  window.addEventListener(
    "resize",
    function () {
      resize();
      if (userPaused) renderFrame(performance.now());
    },
    { passive: true }
  );

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      stopLoop();
    } else if (userPaused) {
      renderFrame(performance.now());
    } else {
      startLoop();
    }
  });

  window.addEventListener("toofan:fx-toggle", function (event) {
    const paused = Boolean(event.detail && event.detail.paused);
    userPaused = paused;
    if (userPaused) {
      stopLoop();
      renderFrame(performance.now());
    } else {
      startLoop();
    }
  });

  // Render initial frame immediately (even in reduced motion)
  renderFrame(performance.now());
})();
