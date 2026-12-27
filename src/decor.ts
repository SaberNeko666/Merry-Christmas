import * as T from "three";
import {
  ornamentVisibility,
  namesOf,
  smoothstep,
  branch,
  random,
  type Config,
} from "./config.ts";
export function pine(group: T.Group, c: Config) {
  const R = random(c.seed + 42),
    { sin, cos } = Math,
    up = new T.Vector3(0, 1, 0);
  const cube = new T.BoxGeometry(),
    cone = new T.ConeGeometry(1, 1, 6),
    orb = new T.SphereGeometry(1, 20, 14);
  function batch(g: T.BufferGeometry, color: string, n: number, metalness = 0) {
    const mesh = new T.InstancedMesh(
      g,
      new T.MeshStandardMaterial({
        color,
        metalness,
        roughness: metalness ? 0.24 : 0.8,
      }),
      n,
    );
    mesh.count = 0;
    group.add(mesh);
    return (v: T.Vector3, x: number, y: number, z: number, dir = up) => {
      const o = new T.Object3D();
      o.position.copy(v);
      o.scale.set(x, y, z);
      o.quaternion.setFromUnitVectors(up, dir.clone().normalize());
      o.updateMatrix();
      mesh.setMatrixAt(mesh.count++, o.matrix);
    };
  }
  const needles = ["#064231", "#0c6547", "#228058", "#124734"].map((k) =>
      batch(cone, k, 16000),
    ),
    snow = batch(cone, "#e1efff", 20000),
    wood = batch(cone, "#723520", 400),
    red = batch(orb, "#df0522", 300, 0.55),
    gold = batch(orb, "#ffc148", 300, 0.62),
    bow = batch(cone, "#c91021", 600);
  wood(new T.Vector3(0, -0.3, 0), 0.22, 6, 0.22);
  for (let j = 0; j < 18; j++)
    for (let i = 0; i < 16; i++) {
      const y = j / 18,
        a = (i * Math.PI) / 8 + j * 1.7 + R() * 0.17,
        d = new T.Vector3(sin(a), -0.22, cos(a)),
        len = (0.16 + 2.35 * (1 - y) ** 0.87) * (0.79 + R() * 0.23),
        o = new T.Vector3(0, 5.6 * y - 2.39, 0);
      wood(o.clone().addScaledVector(d, len * 0.5), 0.059, len, 0.059, d);
      for (let k = 0; k < 48; k++) {
        const f = R(),
          pos = o.clone().addScaledVector(d, f * len),
          s = (1.15 - y * 0.56) * (1 - 0.48 * f),
          u = a + (R() - 0.5) * 2.7,
          dir = new T.Vector3(sin(u), 0.1 + R() * 0.9, cos(u));
        pos.y += 0.19 * f ** 5;
        pos.addScaledVector(dir, 0.18 * s);
        needles[k % 4](pos, 0.082 * s, 0.74 * s, 0.085 * s, dir);
        if (c.effects.snow && R() < 0.19)
          snow(
            pos.clone().add(new T.Vector3(0, 0.066 * s, 0)),
            0.043 * s,
            0.64 * s,
            0.052 * s,
            dir,
          );
      }
      if (R() < 0.45) {
        const v = o.clone().addScaledVector(d, len + 0.11);
        if (i % 6 === 0)
          for (const sign of [-1, 1])
            bow(
              v.clone().add(new T.Vector3(0.09 * sign, 0, 0)),
              0.095,
              0.2,
              0.08,
              new T.Vector3(-sign, -0.3, 0),
            );
        else (R() > 0.48 ? red : gold)(v, 0.119, 0.13, 0.119);
      }
    }
  const ribbon = batch(cube, "#ffe2a0", 60),
    box = [batch(cube, "#a81125", 20), batch(cube, "#087066", 20)];
  for (let i = 0; i < 13; i++) {
    let a = (i * 6.28) / 13,
      v = new T.Vector3(1.7 * sin(a), -3, 1.7 * cos(a)),
      s = 0.33 + 0.33 * R();
    box[i % 2](v, s, s, s);
    ribbon(v, 0.08, s + 0.012, s + 0.012);
    ribbon(v, s + 0.013, s + 0.013, 0.08);
  }
  batch(new T.CylinderGeometry(2.85, 2.8, 0.11, 64), "#cedeea", 1)(
    new T.Vector3(0, -3.35, 0),
    1,
    1,
    1,
  );
}
export function overlay(
  ctx: CanvasRenderingContext2D,
  c: Config,
  t: number,
  ground: number,
  light: string,
  flakes: number[][],
) {
  const { width: w, height: h, theme } = c,
    m = Math.min(w, h * 0.68),
    { sin, cos } = Math;
  ctx.save();
  ctx.strokeStyle = light;
  ctx.fillStyle = light;
  ctx.lineWidth = m * 0.002;
  if (theme === "pink-romance" || c.effects.hearts) {
    if (c.effects.hearts !== false)
      for (let [x, y, b, q] of flakes.slice(0, 26)) {
        ctx.save();
        ctx.translate(
          w * x + sin(t + q * 19) * m * 0.06,
          (1 - ((y + t * 0.036) % 1)) * h,
        );
        ctx.rotate(sin(t + q * 6) * 0.42);
        ctx.scale(m * 0.012 * (1 + b), m * 0.012 * (1 + b));
        ctx.globalAlpha = 0.14 + 0.52 * q;
        ctx.lineWidth = 0.085;
        ctx.beginPath();
        ctx.moveTo(0, 1);
        ctx.bezierCurveTo(-2.3, -0.7, -0.6, -1.5, 0, -0.6);
        ctx.bezierCurveTo(0.6, -1.5, 2.3, -0.7, 0, 1);
        if (q > 0.6) ctx.stroke();
        else ctx.fill();
        ctx.restore();
      }
  }
  if (theme === "frozen-crystal") {
    const g = ctx.createLinearGradient(0, 0, 0, h * 0.47);
    g.addColorStop(0, "#0044ff00");
    g.addColorStop(0.75, "#20ffd5");
    g.addColorStop(1, "#10faff00");
    ctx.fillStyle = g;
    for (let x = 0; x < w; x += 2) {
      ctx.globalAlpha = 0.14 + 0.09 * sin((x / m) * 10 + t);
      ctx.fillRect(
        x,
        -h * 0.25,
        2,
        h *
          (0.55 + 0.09 * sin((x / m) * 6 + t * 0.6) + 0.04 * sin((x / m) * 11)),
      );
    }
    ctx.globalAlpha = 0.15;
    ctx.translate(0, ground * 1.51);
    ctx.scale(1, -0.51);
    ctx.drawImage(ctx.canvas, 0, 0);
  }
  if (theme === "galaxy-tree") {
    for (let i = 0; i < 6; i++) {
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      const x = w * (1.2 - ((t * 0.45 + i * 0.37) % 1.6)),
        y = h * (i * 0.16 + 0.2 - (x / w) * 0.33);
      ctx.moveTo(x, y);
      ctx.lineTo(x + m * 0.12, y - m * 0.07);
      ctx.stroke();
      ctx.globalAlpha = 0.11;
      ctx.beginPath();
      ctx.ellipse(
        w / 2,
        h * 0.48,
        m * (0.51 + i * 0.04),
        m * 0.13,
        -0.54,
        0,
        6.29,
      );
      ctx.stroke();
    }
  }
  if (theme === "cyber-christmas") {
    ctx.globalAlpha = 0.25;
    for (let [x, y, b] of flakes.slice(0, 80)) {
      ctx.strokeRect(w * x, ground - b * 0.25 * h, m * 0.04, b * 0.25 * h);
    }
    for (let i = -15; i <= 15; i++) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + i * m * 0.048, ground);
      ctx.lineTo(w / 2 + i * m * 0.27, h);
      ctx.stroke();
      ctx.fillRect(0, ground + (h - ground) * ((i + 15) / 30) ** 2, w, 1);
    }
    ctx.globalAlpha = 0.5;
    ctx.fillRect(0, h * ((t * 0.48) % 1), w, 2);
  }
  ctx.restore();
}

