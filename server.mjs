import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { schema } from "./src/config.ts";
const root = import.meta.dirname,
  host = "127.0.0.1:5173";
let busy = false;
http
  .createServer(async (req, res) => {
    function error(code, msg) {
      res.statusCode = code;
      res.end(msg);
    }
    if (req.headers.host !== host) return error(403, "Host");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
    );
    if (req.method === "GET") {
      const u = req.url === "/" ? "/index.html" : req.url;
      if (
        !/^\/(index\.html|assets\/[\w.-]+\.(css|js|woff2)|docs\/gallery\/[a-z-]+\.jpg)$/.test(
          u,
        )
      )
        return error(404, "Missing");
      const f = path.join(root, u.startsWith("/docs/") ? "" : "dist", u);
      if (!fs.existsSync(f)) return error(404, "Missing");
      res.setHeader(
        "Content-Type",
        {
          ".js": "text/javascript",
          ".css": "text/css",
          ".woff2": "font/woff2",
          ".html": "text/html; charset=utf-8",
          ".jpg": "image/jpeg",
        }[path.extname(f)],
      );
      return fs.createReadStream(f).pipe(res);
    }
    if (
      req.method !== "POST" ||
      req.url !== "/render" ||
      req.headers.origin !== "http://" + host ||
      req.headers["x-merry"] !== "1"
    )
      return error(403, "Origin");
    if (busy || !(Number(req.headers["content-length"]) <= 96e6))
      return error(429, "Busy or over 96 MB");
    busy = true;
    let temp;
    try {
      const data = await new Request("http://" + host, {
        method: "POST",
        body: req,
        duplex: "half",
        headers: req.headers,
      }).formData();
      const c = schema.parse(JSON.parse(data.get("config")));
      const output = path.join(root, "output");
      fs.mkdirSync(output, { recursive: true });
      if (
        fs.realpathSync(output) !==
        fs.realpathSync(root) + path.sep + "output"
      )
        throw Error("Unsafe output");
      temp = fs.mkdtempSync(path.join(output, "studio-"));
      c.output = temp + ".mp4";
      const pics = data.getAll("photos"),
        music = data.get("music");
      if (pics.length > 8) throw Error("Max 8 photos");
      c.photos.enabled = !!pics.length;
      c.photos.directory = temp;
      c.photos.files = [];
      c.audio.file = "";
      async function save(file, name, isMusic) {
        const buf = Buffer.from(await file.arrayBuffer()),
          ext = path.extname(file.name).toLowerCase();
        const sig = buf.toString("ascii", 0, 4);
        const valid = {
          ".jpg": buf[0] === 255 && buf[1] === 216,
          ".jpeg": buf[0] === 255 && buf[1] === 216,
          ".png": buf.readUInt32BE() === 0x89504e47,
          ".webp": sig === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP",
          ".wav": sig === "RIFF" && buf.toString("ascii", 8, 12) === "WAVE",
          ".mp3": sig.startsWith("ID3") || buf[0] === 255,
          ".m4a": buf.toString("ascii", 4, 8) === "ftyp",
          ".aac": buf[0] === 255,
        };
        if (
          !valid[ext] ||
          isMusic !== [".mp3", ".m4a", ".wav", ".aac"].includes(ext)
        )
          throw Error("Invalid media");
        const dest = path.join(temp, name + ext);
        fs.writeFileSync(dest, buf);
        return dest;
      }
      for (const [i, file] of pics.entries())
        await save(file, String(i), false);
      if (music) c.audio.file = await save(music, "song", true);
      const file = path.join(temp, "job.json");
      fs.writeFileSync(file, JSON.stringify(c));
      const child = spawn(
        process.execPath,
        [path.join(root, "cli.mjs"), "render", "--config", file],
        { stdio: ["ignore", "pipe", "pipe"] },
      );
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      child.stdout.on("data", (d) => res.write(d));
      child.stderr.on("data", (d) => res.write(d));
      res.on("close", () => {
        if (!res.writableEnded) child.kill();
      });
      const [code] = await once(child, "close");
      res.end(code ? "Export failed" : "✓ " + c.output);
    } catch (e) {
      error(400, e.message);
    } finally {
      busy = false;
      if (temp)
        fs.rmSync(temp, { force: true, recursive: true, maxRetries: 3 });
    }
  })
  .listen(5173, "127.0.0.1", () => console.log("http://" + host));
