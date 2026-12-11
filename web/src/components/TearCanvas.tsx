import { useEffect, useRef } from "react";

// A sheet of printed sky that tears open. One fragment shader composites the paper (sky), what lies
// under it (a painting, or a night sky) and, in the hero, a painted hand over the torn edge.
// Coordinates are aspect-corrected: origin at the centre, the height spans 1 unit.

const MAX_TEARS = 18;

const VERTEX = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uOpen;      // base hole, 0..1 (with overshoot)
uniform float uSplit;     // night band: 0 = split off-screen right, 1 = in place
uniform float uMode;      // 0 = hero, 1 = night band
uniform vec2 uPointer;    // -1..1, smoothed
uniform vec4 uTears[${MAX_TEARS}];
uniform sampler2D uPaper;
uniform sampler2D uUnder;
uniform sampler2D uHand;
uniform vec2 uPaperSize;
uniform vec2 uUnderSize;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}
float smax(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return max(a, b) + h * h * k * 0.25;
}
vec2 cover(vec2 p, vec2 size, float zoom) {
  float aspect = uRes.x / uRes.y;
  float texAspect = size.x / size.y;
  float h = max(1.0, aspect / texAspect);
  vec2 uv = vec2(p.x / (h * texAspect), p.y / h) / zoom + 0.5;
  return uv;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 p = (frag - 0.5 * uRes) / uRes.y;
  float aspect = uRes.x / uRes.y;
  vec2 holeCentre = vec2(0.0, -0.03);

  // MARK: hole field, positive where the paper is torn away
  float field = -1.0;
  if (uMode < 0.5) {
    if (uOpen > 0.001) {
      vec2 q = p - holeCentre;
      float r = length(vec2(q.x / 0.86, q.y));
      field = 0.235 * uOpen - r + (fbm(q * 2.6 + 3.1) - 0.5) * 0.16 * min(uOpen, 1.0);
    }
  } else {
    float target = (0.6 - 0.5) * aspect;
    float lineX = mix(0.5 * aspect + 0.45, target, uSplit);
    float x = lineX + p.y * 0.12 + (fbm(vec2(p.y * 2.2, 4.7)) - 0.5) * 0.34;
    field = p.x - x;
  }
  for (int i = 0; i < ${MAX_TEARS}; i++) {
    vec4 t = uTears[i];
    if (t.z > 0.0005) field = smax(field, t.z - length(p - t.xy), 0.045);
  }
  field += (noise(p * 13.0) - 0.5) * 0.10 + (noise(p * 42.0 + 11.0) - 0.5) * 0.044 + (noise(p * 120.0 + 5.0) - 0.5) * 0.012;

  // MARK: textures
  float drift = 0.012 * sin(uTime * 6.2831 / 120.0);
  vec2 flow = (vec2(noise(p * 1.7 + uTime * 0.05), noise(p * 1.7 + 7.0 - uTime * 0.04)) - 0.5) * 0.012;
  vec2 skyUv = cover(p, uPaperSize, 1.06) + vec2(drift, 0.0) + flow + uPointer * 0.006;
  vec3 sky = texture2D(uPaper, skyUv).rgb;
  vec2 underUv = cover(p, uUnderSize, 1.10) - uPointer * 0.016;
  vec3 under = texture2D(uUnder, underUv).rgb;

  vec3 col;
  if (field > 0.0) {
    // The paper casts a shadow into the opening.
    col = under * mix(0.42, 1.0, smoothstep(0.0, 0.075, field));
  } else {
    float d = -field;
    float core = mix(0.007, 0.023, noise(p * 9.0 + 2.0));
    if (d < core) {
      float fibre = noise(p * 260.0) * 0.6 + noise(p * 90.0) * 0.4;
      col = vec3(0.984, 0.980, 0.965) * (0.95 + 0.05 * fibre) * mix(0.9, 1.0, smoothstep(0.0, core, d));
    } else {
      float lip = 1.0 - 0.13 * (1.0 - smoothstep(core, core + 0.05, d));
      float highlight = 0.07 * (1.0 - smoothstep(0.0, 0.005, abs(d - core - 0.004)));
      col = sky * lip + highlight;
    }
  }

  // MARK: the hand, hero only
  if (uMode < 0.5) {
    float appear = smoothstep(0.5, 1.0, min(uOpen, 1.0));
    if (appear > 0.0) {
      vec2 c = holeCentre + vec2(0.045, -0.165 + 0.05 * (1.0 - appear));
      vec2 huv = (p - c) / 0.5 + 0.5;
      float wrist = smoothstep(0.0, 0.72, length(vec2(1.0) - huv));
      if (field <= 0.0) {
        // Soft offset shadow on the paper.
        vec2 s = huv - vec2(0.03, -0.035);
        float sh = 0.0;
        for (int i = 0; i < 4; i++) {
          vec2 o = vec2(float(i - 2) + 0.5) * 0.012;
          vec2 su = s + o * vec2(1.0, -1.0);
          if (su.x > 0.0 && su.x < 1.0 && su.y > 0.0 && su.y < 1.0) sh += texture2D(uHand, su).a;
        }
        col *= 1.0 - 0.42 * (sh / 4.0) * appear * wrist;
      }
      if (huv.x > 0.0 && huv.x < 1.0 && huv.y > 0.0 && huv.y < 1.0) {
        vec4 hand = texture2D(uHand, huv);
        float a = hand.a * appear * wrist;
        vec3 lit = hand.rgb * (field > 0.0 ? 0.62 : 1.0);
        col = mix(col, lit, a);
      }
    }
  }

  col += (hash(frag + fract(uTime) * 91.0) - 0.5) * 0.018;
  gl_FragColor = vec4(col, 1.0);
}
`;

type Tear = { x: number; y: number; r: number; born: number; life: number };

function easeOpen(t: number) {
  const x = Math.min(1, Math.max(0, t));
  // Quartic ease-out with a slight overshoot.
  return 1 - Math.pow(1 - x, 4) + Math.sin(x * Math.PI) * 0.06 * (1 - x);
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`could not load ${src}`));
    image.src = src;
  });
}

export function TearCanvas({
  paper,
  under,
  hand,
  mode,
  tearLife = 2800,
  onReady,
  className,
}: {
  paper: string;
  under: string;
  hand?: string;
  mode: "hero" | "night";
  tearLife?: number;
  onReady?: (ok: boolean) => void;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const host = canvas.parentElement!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const context = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false, alpha: false });
    if (!context) {
      onReady?.(false);
      return;
    }
    const gl: WebGLRenderingContext = context;

    let disposed = false;
    let frame = 0;
    let visible = true;
    let loadedAt = 0;
    const tears: Tear[] = [];
    const pointer = { x: 0, y: 0, sx: 0, sy: 0, over: false, lastX: NaN, lastY: NaN };

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "shader error");
      return shader;
    };
    let program: WebGLProgram;
    try {
      program = gl.createProgram()!;
      gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "link error");
    } catch (error) {
      console.warn(error);
      onReady?.(false);
      return;
    }
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const attribute = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(program, name);
    const uniforms = {
      res: u("uRes"), time: u("uTime"), open: u("uOpen"), split: u("uSplit"), mode: u("uMode"),
      pointer: u("uPointer"), tears: u("uTears"), paper: u("uPaper"), under: u("uUnder"), hand: u("uHand"),
      paperSize: u("uPaperSize"), underSize: u("uUnderSize"),
    };
    gl.uniform1f(uniforms.mode, mode === "hero" ? 0 : 1);

    const texture = (unit: number, image: HTMLImageElement | null) => {
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (image) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.round(host.clientWidth * ratio));
      const height = Math.max(1, Math.round(host.clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    };

    const toUnits = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left - rect.width / 2) / rect.height,
        y: -(event.clientY - rect.top - rect.height / 2) / rect.height,
        nx: ((event.clientX - rect.left) / rect.width) * 2 - 1,
        ny: -(((event.clientY - rect.top) / rect.height) * 2 - 1),
      };
    };
    const addTear = (x: number, y: number, r: number, life: number) => {
      tears.push({ x, y, r, born: performance.now(), life });
      while (tears.length > MAX_TEARS) tears.shift();
    };
    const onMove = (event: PointerEvent) => {
      if (reduced) return;
      const at = toUnits(event);
      pointer.x = at.nx;
      pointer.y = at.ny;
      pointer.over = true;
      host.dispatchEvent(new CustomEvent("tear:move"));
      if (Number.isNaN(pointer.lastX) || Math.hypot(at.x - pointer.lastX, at.y - pointer.lastY) > 0.055) {
        addTear(at.x, at.y, 0.085 + Math.random() * 0.03, tearLife);
        pointer.lastX = at.x;
        pointer.lastY = at.y;
      }
      live.x = at.x;
      live.y = at.y;
    };
    const live = { x: 0, y: 0 };
    const onLeave = () => {
      pointer.over = false;
      pointer.lastX = NaN;
    };
    const onDown = (event: PointerEvent) => {
      if (reduced) return;
      const target = event.target as HTMLElement;
      if (target.closest("a, button, input, form")) return;
      const at = toUnits(event);
      addTear(at.x, at.y, 0.17, Math.max(4200, tearLife + 600));
    };
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    host.addEventListener("pointerdown", onDown);

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame && loadedAt) frame = requestAnimationFrame(draw);
    });
    observer.observe(host);
    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (reduced && loadedAt) draw();
    });
    resizeObserver.observe(host);

    const tearData = new Float32Array(MAX_TEARS * 4);
    const started = performance.now();

    function draw() {
      frame = 0;
      if (disposed) return;
      resize();
      const now = performance.now();
      const since = (now - loadedAt) / 1000;
      const open = reduced ? 1 : easeOpen((since - 0.35) / 1.5);
      const split = reduced ? 1 : easeOpen((since - 0.2) / 1.6);
      pointer.sx += (pointer.x - pointer.sx) * 0.06;
      pointer.sy += (pointer.y - pointer.sy) * 0.06;

      tearData.fill(0);
      let n = 0;
      for (let i = tears.length - 1; i >= 0; i--) {
        const tear = tears[i];
        const life = (now - tear.born) / tear.life;
        if (life >= 1) {
          tears.splice(i, 1);
          continue;
        }
        const grow = Math.min(1, life / 0.07);
        const s = Math.min(1, Math.max(0, (life - 0.07) / 0.93));
        const shrink = 1 - s * s * (3 - 2 * s);
        tearData.set([tear.x, tear.y, tear.r * grow * shrink, 0], n * 4);
        n++;
      }
      if (pointer.over && n < MAX_TEARS) tearData.set([live.x, live.y, 0.075, 0], n * 4);

      gl.uniform2f(uniforms.res, canvas.width, canvas.height);
      gl.uniform1f(uniforms.time, reduced ? 0 : (now - started) / 1000);
      gl.uniform1f(uniforms.open, mode === "hero" ? open : 0);
      gl.uniform1f(uniforms.split, split);
      gl.uniform2f(uniforms.pointer, pointer.sx, pointer.sy);
      gl.uniform4fv(uniforms.tears, tearData);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduced && visible) frame = requestAnimationFrame(draw);
    }

    Promise.all([loadImage(paper), loadImage(under), hand ? loadImage(hand) : Promise.resolve(null)])
      .then(([paperImage, underImage, handImage]) => {
        if (disposed) return;
        try {
          texture(0, paperImage);
          texture(1, underImage);
          texture(2, handImage);
        } catch (error) {
          // A texture without CORS headers can't be used: fall back to the plain photo.
          console.warn(error);
          onReady?.(false);
          return;
        }
        gl.uniform1i(uniforms.paper, 0);
        gl.uniform1i(uniforms.under, 1);
        gl.uniform1i(uniforms.hand, 2);
        gl.uniform2f(uniforms.paperSize, paperImage.naturalWidth, paperImage.naturalHeight);
        gl.uniform2f(uniforms.underSize, underImage.naturalWidth, underImage.naturalHeight);
        loadedAt = performance.now();
        onReady?.(true);
        draw();
      })
      .catch((error) => {
        console.warn(error);
        onReady?.(false);
      });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointerdown", onDown);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [paper, under, hand, mode, tearLife, onReady]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
