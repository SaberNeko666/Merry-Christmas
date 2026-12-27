# MerryTree AI

[English](README.md) · [简体中文](README.zh-CN.md)

**Hang names and photos on a 3D Christmas tree, then send it as a video greeting.**

[Quick start](#quick-start) · [Six themes](#gallery) · [Install the Codex skill](#agent-installation) · [Full animation](docs/gallery/preview.gif)

<p align="center"><img src="docs/gallery/ornament-demo.gif" width="304" alt="A pink particle tree with two name plaques and two framed photo ornaments"></p>

Pick a theme, write a greeting and add music in the local studio. Export a **15-second vertical MP4** and a JPEG poster by default. Rendering works offline after installation. Your photos stay on your computer. No API key required.

## Personalize your tree

Add up to four names, one to eight photos, or both. Photos hang on the tree by default. Enable photo focus to bring them forward one at a time.

After [setup](#quick-start), try a pink tree with a bell soundtrack and a sample image from the gallery.

```sh
npm run render -- --theme pink-romance --name "Ada,Leo" --photos ./docs/gallery/frozen-crystal.jpg --music bells --output output/ornaments.mp4
```

Separate names with commas, up to 20 characters per name. `--photos` accepts a file or folder. For a custom order, set `photos.enabled=true` and list paths in `photos.files`. `photos.focus` defaults to `false`.

## Gallery

| Golden Dream | Pink Romance | Frozen Crystal |
|---|---|---|
| ![Gold](docs/gallery/golden-dream.jpg) | ![Pink](docs/gallery/pink-romance.jpg) | ![Ice](docs/gallery/frozen-crystal.jpg) |
| Classic Christmas | Galaxy Tree | Cyber Christmas |
| ![Classic](docs/gallery/classic-christmas.jpg) | ![Galaxy](docs/gallery/galaxy-tree.jpg) | ![Cyber](docs/gallery/cyber-christmas.jpg) |

If you enjoyed making your tree, **star this repository** or suggest a theme in [Issues](https://github.com/SsberNeko/Merry-Christmas/issues).

## Quick start

Use Node.js 24 LTS, npm and Chrome or Edge with WebGL 2. Tested on Windows. Other platforms require compatible native codec packages. Run these commands from the extracted source.

```sh
npm ci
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

Three.js renders the particle tree or instanced pine at fixed timestamps. FFmpeg encodes the frames as H.264 video.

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
