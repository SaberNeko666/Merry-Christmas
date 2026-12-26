import fs from "node:fs";
import { zipSync } from "fflate";
import { themes } from "./src/config.ts";
const entries = {};
for (const name of [
  "SKILL.md",
  "agents/openai.yaml",
  "package.json",
  "package-lock.json",
  "cli.mjs",
  "media.mjs",
  "schema.json",
  "LICENSE",
  "THIRD_PARTY_NOTICES.md",
  "src/config.ts",
  ...Object.keys(themes).map((f) => "examples/" + f + ".json"),
  ...fs.readdirSync("dist", { recursive: true }).map((f) => "dist/" + f),
]) {
  if (fs.statSync(name).isDirectory()) continue;
  if (name === "package.json") {
    const pkg = JSON.parse(fs.readFileSync(name));
    pkg.scripts = Object.fromEntries(
      Object.entries(pkg.scripts).filter(([k]) =>
        ["doctor", "themes", "poster", "render", "batch", "schema"].includes(k),
      ),
    );
    entries["merry-tree/package.json"] = Buffer.from(
      JSON.stringify(pkg, null, 2),
    );
    continue;
  }
  entries["merry-tree/" + name.replaceAll("\\", "/")] = fs.readFileSync(name);
}
fs.writeFileSync("merry-tree.zip", zipSync(entries, { level: 5 }));
