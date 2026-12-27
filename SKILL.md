---
name: merry-tree
description: Generate and verify local 3D Christmas tree MP4 greetings or posters, including romantic, photo and music editions. Use for 圣诞树视频、粉色圣诞树、圣诞表白、照片圣诞树、姓名挂牌、把名字或图片挂在树上 and cinematic Christmas greetings.
---

# MerryTree

Resolve ROOT as the absolute directory containing this SKILL.md. Keep the user's project as the current working directory. Replace ROOT in commands with that path. Use Node 22.18+ and npm. If dependencies are missing, run `npm ci --prefix "ROOT" --omit=dev` once. Run `node "ROOT/cli.mjs" doctor`. Use npm.cmd on Windows when PowerShell blocks npm.ps1. For missing Chromium, install Chrome or run `npx playwright install chromium` from ROOT. Try --software if GPU startup fails.

Map the request to one of these presets. Use golden-dream by default.
- romantic, girlfriend, 浪漫、女朋友、表白 → pink-romance
- gold, 高级、金色、奢华 → golden-dream
- icy, 蓝色、雪花、冰雪 → frozen-crystal
- traditional, 传统、温馨、礼物 → classic-christmas
- space, 星空、银河、宇宙 → galaxy-tree
- neon, 赛博、科技、霓虹 → cyber-christmas

Create a UTF-8 JSON file under the user's output directory. Choose an unused output basename. See schema.json for options and examples/ for presets. Paths resolve from the user's working directory. Omitted options use 15 s, 1080 × 1920, 30 fps, CRF 18, silent audio and bilingual greetings. Match language to request and preserve quoted text. Do not ask for optional details.

```json
{"theme":"pink-romance","text":{"title":"Merry Christmas","subtitle":"愿每一个冬天都有你"},"output":"output/wish.mp4"}
```

## Personalized ornaments

For “把小满和阿宁的名字挂在树上” set the top-level name to "小满，阿宁". Use up to four names separated by commas or 、, each up to 20 characters. Keep a joint inscription such as "Ada & Leo" on one plaque if requested. Use text.signature only for a sign-off. When the user asks for personalized ornaments without supplying any, ask once for names, local photos or both. Otherwise proceed with whichever they supplied.

For attached photos use only the selected accessible local paths in photos.files, preserving order. Set photos.enabled true. For a selected folder use photos.directory with files omitted. Accept 1–8 JPG, PNG or WebP files totaling up to 96 MB. Never include neighboring files unless the folder was requested. If attachments are unavailable ask for local paths. Leave photos.focus false for hanging frames. Set true only for a requested close-up slideshow and allow roughly four seconds per image. Check that names and photos remain legible in the poster.

```json
{"name":"小满，阿宁","photos":{"enabled":true,"files":["input/photos/01.jpg","input/photos/02.png"],"focus":false},"output":"output/ornaments.mp4"}
```

Set audio.enabled true for original bells or add audio.file for a supplied WAV/MP3/M4A/AAC. Keep personal files local and outside version control.

Run `node "ROOT/cli.mjs" render --config "output/wish.json"`. For a still replace render with poster. On memory pressure try --quality draft --resolution 540 for a diagnostic, then retry requested settings. Use --sequence for pipe errors. For bad input fix the named field or identify the unreadable file. Never pass untrusted text as shell syntax.

Require successful exit and the ffprobe stream summary plus Finished for video. Check H.264, expected dimensions, duration, fps, frame count and AAC when requested. Inspect the companion JPEG for clipping and missing glyphs. Return absolute MP4 and JPEG links, actual settings and any limitations. Do not claim a successful film from a poster alone.
