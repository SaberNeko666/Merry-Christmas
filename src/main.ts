import "@fontsource/noto-serif-sc/400.css";
import { pine, overlay, frames } from "./decor.ts";
import * as T from "three";
import "@fontsource/great-vibes/latin-400.css";

import {
  schema,
  themes,
  random,
  branch,
  timeline,
  ornamentTurn,
  smoothstep as S,
  easeInOutSine as E,
  type Config,
} from "./config.ts";
const { sin, cos, PI } = Math,
  tau = PI * 2;
const canvas = document.createElement("canvas"),
  ctx = canvas.getContext("2d", { alpha: false })!,
  gl = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
document.body.append(canvas);
function create(c: Config, images: HTMLCanvasElement[]) {
  const { width: w, height: h, particles: p, effects: e, text: l, theme } = c,
    R = random(c.seed),
    [bg, base, light, white] = themes[theme],
    gold = p.color || base,
    m = Math.min(w, h * 0.68),
    cy = h * (l.position === "top" ? 0.615 : 0.42);
  canvas.width = w;
  canvas.height = h;
  gl.setSize(w, h);
  const scene = new T.Scene(),
    tree = new T.Group(),
    cam = new T.PerspectiveCamera(34, w / h, 0.1, 100);
  scene.add(tree);
  const solid =
      (c.treeMode ??
        (theme === "classic-christmas" ? "solid" : "particles")) === "solid",
    forest = new T.Group();
  if (solid) {
    pine(forest, c);
    tree.add(forest);
    const sun = new T.DirectionalLight(0xffefcd, 2.65);
    sun.position.set(4, 6, 4);
    scene.add(sun, new T.HemisphereLight(0xe3f6ff, 0xffb767, 1.64));
  }
  const speed = {
    "pink-romance": 0.72,
    "galaxy-tree": 1.62,
    "cyber-christmas": 2,
    "classic-christmas": 0.82,
    "frozen-crystal": 0.61,
    "golden-dream": 1,
  }[theme];
  const positions: number[] = [],
    data: number[] = [],
    colors: number[] = [],
    N =
      p.count ??
      { draft: 10000, standard: 23000, high: 45000, ultra: 90000 }[c.quality];
  function dot(
    a: number,
    y: number,
    r: number,
    k: number,
    size: number,
    col: string,
  ) {
    positions.push(a, y, r);
    data.push(R(), k, size);
    colors.push(...new T.Color(col).toArray());
  }
  for (let i = 0; i < (solid ? 1250 : N); i++) {
    let y = R() ** 1.25,
      a = R() * tau,
      r = branch(y, a) * (0.34 + 0.7 * R() ** 0.19),
      b = R();
    dot(
      a,
      y,
      r,
      0,
      b > 0.994 ? 13 : b > 0.94 ? 5 : 1 + R() * 2.6,
      R() < 0.08 + y * 0.12 ? white : R() < 0.48 ? light : gold,
    );
  }
  for (let i = 0; i < 5500 && p.spiral; i++) {
    let y = i / 5500;
    dot(
      29 * y + 1,
      y + 0.013 * sin(y * 29),
      0.12 + 2.32 * (1 - y) ** 0.9 + R() ** 5 * 0.21,
      1,
      i % 79 ? 2 + R() * 2 : 16,
      i % 3 ? light : white,
    );
  }
  for (let i = 0; i < 1800; i++)
    dot(R() * tau, R(), 1 + R() * 3, 2, R() ** 5 * 7 + 1, i % 3 ? gold : white);
  for (let i = 0; i < 170; i++) {
    const a = R() * tau,
      y = R(),
      r = R() * 2.6,
      q = R();
    for (let j = 0; j <= 8; j++) {
      dot(a, y, r, j + 2, j ? 2 : 6, light);
      data[data.length - 3] = q;
    }
  }
  // Reuse seeded particles for time-delayed samples without changing the scene RNG.
  for (let i = 0; i < (solid ? 1250 : N); i += 67) {
    const j = i * 3;
    for (let lag = 1; lag <= 7; lag++) {
      positions.push(positions[j], positions[j + 1], positions[j + 2]);
      data.push(data[j], -lag, 3.1 - lag * 0.24);
      colors.push(colors[j], colors[j + 1], colors[j + 2]);
    }
  }
  const g = new T.BufferGeometry();
  for (const [name, v] of Object.entries({
    position: positions,
    info: data,
    tint: colors,
  }))
    g.setAttribute(name, new T.Float32BufferAttribute(v, 3));
  const uniforms = {
    t: { value: 0 },
    scale: { value: m / 540 },
    power: { value: p.glow },
    flash: { value: +p.sparkle },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
attribute vec3 info,tint;
uniform float t,scale,flash;
varying vec3 rgb;
varying float bright,big;
void main(){
float q=info.x,k=info.y,y=position.y,r=position.z,a=position.x;
float trail=max(0.,k-2.);
float lag=max(0.,-k);
float time=t-lag*.009;
float start=1.5+.62*q+.28*y;
float end=3.62+.43*q+.95*y;
float f=smoothstep(start,end,time);
a+=.013*sin(t*2.+q*90.);
r+=.025*sin(q*75.+t)+smoothstep(12.,15.,t)*q*q*q*.25;
float burst=${c.burst ? "smoothstep(12.,15.,t)" : "0."};
r+=burst*(2.+q*5.);
float z=y*6.-3.;
bright=0.;
if(k<=0.){
  // Three rising streams, with separate launch times and curl for each grain.
  float seed=fract(q*131.71);
  float arm=floor(position.x*3./6.2831853);
  float release=smoothstep(.49,1.,f);
  float lift=smoothstep(start-.18,end-.12,time);
  float swirl=sin(9.*lift+seed*6.2831853);
  float phase=arm*2.0943951+1.04719755;
  float wave=sin(3.141593*f);
  float core=1.-smoothstep(.33,.86,seed);
  float spread=1.-core*.91;
  z=mix(-3.12+.24*(seed-.5),y*6.-3.,lift)+wave*(.42+.27*swirl);
  // Synchronize the flow by current height, then settle onto individual twigs.
  float rate=2.65+${(speed * 0.38).toFixed(2)};
  float guide=phase+1.64*(y*6.)-rate*(end-2.);
  float offset=atan(sin(guide-position.x),cos(guide-position.x));
  float curl=1.64*(z+3.-y*6.)+rate*(end-time);
  a=position.x+(offset+curl+spread*2.8*(q-.5))*(1.-release)+.013*sin(time*2.+q*90.);
  float radius=2.52-.33*(z+3.)+.2*sin(z*2.+time*3.+phase);
  r+=mix(radius+spread*(.54*swirl+q-.5)-position.z,0.,release);
  float ignition=smoothstep(start-.22,start+.53,time);
  bright=ignition*(.34+.65*q)*mix(.32+.48*f+.36*core,1.,release);
  bright*=1.+.46*exp(-80.*(f-.78)*(f-.78));
  if(lag>0.)bright*=wave*(1.-lag/8.)*.85;
}
z+=burst*sin(80.*q)*3.;a+=burst*1.3;
if(k==1.){bright=smoothstep(4.85+y*2.45,5.25+y*2.45,t)*.72;a+=t*.17;}
if(k>=2.){bright=(.18+.57*smoothstep(6.,9.,t))*q;a+=t*.22;z=y*8.-4.+sin(t+q*53.)*.25;r=position.z;if(trail>0.){a-=.008*trail;z-=trail*.014;bright*=.48*(1.-trail/9.)*(1.-smoothstep(4.,6.,t));}}
vec4 v=modelViewMatrix*vec4(r*cos(a),z,r*sin(a),1.);
gl_Position=projectionMatrix*v;
${theme === "cyber-christmas" ? "bright*=.55+.7*pow(.5+.5*cos(14.*z-t*8.),4.);" : ""}
${theme === "frozen-crystal" ? "bright*=.8+.35*cos(a*6.);" : ""}
big=step(6.,info.z);
float pulse=.6+.4*sin(q*655.+t*(2.+q*3.));
bright*=.48+flash*pulse*pulse+big*.6;
gl_PointSize=max(1.,info.z*scale*13./(-v.z)*(1.+big*pulse));
rgb=tint*(.85+.36*sin(a));
}`,
    fragmentShader: `
uniform float power;
varying vec3 rgb;
varying float bright,big;
void main(){
vec2 uv=abs(gl_PointCoord-.5)*2.;
float x=length(uv);
float b=(1.-smoothstep(.05,1.,x))*.57;
if(big>.5)b=exp(-6.*x)+.48*exp(-46.*min(uv.x,uv.y))*(1.-smoothstep(.0,1.,x));
gl_FragColor=vec4(rgb,b*bright*power);
}`,
  });
  const points = new T.Points(g, mat);
  points.frustumCulled = false;
  tree.add(points);
  const star = new T.Group();
  scene.add(star);
  for (let i = 0; i < 10; i++) {
    const pt = (j: number) => [
      sin((j * PI) / 5) * (j % 2 ? 0.18 : 0.44),
      cos((j * PI) / 5) * (j % 2 ? 0.17 : 0.42),
      0,
    ];
    for (let side of [-1, 1]) {
      const face = new T.BufferGeometry().setAttribute(
        "position",
        new T.Float32BufferAttribute(
          [...pt(i), ...pt(i + 1), 0, 0, 0.18 * side],
          3,
        ),
      );
      star.add(
        new T.Mesh(
          face,
          new T.MeshBasicMaterial({
            side: T.DoubleSide,
            color: [white, light, gold, white, light][i % 5],
          }),
        ),
      );
    }
  }
  const flakes = Array.from({ length: 650 }, () => [R(), R(), R(), R()]);
  function glow(
    x: number,
    y: number,
    r: number,
    color: string,
    opacity: number,
  ) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(0.28, color + "66");
    grad.addColorStop(1, color + "00");
    ctx.globalAlpha = opacity;
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.globalAlpha = 1;
  }
  return {
    dispose() {
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Points) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    },
    draw(f: number) {
      const t = timeline(c, f),
        v = c.camera.preset === "still" ? 10 : t,
        angle = (c.camera.orbit ? 0.115 : 0) * (v - 6) + 0.18 * sin(v * 0.4);
      uniforms.t.value = t;
      tree.rotation.y =
        angle * speed + (theme === "cyber-christmas" ? 0.035 * sin(t * 5) : 0);
      if (c.name || images.length) tree.rotation.y = ornamentTurn(c, t, f);
      forest.scale.setScalar(S((t - 2) / 3));
      cam.position.set(
        0,
        c.camera.preset === "low" ? -3 : 1.3 * cos(v * 0.27),
        Math.max(l.position === "top" ? 17.6 : 16.3, (10.25 * h) / w) *
          (1.19 - 0.22 * E(v / 9) + 0.1 * E((v - 11) / 4)),
      );
      cam.lookAt(0, 0, 0);
      cam.setViewOffset(w, h, 0, h / 2 - cy, w, h);
      star.position.y = 2.4 + 0.98 * S((t - 6.7) / 1.1);
      star.scale.setScalar(S((t - 6.7) / 1.1) * (1 + 0.07 * sin(t * 4)));
      star.rotation.y = 0.55 * sin(t);
      gl.render(scene, cam);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      glow(w / 2, cy, m * 0.87, gold, 0.06 + 0.09 * S(t / 6));
      const project = (o: T.Vector3) => {
        const a = o.clone().project(cam);
        return [((a.x + 1) * w) / 2, ((1 - a.y) * h) / 2];
      };
      if (theme === "galaxy-tree") {
        for (let i = 0; i < 22; i++) {
          const u = i / 21;
          glow(
            u * w,
            cy + h * (0.3 - 0.63 * u + 0.065 * sin(u * 12 + t * 0.2)),
            m * (0.14 + 0.18 * flakes[i][2]),
            i % 3 ? gold : light,
            0.095,
          );
        }
      }
      const ground = project(new T.Vector3(0, -3.15, 0))[1];
      ctx.save();
      ctx.translate(w / 2, ground);
      ctx.scale(1, 0.15);
      glow(0, 0, m * 0.58, gold, 0.2 + 0.24 * S(t / 5));
      ctx.restore();
      flakes.forEach(([x, y, b, q], i) => {
        let X = w * x + sin(t * 0.6 + q * 34) * m * 0.02,
          Y = h * ((y + t * 0.017 * (1 + b)) % 1);
        if (i < 40)
          glow(X, Y, m * (0.008 + 0.044 * q), light, b * 0.15 * S(t / 8));
        else if (e.snow || e.stars) {
          ctx.fillStyle = white;
          ctx.globalAlpha = 0.1 + b * 0.6;
          ctx.beginPath();
          ctx.arc(
            X,
            e.snow ? Y : y * h,
            m * (0.0006 + 0.0023 * q ** 4),
            0,
            tau,
          );
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      });
      if (e.bloom) {
        ctx.save();
        ctx.filter = "blur(" + Math.ceil(m * 0.012) + "px)";
        ctx.globalAlpha = solid ? 0.115 : 0.53;
        ctx.drawImage(gl.domElement, 0, 0);
        ctx.restore();
      }
      if (solid) ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(gl.domElement, 0, 0);
      ctx.globalCompositeOperation = "lighter";
      const [sx, sy] = project(star.position);
      glow(sx, sy, m * 0.2, light, star.scale.x * 0.31);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(star.scale.x, star.scale.x);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(PI / 4);
        ctx.save();
        ctx.scale(1, 0.017);
        glow(0, 0, m * (i % 2 ? 0.16 : 0.095), white, 0.62);
        ctx.restore();
      }
      ctx.restore();
      overlay(ctx, c, t, ground, light, flakes);
      ctx.globalCompositeOperation = "source-over";
      frames(ctx, c, images, t, light, tree.rotation.y, cam.position.z, (o) =>
        project(o.applyMatrix4(tree.matrixWorld)),
      );
      ctx.save();
      const shade = ctx.createRadialGradient(
        w / 2,
        h / 2,
        0,
        w / 2,
        h / 2,
        Math.hypot(w, h) / 2,
      );
      shade.addColorStop(0.52, "#00000000");
      shade.addColorStop(1, "#00000070");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = S((t - 8) / 1.5) * (1 - 0.3 * S((t - 14.6) / 0.4));
      ctx.textAlign = "center";
      ctx.fillStyle = l.color;
      ctx.shadowColor = l.glow ? gold : "transparent";
      ctx.shadowBlur = m * 0.013;
      const ty = h * (l.position === "top" ? 0.088 : 0.876);
      function line(
        str: string,
        size: number,
        y: number,
        font = "Noto Serif SC",
      ) {
        ctx.font = size + 'px "' + font + '","Noto Serif SC",serif';
        ctx.fillText(str, w / 2, y, w * 0.87);
      }
      line(l.recipient, m * 0.031, ty - h * 0.064);
      line(
        l.typewriter
          ? Array.from(l.title)
              .slice(0, Math.floor(S((t - 8) / 3) * Array.from(l.title).length))
              .join("")
          : l.title,
        Math.min(h * 0.07, m * 0.113 * l.size),
        ty,
        l.font,
      );
      line(l.subtitle, m * 0.038, ty + h * 0.046);
      line(
        [l.signature, l.date].filter(Boolean).join("   ·   "),
        m * 0.025,
        ty + h * 0.082,
      );
      ctx.restore();
      if (c.fadeOut) {
        ctx.fillStyle = "rgba(0,0,0," + S((t - 14) / 0.95) + ")";
        ctx.fillRect(0, 0, w, h);
      }
    },
  };
}
let engine: ReturnType<typeof create>,
  revision = 0;
Object.assign(window, {
  async setup(raw: Config, urls: string[] = []) {
    const token = ++revision,
      c = schema.parse(raw),
      l = c.text,
      words = [
        c.name,
        l.title,
        l.recipient,
        l.subtitle,
        l.signature,
        l.date,
      ].join("");
    await Promise.all(
      ["Noto Serif SC", l.font].map((font) =>
        document.fonts.load('40px "' + font + '"', words),
      ),
    );
    const photos = await Promise.all(
      urls.map(async (url) => {
        const i = new Image();
        i.src = url;
        await i.decode();
        const scale = Math.min(
          1,
          1024 / Math.max(i.naturalWidth, i.naturalHeight),
        );
        const thumb = document.createElement("canvas");
        thumb.width = Math.max(1, Math.round(i.naturalWidth * scale));
        thumb.height = Math.max(1, Math.round(i.naturalHeight * scale));
        const brush = thumb.getContext("2d")!;
        brush.imageSmoothingQuality = "high";
        brush.drawImage(i, 0, 0, thumb.width, thumb.height);
        return thumb;
      }),
    );
    if (token !== revision) return;
    if (!document.fonts.check('40px "Noto Serif SC"', words))
      throw Error("Chinese font unavailable");
    engine?.dispose();
    engine = create(c, photos);
  },
  renderFrame(f: number) {
    if (gl.getContext().isContextLost()) throw Error("WebGL context lost");
    engine.draw(f);
    return canvas.toDataURL("image/jpeg", 0.97).split(",")[1];
  },
});
import { studio } from "./editor.ts";
if (location.port === "5173") studio(canvas, (f) => engine.draw(f));
