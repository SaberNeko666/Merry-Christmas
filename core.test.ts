import { test, expect } from "vitest";
import {
  schema,
  random,
  timeline,
  themes,
  branch,
  smoothstep,
  easeInOutSine,
  easeInOutCubic,
  easeOutExpo,
} from "./src/config.ts";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { photos, bells } from "./media.mjs";
test("defaults", () =>
  expect(schema.parse({})).toMatchObject({
    width: 1080,
    height: 1920,
    duration: 15,
    fps: 30,
  }));
test.each([
  { fps: 25 },
  { particles: { count: 5 } },
  { width: 361 },
  { beats: [2, 2, 5, 9] },
  { theme: "missing" },
  { audio: { enabled: 1 } },
])("reject %j", (v) => expect(schema.safeParse(v).success).toBe(false));
test("timeline scales", () => {
  const c = schema.parse({ duration: 30 });
  expect(timeline(c, 300)).toBe(5);
  expect(timeline(c, 900)).toBe(15);
});
test("loop closes", () => {
  const c = schema.parse({ loop: true });
  expect(timeline(c, 450)).toBeCloseTo(timeline(c, 0));
});
test("seeded crown", () => {
  const a = random(77),
    b = random(77);
  for (let i = 0; i < 100; i++) {
    expect(a()).toEqual(b());
    expect(branch(i / 100, 0)).toBeGreaterThan(0);
  }
  expect(branch(0, 1)).toBeGreaterThan(branch(0.95, 1));
});
test("curves", () => {
  for (const fn of [smoothstep, easeInOutSine, easeInOutCubic, easeOutExpo]) {
    expect(fn(0)).toBe(0);
    expect(fn(1)).toBe(1);
  }
});
test("examples", () => {
  for (const theme in themes)
    expect(
      schema.parse(
        JSON.parse(fs.readFileSync("examples/" + theme + ".json", "utf8")),
      ).theme,
    ).toBe(theme);
});
test("no disk access when disabled", () =>
  expect(
    photos(schema.parse({ photos: { directory: "missing 照片" } })),
  ).toEqual([]));
test("unknown CLI options", () =>
  expect(() =>
    execFileSync(process.execPath, ["cli.mjs", "render", "--unknown"], {
      stdio: "ignore",
    }),
  ).toThrow());
test("music length", () => expect(bells().length).toBe(44100 * 32));
import { namesOf } from "./src/config.ts";
test("ornaments accept bilingual names", () =>
  expect(namesOf(schema.parse({ name: "小满， 阿宁、Alex,Jo" }).name)).toEqual([
    "小满",
    "阿宁",
    "Alex",
    "Jo",
  ]));
test("ornament limits", () => {
  expect(schema.safeParse({ name: "1,2,3,4,5" }).success).toBe(false);
  expect(
    schema.safeParse({ photos: { files: Array(9).fill("a.png") } }).success,
  ).toBe(false);
});
test("photo files keep user order", () => {
  const c = schema.parse({
    photos: {
      enabled: true,
      files: [
        "docs/gallery/pink-romance.jpg",
        "docs/gallery/classic-christmas.jpg",
      ],
    },
  });
  expect(c.photos.focus).toBe(false);
  expect(photos(c)[0]).toBe(
    "data:image/jpeg;base64," + fs.readFileSync(c.photos.files[0], "base64"),
  );
});
import { ornamentTurn, ornamentVisibility } from "./src/config.ts";
test("ornaments rotate out of sight then return for the cover", () => {
  const c = schema.parse({});
  for (const [t, shown] of [
    [5.9, 1],
    [8.95, 0],
    [12, 1],
    [15, 1],
  ]) {
    expect(ornamentVisibility(Math.cos(ornamentTurn(c, t, t * c.fps)), 0)).toBe(
      shown,
    );
  }
  expect(ornamentVisibility(0.18, 0)).toBeCloseTo(0.5);
  expect(ornamentVisibility(-1, 1)).toBe(1);
});
test("ornament turn respects orbit lock and loops continuously", () => {
  const c = schema.parse({ loop: true });
  expect(ornamentTurn(c, 10, 450) - ornamentTurn(c, 10, 0)).toBeCloseTo(
    2 * Math.PI,
  );
  c.camera.orbit = false;
  expect(ornamentTurn(c, 10, 125)).toBe(0);
});
