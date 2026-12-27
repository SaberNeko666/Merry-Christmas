import fs from "node:fs";
import path from "node:path";
export function photos(c) {
  if (!c.photos.enabled) return [];
  const dir = c.photos.directory,
    files = c.photos.files?.length
      ? c.photos.files.map((f) => path.resolve(f))
      : fs.statSync(dir).isFile()
        ? [path.resolve(dir)]
        : fs
            .readdirSync(dir, { withFileTypes: true })
            .filter((f) => f.isFile() && /\.(jpe?g|png|webp)$/i.test(f.name))
            .map((f) => f.name)
            .sort();
  if (!files.length || files.length > 8) throw Error("Choose 1–8 images");
  let bytes = 0;
  return files.map((name) => {
    const source = path.resolve(dir, name);
    if (!/\.(jpe?g|png|webp)$/i.test(source) || !fs.statSync(source).isFile())
      throw Error("Expected a local JPEG, PNG or WebP image");
    bytes += fs.statSync(source).size;
    if (bytes > 96e6) throw Error("Choose up to 96 MB of photos");
    const type = path
      .extname(name)
      .slice(1)
      .toLowerCase()
      .replace("jpg", "jpeg");
    return (
      "data:image/" +
      type +
      ";base64," +
      fs.readFileSync(source).toString("base64")
    );
  });
}
export function bells() {
  const rate = 44100,
    buffer = Buffer.alloc(rate * 16 * 2),
    notes = [76, 79, 83, 86, 81, 79, 76, 74, 72, 76, 79, 83, 81, 74, 71, 74];
  for (let j = 0; j < 32; j++) {
    for (const [note, gain] of [
      [notes[j % 16] + (j === 30 ? 5 : 0), 0.23],
      [j % 4 === 0 ? [48, 45, 41, 43][(j / 4) % 4] : 0, 0.15],
    ]) {
      if (!note) continue;
      const hz = 440 * 2 ** ((note - 69) / 12);
      for (let i = 0; i < rate * 3; i++) {
        const t = i / rate,
          p = 2 * Math.PI * t * hz,
          k = (((j * rate) / 2 + i) % (rate * 16)) * 2;
        const sample =
          gain *
          Math.min(1, t * 150) *
          Math.exp(-t * (note > 60 ? 2.4 : 1.6)) *
          (Math.sin(p) +
            0.34 * Math.sin(2.003 * p) +
            0.16 * Math.sin(4.02 * p) * Math.exp(-4 * t));
        buffer.writeInt16LE(
          Math.max(
            -32767,
            Math.min(32767, buffer.readInt16LE(k) + Math.round(32767 * sample)),
          ),
          k,
        );
      }
    }
  }
  return buffer;
}
export function soundtrack(c, tmp) {
  const { enabled, file, volume } = c.audio;
  if (!enabled) return [];
  if (file && !/\.(mp3|wav|m4a|aac)$/i.test(file))
    throw Error("Unsupported music");
  const source = file ? path.resolve(file) : path.join(tmp, "bells.raw");
  if (!file) fs.writeFileSync(source, bells());
  const fade = Math.min(1, c.duration / 3);
  return [
    "-stream_loop",
    "-1",
    ...(file
      ? ["-f", path.extname(file).slice(1).toLowerCase().replace("m4a", "mov")]
      : ["-f", "s16le", "-ar", "44100", "-ac", "1"]),
    "-protocol_whitelist",
    "file,pipe",
    "-i",
    source,
    "-map",
    "0:v",
    "-map",
    "1:a:0",
    "-af",
    "volume=" +
      volume +
      ",afade=t=in:d=" +
      fade +
      ",afade=t=out:st=" +
      (c.duration - fade) +
      ":d=" +
      fade,
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-t",
    String(c.duration),
  ];
}
