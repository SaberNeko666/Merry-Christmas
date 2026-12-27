# MerryTree AI

[English](README.md) · [简体中文](README.zh-CN.md)

Turn a greeting, photos and music into a 3D Christmas tree film on your computer.

![MerryTree AI](docs/gallery/cover.jpg)

Choose glowing particles or an instanced pine. Three.js draws each frame at an explicit timestamp. Export H.264 MP4 and a JPEG poster from the studio, CLI or an agent. No API key required. Rendering works offline after installation.

## Gallery

| Golden Dream | Pink Romance | Frozen Crystal |
|---|---|---|
| ![Gold](docs/gallery/golden-dream.jpg) | ![Pink](docs/gallery/pink-romance.jpg) | ![Ice](docs/gallery/frozen-crystal.jpg) |
| Classic Christmas | Galaxy Tree | Cyber Christmas |
| ![Classic](docs/gallery/classic-christmas.jpg) | ![Galaxy](docs/gallery/galaxy-tree.jpg) | ![Cyber](docs/gallery/cyber-christmas.jpg) |

![15s](docs/gallery/preview.gif)

## Quick start

Use Node.js 24 LTS, npm and Chrome or Edge with WebGL 2. Tested on Windows. Other platforms require compatible native codec packages. Run these commands from the extracted source.

```sh
npm install
npm run doctor
npm run dev
```

Open http://127.0.0.1:5173 and use a second terminal for CLI commands. Use npm.cmd if PowerShell blocks scripts. The default destination is output/christmas.mp4. Matching filenames are replaced.

```sh
npm run render
npm run render -- --config examples/pink-romance.json
npm run render -- --theme golden-dream --duration 15 --fps 30 --music bells
npm run render -- --theme pink-romance --ratio 9:16 --quality high
npm run render -- --photos ./input/photos --music ./input/music/song.mp3
npm run poster -- --theme galaxy-tree
npm run batch -- --config-dir examples --duration 3 --resolution 540
npm run themes
npm run gallery
npm test
npm run build
npm run package-skill
```

## Agent installation

Build merry-tree.zip with npm run package-skill. Back up any previous installation. In PowerShell install to the Codex user directory.

```powershell
Expand-Archive ./merry-tree.zip -DestinationPath "$HOME/.agents/skills"
npm.cmd ci --prefix "$HOME/.agents/skills/merry-tree" --omit=dev
```

Start a new session and try “$merry-tree Create a 15-second pink Christmas greeting for my girlfriend.” For repository scope use .agents/skills. Other hosts are untested. [Codex](https://learn.chatgpt.com/docs/build-skills) · [Agent Skills](https://agentskills.io/specification)

## Configuration and media

Save as private/wish.json and run npm run render -- --config private/wish.json. Relative paths use the calling directory.

```json
{
  "theme": "pink-romance",
  "seed": 42,
  "duration": 15,
  "particles": { "count": 45000, "glow": 1.2 },
  "text": { "title": "Merry Christmas", "subtitle": "愿每一个冬天都有你" },
  "audio": { "enabled": true, "volume": 0.35 },
  "output": "output/wish.mp4"
}
```

- Match a theme to its filename in [examples](examples). See [schema.json](schema.json) for fields. Defaults are 1080×1920 at 30 fps, 15 seconds, CRF 18.
- --ratio accepts 9:16, 16:9, 1:1 and 4:5. --resolution sets the short side to e.g. 540, 720, 1080 or 2160. Frame rates are 24, 30 and 60. Explicit count overrides draft, standard, high or ultra particle budgets.
- beats sets four cuts on a normalized 15-second clock. loop oscillates through the showcase. burst disperses particles and fadeOut fades to black. Set text.font to a local font family and check unusual glyphs in the poster.
- Place 1–8 JPG, PNG or WebP files in a folder. Names sort lexically. Allow at least four seconds of total runtime per photo. Set photos.style to gold or polaroid. Reselect local media after importing a studio config.
- Silent by default. Use --music bells for the synthesized score or pass MP3, AAC, M4A or WAV. audio.volume controls gain. FFmpeg loops, trims and fades audio.

## Troubleshooting and roadmap

If Chrome is missing run npx playwright install chromium. Try --quality draft --resolution 540 on limited hardware, --software for GPU trouble or --sequence with free disk space for pipe errors. Rebuild frontend changes with npm run build. Planned work includes cross-platform verification, photo pagination and shot controls.

[MIT](LICENSE) · [Asset licenses](THIRD_PARTY_NOTICES.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Release](RELEASE.md)


## Hanging ornaments
Try `npm run render -- --name "Ada,Leo" --photos ./input/photos`. Either option works alone. Use up to four comma-separated names of 20 characters each. Pass a single photo or folder, or set photos.enabled and supply photos.files as an ordered list of local paths. Photos stay on the tree unless photos.focus is true.
