# MerryTree AI

[English](README.md) · [简体中文](README.zh-CN.md)

**把你们的名字和照片挂上 3D 圣诞树，做成一段可以送给朋友的短片。**

[快速开始](#快速开始) · [六款主题](#主题画廊) · [安装 Codex 技能](#安装-agent-技能) · [完整动画](docs/gallery/preview.gif)

<p align="center"><img src="docs/gallery/ornament-demo.gif" width="304" alt="粉色粒子圣诞树上挂着小满和阿宁的姓名牌与两张照片"></p>

在本地编辑器里选一个主题，写下祝福，配上喜欢的音乐。默认导出 **15 秒竖屏 MP4** 和一张 JPEG 封面。安装后可离线渲染，照片无需上传，也无需 API Key。

## 挂上姓名和照片

在「树上姓名」输入最多 4 个名字，在「照片」选择 1–8 张图片。两项都可以单独使用。照片默认挂在树上，开启「照片特写」后会轮流放大。

完成[安装](#快速开始)后，可直接用仓库里的一张主题图试做一段带钟琴配乐的短片。

```sh
npm run render -- --theme pink-romance --name "小满,阿宁" --photos ./docs/gallery/frozen-crystal.jpg --music bells --output output/ornaments.mp4
```

每个名字最多 20 字，用逗号或顿号分隔。`--photos` 接受单张图片或目录。要指定顺序，在配置中设置 `photos.enabled=true` 和 `photos.files` 路径数组。`photos.focus` 默认为 `false`。

## 主题画廊

| Golden Dream | Pink Romance | Frozen Crystal |
|---|---|---|
| ![Gold](docs/gallery/golden-dream.jpg) | ![Pink](docs/gallery/pink-romance.jpg) | ![Ice](docs/gallery/frozen-crystal.jpg) |
| Classic Christmas | Galaxy Tree | Cyber Christmas |
| ![Classic](docs/gallery/classic-christmas.jpg) | ![Galaxy](docs/gallery/galaxy-tree.jpg) | ![Cyber](docs/gallery/cyber-christmas.jpg) |

喜欢这个项目？欢迎点 **Star** 收藏，或在 [Issues](https://github.com/SsberNeko/Merry-Christmas/issues) 分享你想看到的主题。

## 快速开始

推荐 Node.js 24 LTS、npm 和带 WebGL 2 的 Chrome 或 Edge。Windows 已实测。macOS 和 Linux 需要对应架构的编码器。解压源码后在根目录执行以下命令。

```sh
npm ci
npm run doctor
npm run dev
```

打开 http://127.0.0.1:5173 。如果 PowerShell 禁用脚本，请使用 npm.cmd。在另一个终端使用下列命令。默认写入 output/christmas.mp4，同名文件会被覆盖。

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

## 安装 Agent 技能

运行 npm run package-skill 生成 ZIP。以下命令安装到 Codex 用户目录。若已有同名技能请先备份。

```powershell
Expand-Archive ./merry-tree.zip -DestinationPath "$HOME/.agents/skills"
npm.cmd ci --prefix "$HOME/.agents/skills/merry-tree" --omit=dev
```

在新会话输入「$merry-tree 帮我做一个 15 秒粉色圣诞表白视频」。也可安装到仓库的 .agents/skills 目录。其他宿主未验证。 [Codex](https://learn.chatgpt.com/docs/build-skills) · [Agent Skills](https://agentskills.io/specification)

## 配置与素材

Three.js 以固定时间步渲染粒子树或实体松树，FFmpeg 将画面编码为 H.264 视频。

把下面的 JSON 存为 private/wish.json，执行 npm run render -- --config private/wish.json。路径相对于调用目录。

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

- 主题名与 [examples](examples) 文件名一致。完整字段见 [schema.json](schema.json)。默认 1080×1920、30 fps、15 秒、CRF 18。
- --ratio 支持 9:16、16:9、1:1、4:5。--resolution 指短边，可用 540、720、1080、2160。帧率支持 24、30、60。quality 可选 draft、standard、high、ultra，显式 count 优先。
- beats 是 15 秒基准上的四个分界点，随时长缩放。loop 往复播放展示段，burst 控制尾声爆散，fadeOut 控制淡黑。text.font 选择本地字体。生僻字需检查封面。
- 照片目录放入 1–8 张 JPG、PNG 或 WebP，按文件名排序。建议每张分配至少 4 秒总片长。photos.style 可选 gold 或 polaroid。编辑器导入配置后需重新选择本地素材。
- 默认静音。--music bells 合成钟琴，或指定 MP3、AAC、M4A、WAV。audio.volume 调整音量，编码时自动循环、裁切、淡入淡出。

## 常见问题与路线图

找不到浏览器时运行 npx playwright install chromium。显存不足时先用 --quality draft --resolution 540，GPU 启动异常试 --software，管道失败试 --sequence 并预留磁盘。修改前端后运行 npm run build。后续计划增加多平台实测、长照片集分页和更细的镜头编辑。

[MIT](LICENSE) · [素材与第三方授权](THIRD_PARTY_NOTICES.md) · [贡献](CONTRIBUTING.md) · [Security](SECURITY.md) · [Release](RELEASE.md)
