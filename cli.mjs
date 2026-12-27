import { photos, soundtrack } from "./media.mjs";
import fs from "node:fs";
import path from "node:path";
import { spawn, execFileSync as exec } from "node:child_process";
import { once } from "node:events";
import { parseArgs } from "node:util";
import { chromium } from "playwright";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url),
  ff = {
    get path() {
      return require("@ffmpeg-installer/ffmpeg").path;
    },
  },
  probe = {
    get path() {
      return require("@ffprobe-installer/ffprobe").path;
    },
  };
import { schema, themes } from "./src/config.ts";
import { z } from "zod";
const root = import.meta.dirname,
  dist = path.join(root, "dist");
const [action, ...args] = process.argv.slice(2);
const opts = parseArgs({
  args,
  options: {
    ...Object.fromEntries(
      "config config-dir theme duration fps width height ratio quality seed crf name photos music output title subtitle resolution"
        .split(" ")
        .map((k) => [k, { type: "string" }]),
    ),
    sequence: { type: "boolean" },
    software: { type: "boolean" },
  },
}).values;
function config(file) {
  let c = file
    ? JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""))
    : {};
  for (const k of ["duration", "fps", "width", "height", "seed", "crf"])
    if (opts[k] != null) c[k] = Number(opts[k]);
  for (const k of ["theme", "output", "quality", "name"])
    if (opts[k]) c[k] = opts[k];
  for (const k of ["title", "subtitle"])
    if (opts[k] != null) (c.text ??= {})[k] = opts[k];
  if (opts.photos)
    c.photos = {
      ...c.photos,
      enabled: true,
      directory: opts.photos,
      files: [],
    };
  if (opts.music)
    c.audio = {
      ...c.audio,
      enabled: true,
      file: opts.music === "bells" ? "" : opts.music,
    };
  if (opts.ratio || opts.resolution) {
    const [x, y] = (opts.ratio || "9:16").split(":").map(Number),
      r = Number(opts.resolution || 1080) / Math.min(x, y);
    c.width = Math.round((x * r) / 2) * 2;
    c.height = Math.round((y * r) / 2) * 2;
  }
  return schema.parse(c);
}
async function browser() {
  for (const software of opts.software ? [true] : [false, true])
    for (const channel of ["chrome", "msedge", undefined]) {
      let b;
      try {
        b = await chromium.launch({
          channel,
          args: software
            ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
            : [],
        });
        const p = await b.newPage();
        p.on("pageerror", (err) => console.error(err.message));
        p.on("console", (c) => {
          if (c.type() === "error") console.error(c.text());
        });
        await p.route("**/*", (route) => {
          const url = new URL(route.request().url()),
            name = url.pathname.slice(1) || "index.html";
          if (
            url.host !== "localhost" ||
            !/^([\w.-]+|assets\/[\w.-]+)$/.test(name)
          )
            return route.abort();
          return route.fulfill({ path: path.join(dist, name) });
        });
        await p.goto("http://localhost/");
        if (await p.evaluate(() => !!window.setup)) {
          console.log(
            channel || "chromium",
            await p.evaluate(() => {
              let g = document.createElement("canvas").getContext("webgl2");
              return g.getParameter(
                g.getExtension("WEBGL_debug_renderer_info")
                  .UNMASKED_RENDERER_WEBGL,
              );
            }),
          );
          return [b, p];
        }
      } catch (e) {
        console.error(e.message.slice(0, 180));
      }
      await b?.close();
    }
  throw Error(
    "Install Chrome or run npx playwright install chromium. Check WebGL2.",
  );
}
function verify(file, c) {
  const { streams } = JSON.parse(
    exec(probe.path, ["-v", "error", "-show_streams", "-of", "json", file]),
  );
  const v = streams.find((s) => s.codec_type === "video"),
    a = streams.find((s) => s.codec_type === "audio");
  console.log(
    c.output,
    v.codec_name,
    v.pix_fmt,
    v.width,
    v.height,
    v.avg_frame_rate,
    v.duration,
    v.nb_frames,
    a?.codec_name ?? "silent",
  );
  if (
    v.codec_name !== "h264" ||
    v.pix_fmt !== "yuv420p" ||
    v.width !== c.width ||
    v.height !== c.height ||
    v.avg_frame_rate !== c.fps + "/1" ||
    Math.abs(+v.duration - c.duration) > 1 / c.fps ||
    +v.nb_frames !== Math.round(c.duration * c.fps) ||
    (c.audio.enabled ? a?.codec_name !== "aac" : !!a)
  )
    throw Error("Stream mismatch");
}
async function render(p, c) {
  const out = path.resolve(c.output);
  if (!/\.mp4$/i.test(out)) throw Error("Expected .mp4");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const tmp = fs.mkdtempSync(path.join(path.dirname(out), ".frames-")),
    start = performance.now(),
    total = Math.round(c.duration * c.fps),
    hero = Math.floor(total * 0.8),
    poster = out.slice(0, -4) + ".jpg";
  let child;
  try {
    await p.evaluate(([c, photos]) => window.setup(c, photos), [c, photos(c)]);
    const frame = async (i) => {
      const raw = await p.evaluate((i) => window.renderFrame(i), i);
      if (!raw) throw Error("Empty frame " + i);
      return Buffer.from(raw, "base64");
    };
    if (["poster", "gallery"].includes(action)) {
      fs.writeFileSync(poster, await frame(hero));
      console.log(poster);
      if (action === "gallery")
        exec(ff.path, [
          "-loglevel",
          "error",
          "-y",
          "-i",
          poster,
          "-vf",
          "scale=540:-2",
          "-q:v",
          "3",
          path.join(root, "docs/gallery", c.theme + ".jpg"),
        ]);
      return;
    }
    let audio = soundtrack(c, tmp);
    const seq = opts.sequence;
    let done;
    function encode() {
      child = spawn(
        ff.path,
        [
          "-loglevel",
          "error",
          "-y",
          "-framerate",
          String(c.fps),
          ...(seq
            ? ["-i", path.join(tmp, "%06d.jpg")]
            : ["-f", "image2pipe", "-vcodec", "mjpeg", "-i", "pipe:0"]),
          ...audio,
          "-c:v",
          "libx264",
          "-preset",
          "veryfast",
          "-crf",
          String(c.crf),
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          path.join(tmp, "video.mp4"),
        ],
        { stdio: ["pipe", "ignore", "inherit"] },
      );
      child.stdin.on("error", () => {});
      done = once(child, "close");
    }
    if (!seq) encode();
    console.log(out);
    for (let i = 0; i < total; i++) {
      const data = await frame(i);
      if (i === hero) fs.writeFileSync(poster, data);
      if (seq)
        fs.writeFileSync(
          path.join(tmp, String(i).padStart(6, "0") + ".jpg"),
          data,
        );
      else {
        if (child.stdin.destroyed) throw Error("Encoder closed");
        if (!child.stdin.write(data))
          await new Promise((resolve, reject) => {
            const fail = () => reject(Error("Encoder stopped"));
            child.stdin.once("close", fail);
            child.stdin.once("drain", () => {
              child.stdin.off("close", fail);
              resolve();
            });
          });
      }
      if (i % 15 === 0 || i === total - 1) {
        const elapsed = (performance.now() - start) / 1000;
        console.log(
          i + 1 + "/" + total,
          Math.round((100 * (i + 1)) / total) + "%",
          elapsed.toFixed(1) +
            "s ETA " +
            Math.round((elapsed * (total - i - 1)) / (i + 1)) +
            "s",
        );
      }
    }
    if (seq) encode();
    child.stdin.end();
    if ((await done)[0]) throw Error("FFmpeg failed");
    verify(path.join(tmp, "video.mp4"), c);
    fs.renameSync(path.join(tmp, "video.mp4"), out);
    console.log(
      "Finished",
      ((performance.now() - start) / 1000).toFixed(2),
      "s",
    );
  } finally {
    if (child && child.exitCode === null) child.kill();
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 4 });
  }
}
async function main() {
  if (
    ![
      "doctor",
      "themes",
      "schema",
      "render",
      "poster",
      "gallery",
      "batch",
    ].includes(action)
  )
    throw Error("Unknown command");
  if (action === "themes") return console.log(Object.keys(themes));
  if (action === "schema")
    return fs.writeFileSync(
      path.join(root, "schema.json"),
      JSON.stringify(z.toJSONSchema(schema, { io: "input" }), null, 2),
    );
  const dir = opts["config-dir"] || "examples";
  if (action === "batch" && opts.output)
    throw Error("Set distinct outputs in each batch configuration");
  const jobs = ["gallery", "batch"].includes(action)
    ? fs
        .readdirSync(dir)
        .filter((f) => f.endsWith(".json"))
        .map((f) => config(path.join(dir, f)))
    : [config(opts.config)];
  if (
    action === "batch" &&
    new Set(jobs.map((c) => path.resolve(c.output))).size !== jobs.length
  )
    throw Error("Duplicate batch outputs");
  if (!fs.existsSync(path.join(dist, "index.html")))
    await (await import("vite")).build({ root, logLevel: "error" });
  const [b, p] = await browser();
  try {
    if (action === "doctor") {
      for (const binary of [ff, probe])
        console.log(exec(binary.path, ["-version"]).toString().split("\n")[0]);
      return;
    }
    for (const c of jobs) await render(p, c);
  } finally {
    await b.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
