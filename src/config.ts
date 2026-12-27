import { z } from "zod";
export const themes = {
  "golden-dream": ["#08070b", "#ff972e", "#ffe4a1", "#fff4d6"],
  "pink-romance": ["#170b20", "#ff548f", "#ffb6c1", "#fff1ea"],
  "frozen-crystal": ["#031326", "#27beff", "#98faff", "#ffffff"],
  "classic-christmas": ["#100908", "#e52b36", "#ffbe52", "#fff6da"],
  "galaxy-tree": ["#050522", "#614cff", "#ec8fff", "#c0ebff"],
  "cyber-christmas": ["#04041a", "#ff16b5", "#03faff", "#b193ff"],
};
const n = (v: number, a = 0, b = 10) => z.number().min(a).max(b).default(v),
  s = (v = "") => z.string().max(500).default(v),
  flag = (v = true) => z.boolean().default(v),
  color = z.string().regex(/^#[a-fA-F0-9]{6}$/),
  dim = (d: number) => z.int().min(180).max(4096).multipleOf(2).default(d);
export const namesOf = (value: string) =>
  value
    .split(/[,，、]/)
    .map((x) => x.trim())
    .filter(Boolean);
export const schema = z.strictObject({
  name: z
    .string()
    .max(128)
    .refine(
      (v) =>
        namesOf(v).length <= 4 &&
        namesOf(v).every((x) => Array.from(x).length <= 20),
      "最多 4 个姓名，每个不超过 20 字",
    )
    .default(""),
  theme: z
    .enum(Object.keys(themes) as (keyof typeof themes)[])
    .default("golden-dream"),
  treeMode: z.enum(["particles", "solid"]).optional(),
  duration: n(15, 1, 180),
  fps: z.union([z.literal(24), z.literal(30), z.literal(60)]).default(30),
  width: dim(1080),
  height: dim(1920),
  seed: z.int().default(20261225),
  quality: z.enum(["draft", "standard", "high", "ultra"]).default("high"),
  crf: z.int().min(0).max(51).default(18),
  particles: z
    .strictObject({
      count: z.int().min(10000).max(100000).optional(),
      glow: n(1.2),
      sparkle: flag(),
      spiral: flag(),
      color: color.optional(),
    })
    .prefault({}),
  camera: z
    .strictObject({
      preset: z.enum(["cinematic", "low", "still"]).default("cinematic"),
      orbit: flag(),
    })
    .prefault({}),
  effects: z
    .strictObject({
      snow: flag(),
      bloom: flag(),
      hearts: z.boolean().optional(),
      stars: flag(),
    })
    .prefault({}),
  text: z
    .strictObject({
      title: s("Merry Christmas"),
      subtitle: s("圣诞快乐"),
      recipient: s(),
      signature: s(),
      date: s(),
      font: s("Great Vibes"),
      size: n(1, 0.3, 2),
      color: color.default("#fff1d9"),
      position: z.enum(["top", "bottom"]).default("bottom"),
      glow: flag(),
      typewriter: flag(false),
    })
    .prefault({}),
  photos: z
    .strictObject({
      enabled: flag(false),
      directory: s("./input/photos"),
      files: z.array(z.string().min(1)).max(8).default([]),
      focus: flag(false),
      style: z.enum(["gold", "polaroid"]).default("gold"),
    })
    .prefault({}),
  audio: z
    .strictObject({ enabled: flag(false), file: s(), volume: n(0.5, 0, 2) })
    .prefault({}),
  burst: flag(false),
  fadeOut: flag(false),
  loop: flag(false),
  beats: z
    .tuple([z.number(), z.number(), z.number(), z.number()])
    .default([2, 5, 8, 12])
    .refine(
      (a) => a.every((x, i) => x > (a[i - 1] ?? 0) && x < 15),
      "Use four ascending beats between 0 and 15",
    ),
  output: s("./output/christmas.mp4"),
});
export type Config = z.infer<typeof schema>;
export const random = (seed: number) => () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
export const clamp = (x: number) => Math.min(1, Math.max(0, x)),
  smoothstep = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x)),
  easeInOutSine = (x: number) => (1 - Math.cos(Math.PI * clamp(x))) / 2,
  easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - 2 ** (-10 * clamp(x))),
  easeInOutCubic = (x: number) =>
    x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
export function timeline(c: Config, f: number) {
  const u = f / (c.duration * c.fps),
    b = [0, ...c.beats, 15],
    a = [0, 2, 5, 8, 12, 15],
    i = b.slice(1).findIndex((v) => v >= 15 * u);
  return c.loop
    ? 10 + 2 * Math.sin(u * Math.PI * 2)
    : i < 0
      ? 15
      : a[i] + ((15 * u - b[i]) / (b[i + 1] - b[i])) * (a[i + 1] - a[i]);
}
// The hero frame (80%) and the final greeting both face the camera.
export function ornamentTurn(c: Config, t: number, frame: number) {
  if (c.camera.preset === "still" || !c.camera.orbit) return 0;
  const turns = c.loop
    ? frame / (c.duration * c.fps) - 0.8
    : smoothstep((t - 5.9) / 6.1);
  return 2 * Math.PI * turns;
}
export function ornamentVisibility(facing: number, zoom: number) {
  return zoom + (1 - zoom) * smoothstep(facing / 0.36);
}
export function branch(y: number, a: number) {
  const k =
    (y * 10 + 0.09 * Math.sin(7 * a + y * 14) + 0.045 * Math.sin(19 * a) + 1) %
    1;
  return (
    (0.04 + 2.43 * (1 - y) ** 0.86) *
    (0.69 +
      0.32 * (1 - k) ** 1.7 +
      0.06 * Math.sin(13 * a + Math.floor(y * 10) * 3))
  );
}
