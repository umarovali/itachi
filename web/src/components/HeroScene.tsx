import { useEffect, useRef } from "react";
import { HERO_SCENES, type HeroSceneData, type ParticleKind, type ZoneKind } from "../data/hero-scenes";

// Живое фото игры в баннере: WebGL чуть сдвигает траву, волосы, воду и облака, поверх летят листья, снег или искры.
// Нет WebGL или в системе выключена анимация — остаётся обычное фото.
const W = 800;
const H = 450;
const FRAME_MS = 1000 / 30;
const MAX_ZONES = 12;
const MAX_STILL = 4;
const KIND_ID: Record<ZoneKind, number> = { sway: 0, water: 1, glow: 2, float: 3 };

const VERT = `attribute vec2 p; varying vec2 uv; void main(){ uv = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;
const FRAG = `precision highp float;
varying vec2 uv; uniform sampler2D img; uniform float t;
uniform vec4 zone[${MAX_ZONES}]; uniform vec2 kind[${MAX_ZONES}]; uniform vec4 still[${MAX_STILL}];
float inside(vec2 p, vec4 z){ vec2 d=(p-z.xy)/max(z.zw,vec2(.001)); return 1.-smoothstep(.25,1.,length(d)); }
void main(){
  float gust=.7+.3*sin(t*.55+uv.x*2.)+.2*sin(t*.23);
  vec2 off=vec2(0.); float light=0.;
  for(int i=0;i<${MAX_ZONES};i++){
    vec4 z=zone[i]; float k=kind[i].x; float a=kind[i].y; float f=float(i)*1.7;
    float w=inside(uv,z)*a;
    if(k<.5) off+=w*gust*vec2(.0085*sin(t*1.5+uv.y*7.+uv.x*5.+f)+.0035*sin(t*3.1+uv.x*24.+f), .0025*sin(t*1.9+uv.x*11.+f));
    else if(k<1.5) off+=w*vec2(.0045*sin(t*1.7+uv.y*42.+uv.x*6.), .0065*sin(t*1.4+uv.x*17.+uv.y*9.));
    else if(k<2.5) light+=w*(.13*sin(t*2.6+f)+.07*sin(t*6.3+f*2.));
    else off+=w*vec2(.0055*sin(t*.8+f), .0125*sin(t*1.1+f*1.3));
  }
  float hold=0.; for(int i=0;i<${MAX_STILL};i++) hold=max(hold,1.-smoothstep(.95,1.4,length((uv-still[i].xy)/max(still[i].zw,vec2(.001)))));
  off*=1.-hold;
  vec3 c=texture2D(img,clamp(uv+off,.002,.998)).rgb;
  gl_FragColor=vec4(c*(1.+light),1.);
}`;

type Draw = (g: CanvasRenderingContext2D, size: number, i: number) => void;
interface Style { count: number; size: [number, number]; vx: number; vy: number; wave: number; spin: number; draw: Draw }

const dot = (colors: string[], glow = 0): Draw => (g, s, i) => {
  const c = colors[i % colors.length]!;
  if (glow) {
    const r = g.createRadialGradient(0, 0, 0, 0, 0, s * glow);
    r.addColorStop(0, c);
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.globalAlpha *= 0.55;
    g.beginPath(); g.arc(0, 0, s * glow, 0, 7); g.fill();
    g.globalAlpha /= 0.55;
  }
  g.fillStyle = c;
  g.beginPath(); g.arc(0, 0, s, 0, 7); g.fill();
};
const leaf = (colors: string[]): Draw => (g, s, i) => {
  g.fillStyle = colors[i % colors.length]!;
  g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.8, s, 0); g.quadraticCurveTo(0, s * 0.8, -s, 0); g.fill();
};
const box = (colors: string[], ratio = 1): Draw => (g, s, i) => {
  g.fillStyle = colors[i % colors.length]!;
  g.fillRect(-s / 2, (-s * ratio) / 2, s, s * ratio);
};
const plane: Draw = (g, s) => {
  g.fillStyle = "#fff";
  g.beginPath(); g.moveTo(s, -s * 0.35); g.lineTo(-s, -s * 0.05); g.lineTo(-s * 0.25, s * 0.15); g.fill();
  g.fillStyle = "#c9e8f8";
  g.beginPath(); g.moveTo(s, -s * 0.35); g.lineTo(-s * 0.25, s * 0.15); g.lineTo(-s * 0.1, s * 0.6); g.fill();
};

// скорость — пиксели кадра 800×450 в секунду
const STYLES: Record<ParticleKind, Style> = {
  leaf: { count: 16, size: [5, 10], vx: 62, vy: 20, wave: 16, spin: 1.6, draw: leaf(["#f0a23a", "#d9772b", "#b9c45a"]) },
  petal: { count: 20, size: [4, 8], vx: 46, vy: 22, wave: 16, spin: 1.4, draw: leaf(["#ffd9e6", "#ffb7cf", "#fff2c4", "#ffffff"]) },
  snow: { count: 46, size: [1.4, 3.6], vx: 58, vy: 48, wave: 12, spin: 0, draw: dot(["#ffffff"]) },
  ember: { count: 30, size: [1, 2.4], vx: 34, vy: -34, wave: 14, spin: 0, draw: dot(["#ffb14a", "#ff7a2a", "#ffd98a"], 4) },
  gold: { count: 22, size: [1, 2.2], vx: 18, vy: -16, wave: 10, spin: 0, draw: dot(["#ffe08a", "#fff3c4"], 4) },
  blue: { count: 24, size: [1, 2.2], vx: 20, vy: -14, wave: 12, spin: 0, draw: dot(["#8fd0ff", "#d5ecff"], 4) },
  dust: { count: 28, size: [0.9, 2.2], vx: 40, vy: -6, wave: 12, spin: 0, draw: dot(["#ffd9a0", "#f5b970"], 3) },
  spray: { count: 24, size: [1, 2.6], vx: 36, vy: -12, wave: 14, spin: 0, draw: dot(["#ffffff", "#d6fbff"], 2.5) },
  bokeh: { count: 16, size: [2, 5], vx: 16, vy: -12, wave: 14, spin: 0, draw: dot(["rgba(255,214,235,.55)", "rgba(255,255,255,.5)", "rgba(255,190,150,.5)"], 2.4) },
  lights: { count: 18, size: [1.4, 3], vx: 12, vy: -10, wave: 12, spin: 0, draw: dot(["#ffe2a0", "#ffc3ec", "#b9e6ff"], 4) },
  star: { count: 26, size: [0.8, 2], vx: 14, vy: 6, wave: 6, spin: 0, draw: dot(["#ffffff", "#ffe9a8"], 4) },
  square: { count: 16, size: [5, 11], vx: 22, vy: -14, wave: 10, spin: 0.6, draw: box(["#ffffff", "#4aa3ff", "#ff5a5a", "#4bd07a"]) },
  confetti: { count: 20, size: [5, 9], vx: 40, vy: 26, wave: 16, spin: 1.8, draw: box(["#ffd23d", "#ffffff", "#ff7aa8", "#9be15d"], 0.45) },
  plane: { count: 6, size: [9, 16], vx: 58, vy: -9, wave: 14, spin: 0, draw: plane },
};

function startWind(gl: WebGLRenderingContext, img: HTMLImageElement, scene: HeroSceneData): ((t: number) => void) | null {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);

  const zone = new Float32Array(MAX_ZONES * 4).fill(-9);
  const kind = new Float32Array(MAX_ZONES * 2);
  const still = new Float32Array(MAX_STILL * 4).fill(-9);
  scene.zones.slice(0, MAX_ZONES).forEach(([k, x, y, rx, ry, power], i) => {
    zone.set([x, y, rx, ry], i * 4);
    kind.set([KIND_ID[k], power], i * 2);
  });
  scene.still.slice(0, MAX_STILL).forEach((s, i) => still.set(s, i * 4));
  gl.uniform4fv(gl.getUniformLocation(program, "zone"), zone);
  gl.uniform2fv(gl.getUniformLocation(program, "kind"), kind);
  gl.uniform4fv(gl.getUniformLocation(program, "still"), still);
  const time = gl.getUniformLocation(program, "t");
  return (t) => {
    gl.uniform1f(time, t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

function startParticles(g: CanvasRenderingContext2D, kind: ParticleKind): (t: number) => void {
  const st = STYLES[kind];
  const items = Array.from({ length: st.count }, () => ({
    x: Math.random(), y: Math.random(), phase: Math.random() * 6.28, depth: 0.55 + Math.random() * 0.45,
    size: st.size[0] + Math.random() * (st.size[1] - st.size[0]),
  }));
  const M = 30; // запас за краем кадра, чтобы частицы не появлялись внезапно
  const wrap = (v: number, max: number) => ((((v + M) % (max + 2 * M)) + max + 2 * M) % (max + 2 * M)) - M;
  return (t) => {
    g.clearRect(0, 0, W, H);
    items.forEach((p, i) => {
      const x = wrap(p.x * W + st.vx * p.depth * t + Math.sin(t * 0.9 + p.phase) * st.wave, W);
      const y = wrap(p.y * H + st.vy * p.depth * t + Math.cos(t * 1.2 + p.phase) * st.wave * 0.6, H);
      g.save();
      g.translate(x, y);
      if (st.spin) g.rotate(p.phase + t * st.spin * (i % 2 ? 1 : -1) * p.depth);
      g.globalAlpha = (0.55 + 0.35 * Math.sin(t * 1.6 + p.phase)) * p.depth;
      st.draw(g, p.size, i);
      g.restore();
    });
  };
}

export default function HeroScene({ slug }: { slug: string }) {
  const box = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const host = box.current;
    const img = photo.current;
    const scene = HERO_SCENES[slug];
    if (!host || !img || !scene || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stopped = false;
    let frame = 0;
    let visible = true;
    let last = 0;
    let time = 0;
    const layer = () => Object.assign(document.createElement("canvas"), { width: W, height: H });
    const wind = layer();
    const dust = layer();
    let gl: WebGLRenderingContext | null = null;
    const draws: Array<(t: number) => void> = [];

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < FRAME_MS - 2) return;
      time += Math.min(now - last, 100) / 1000; // после паузы продолжаем с того же места
      last = now;
      for (const draw of draws) draw(time);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      if (!stopped && draws.length && visible && !document.hidden) frame = requestAnimationFrame(tick);
    };
    // баннер не виден — не тратим батарею
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      update();
    });

    img.decode().then(() => {
      if (stopped) return;
      gl = wind.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
      const drawWind = gl && startWind(gl, img, scene);
      if (drawWind) {
        drawWind(0);
        draws.push(drawWind);
        host.append(wind);
        wind.addEventListener("webglcontextlost", () => wind.remove()); // под ним остаётся обычное фото
      }
      const g = dust.getContext("2d");
      if (g) {
        draws.push(startParticles(g, scene.particles));
        host.append(dust);
      }
      watcher.observe(host);
      document.addEventListener("visibilitychange", update);
      update();
    }).catch(() => undefined);

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      document.removeEventListener("visibilitychange", update);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      wind.remove();
      dust.remove();
    };
  }, [slug]);

  return (
    <div className="hero-scene" ref={box} aria-hidden="true">
      <img ref={photo} src={`/banners/${slug}.webp`} alt="" decoding="async" />
    </div>
  );
}