export function frames(
  ctx: CanvasRenderingContext2D,
  c: Config,
  images: HTMLCanvasElement[],
  t: number,
  color: string,
  rotation: number,
  cameraZ: number,
  project: (v: T.Vector3) => number[],
) {
  const names = namesOf(c.name),
    n = images.length,
    total = n + names.length;
  if (!total || t < 5) return;
  const { width: w, height: h } = c,
    m = Math.min(w, h * 0.65);
  const clock = ((t - 6) * n) / 8,
    active = c.photos.focus ? Math.floor(clock) : -1;
  const rows = Math.ceil(names.length / 2) + Math.ceil(n / 2);
  const items = [
    ...names.map((name, i) => ({ name, img: null, i })),
    ...images.map((img, i) => ({ name: "", img, i })),
  ];
  // Project tree-local anchors and test the radial normal against the camera ray.
  const sorted = items
    .map(({ img, name, i }, index) => {
      const count = img ? n : names.length,
        row = Math.floor(i / 2) + (img ? Math.ceil(names.length / 2) : 0);
      const y =
        rows === 1
          ? img
            ? 0.05
            : 0.55
          : 1.42 - row * Math.min(1.72, 3.15 / (rows - 1));
      const r = 0.16 + 2.35 * Math.pow((3 - y) / 6, 0.86);
      const a =
        i === count - 1 && count % 2
          ? 0
          : (i % 2 ? 1 : -1) *
            Math.asin(Math.min(0.84, Math.max(0.6, 0.63 / r)));
      const anchor = new T.Vector3(r * Math.sin(a), y, r * Math.cos(a));
      const [x, top] = project(anchor),
        unit = Math.abs(
          project(anchor.clone().add(new T.Vector3(0, 1, 0)))[1] - top,
        );
      const size =
        unit *
        Math.min(
          a === 0 ? 1.35 : Math.abs(anchor.x) * (img ? 1.52 : 1.02),
          rows > 1 ? 2.5 / (rows - 1) : 1.25,
          1.23,
        );
      const zoom =
        img && active === i
          ? smoothstep(Math.min(1, Math.sin((clock - i) * Math.PI) * 1.75))
          : 0;
      const depth = r * Math.cos(a + rotation);
      const facing =
        (cameraZ * Math.cos(a + rotation) - r) /
        Math.hypot(cameraZ - depth, r * Math.sin(a + rotation));
      return { x, top, size, zoom, index, img, name, depth, facing };
    })
    .sort((a, b) => a.zoom - b.zoom || a.depth - b.depth);
  for (const { x, top, size, zoom: z, index, img, name, facing } of sorted) {
    const appear = smoothstep((t - 5 - (index * 1.45) / total) / 0.65);
    const visibility = ornamentVisibility(facing, z);
    if (!appear || !visibility) continue;
    const d = size * (1 - z) + m * 0.76 * z,
      ratio = img ? img.width / img.height : 1;
    const W = img
      ? d * Math.min(1, ratio)
      : size * Math.min(1.55, 1.08 + Array.from(name).length * 0.085);
    const H = img ? d / Math.max(1, ratio) : size * 0.53;
    const cord = size * 0.24 * (1 - z);
    ctx.save();
    ctx.translate(
      x * (1 - z) + w * 0.5 * z,
      top * (1 - z) +
        (h * (c.text.position === "top" ? 0.54 : 0.43) - H / 2) * z,
    );
    ctx.rotate(
      (1 - z) * (0.06 * Math.sin(index * 2 + t * 2) + 0.13 * (1 - appear)),
    );
    ctx.globalAlpha = visibility;
    ctx.scale(
      appear * (z + (1 - z) * Math.sqrt(Math.max(0.01, facing))),
      appear,
    );
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, d * 0.012);
    ctx.shadowColor = color;
    ctx.shadowBlur = d * 0.07;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, cord);
    ctx.stroke();
    if (z < 1) {
      ctx.fillStyle = "#fff4cd";
      ctx.beginPath();
      ctx.arc(0, 0, d * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.translate(0, cord + H / 2);
    const border = ctx.createLinearGradient(-W / 2, -H / 2, W / 2, H / 2);
    ["#b77c31", "#fff7cb", color, "#b58042", "#fff2bb"].forEach((col, i) =>
      border.addColorStop(i / 4, col),
    );
    const paper = img && c.photos.style === "polaroid",
      pad = d * 0.038;
    ctx.fillStyle = paper ? "#fff9ec" : border;
    ctx.beginPath();
    ctx.roundRect(
      -W / 2 - pad,
      -H / 2 - pad,
      W + 2 * pad,
      H + 2 * pad + (paper ? d * 0.105 : 0),
      img ? pad : H * 0.5,
    );
    ctx.fill();
    ctx.shadowBlur = 0;
    if (img) ctx.drawImage(img, -W / 2, -H / 2, W, H);
    else {
      ctx.fillStyle = "#351825";
      ctx.beginPath();
      ctx.roundRect(-W / 2, -H / 2, W, H, H * 0.5);
      ctx.fill();
      ctx.fillStyle = "#fff4d8";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = H * 0.61 + 'px "Noto Serif SC",serif';
      ctx.fillText(name, 0, 0, W * 0.78);
      for (const sign of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(sign * W * 0.44, 0, H * 0.04, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
