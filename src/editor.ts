import { schema, themes, type Config } from "./config.ts";
import "./style.css";
export function studio(canvas: HTMLCanvasElement, draw: (f: number) => void) {
  let c = schema.parse({}),
    time = 11,
    playing = false,
    urls: string[] = [],
    pics: File[] = [],
    music: File | undefined,
    ready = false,
    version = 0;
  const $ = (id: string) => document.getElementById(id) as HTMLInputElement;
  const names = Object.keys(themes) as (keyof typeof themes)[];
  document.body.innerHTML = `<header><strong>✦　MerryTree</strong><small>FILM STUDIO</small><span></span><button id="random">✧ 随机</button><button id="reset">重置</button><button id="load">导入</button><input hidden type=file accept=".json" id=json><button id=save>保存配置</button></header>
<main><aside><h3>01　场景主题</h3><section>${names.map((n, i) => '<button id="' + n + '"><img src="/docs/gallery/' + n + '.jpg">' + ["金色梦境", "粉色浪漫", "冰晶之夜", "经典圣诞", "星河圣诞", "赛博圣诞"][i] + "</button>").join("")}</section>
<h3>02　树体与光效</h3><div id=scene></div></aside>
<article><nav><select id=ratio><option>9:16</option><option>16:9</option><option>1:1</option><option>4:5</option></select><button id=full>⛶ 全屏</button><button id=still>截取画面</button></nav><div id=stage></div>
<footer><button id=play>▶</button><input id=seek type=range min=0 max=1 step=.001><output id=clock></output></footer></article>
<aside><h3>03　祝福文字</h3><div id=words></div><h3>04　本地素材</h3><label>照片<input type=file id=pics multiple accept=".jpg,.jpeg,.png,.webp"></label><label>配乐<input id=song type=file accept=".mp3,.wav,.aac,.m4a"></label><div id=sound></div><h3>05　视频输出</h3><div id=video></div><button id=render>导出 MP4　↗</button><p id=log></p></aside></main>`;
  $("stage").append(canvas);
  function log(v: string) {
    $("log").textContent = v;
  }
  async function refresh() {
    const key = ++version;
    try {
      const raw = schema.parse(c),
        k = Math.min(1, 800 / Math.max(c.width, c.height));
      ready = false;
      await (window as any).setup(
        {
          ...raw,
          width: Math.max(180, 2 * Math.round((c.width * k) / 2)),
          height: Math.max(180, 2 * Math.round((c.height * k) / 2)),
        },
        urls,
      );
      if (key !== version) return;
      ready = true;
      paint();
    } catch (e) {
      log(String(e));
    }
  }
  function paint() {
    if (ready) draw(time * c.fps);
    $("seek").value = String(time / c.duration);
    $("clock").textContent = time.toFixed(2) + " / " + c.duration + " s";
  }
  function controls(id: string, fields: [string, string, any, string[]?][]) {
    const parent = $(id);
    parent.replaceChildren();
    for (const [title, key, obj, list] of fields) {
      const label = document.createElement("label"),
        input = document.createElement(
          list ? "select" : "input",
        ) as HTMLInputElement;
      label.textContent = title;
      if (list) for (const v of list) input.append(new Option(v, v));
      else
        input.type =
          typeof obj[key] === "boolean"
            ? "checkbox"
            : typeof obj[key] === "number"
              ? "number"
              : key === "color"
                ? "color"
                : "text";
      input.value = String(obj[key]);
      input.checked = !!obj[key];
      input.oninput = () => {
        if (key === "quality")
          c.particles.count = (
            {
              draft: 10000,
              standard: 23000,
              high: 45000,
              ultra: 90000,
            } as Record<string, number>
          )[input.value];
        obj[key] =
          input.type === "checkbox"
            ? input.checked
            : typeof obj[key] === "number"
              ? +input.value
              : input.value;
        time = Math.min(time, c.duration);
        if (key === "quality") install();
        else refresh();
      };
      label.append(input);
      parent.append(label);
    }
  }
  function install() {
    for (const n of names) {
      $(n).className = n === c.theme ? "on" : "";
      $(n).onclick = () => {
        c.theme = n;
        delete c.treeMode;
        delete c.particles.color;
        delete c.effects.hearts;
        install();
      };
    }
    c.treeMode ??= c.theme === "classic-christmas" ? "solid" : "particles";
    const p = c.particles,
      e = c.effects,
      l = c.text;
    p.count ??= { draft: 10000, standard: 23000, high: 45000, ultra: 90000 }[
      c.quality
    ];
    p.color ??= themes[c.theme][1];
    e.hearts ??= c.theme === "pink-romance";
    controls("scene", [
      ["树体", "treeMode", c, ["particles", "solid"]],
      ["粒子", "count", p],
      ["主色", "color", p],
      ["亮度", "glow", p],
      ["光带", "spiral", p],
      ["飘雪", "snow", e],
      ["柔光", "bloom", e],
      ["爱心", "hearts", e],
      ["环绕", "orbit", c.camera],
    ]);
    controls("words", [
      ["树上姓名", "name", c],
      ["照片特写", "focus", c.photos],
      ["标题", "title", l],
      ["副标题", "subtitle", l],
      ["收件人", "recipient", l],
      ["署名", "signature", l],
      ["日期", "date", l],
      ["颜色", "color", l],
      ["逐字", "typewriter", l],
    ]);
    controls("sound", [
      ["配乐 / 内置钟琴", "enabled", c.audio],
      ["音量", "volume", c.audio],
    ]);
    controls("video", [
      ["时长 (s)", "duration", c],
      ["帧率", "fps", c, ["24", "30", "60"]],
      ["画质", "quality", c, ["draft", "standard", "high", "ultra"]],
      ["宽", "width", c],
      ["高", "height", c],
      ["CRF", "crf", c],
    ]);
    $("ratio").value =
      ["9:16", "16:9", "1:1", "4:5"].find((v) => {
        const [x, y] = v.split(":").map(Number);
        return x * c.height === y * c.width;
      }) || "";
    time = Math.min(time, c.duration);
    refresh();
  }
  $("ratio").onchange = () => {
    const [x, y] = $("ratio").value.split(":").map(Number);
    c.width = (1080 * x) / Math.min(x, y);
    c.height = (1080 * y) / Math.min(x, y);
    install();
  };
  $("full").onclick = () => $("stage").requestFullscreen();
  $("play").onclick = () => {
    $("play").textContent = (playing = !playing) ? "Ⅱ" : "▶";
  };
  $("seek").oninput = () => {
    time = +$("seek").value * c.duration;
    paint();
  };
  $("random").onclick = () => {
    c.seed = crypto.getRandomValues(new Uint32Array(1))[0];
    $(names[c.seed % 6]).click();
  };
  function clear() {
    urls.forEach((u) => URL.revokeObjectURL(u));
    pics = [];
    urls = [];
    music = undefined;
    $("pics").value = $("song").value = "";
  }
  $("reset").onclick = () => {
    clear();
    c = schema.parse({});
    time = 11;
    install();
  };
  $("pics").onchange = () => {
    urls.forEach((u) => URL.revokeObjectURL(u));
    pics = Array.from($("pics").files || []).slice(0, 8);
    urls = pics.map((f) => URL.createObjectURL(f));
    c.photos.enabled = !!pics.length;
    c.photos.files = [];
    refresh();
  };
  $("song").onchange = () => {
    music = $("song").files?.[0];
    c.audio.enabled = !!music;
    install();
  };
  function download(url: string, name: string) {
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
  }
  $("still").onclick = () => download(canvas.toDataURL(), "merry.png");
  $("save").onclick = () =>
    download(
      "data:application/json;charset=utf-8," +
        encodeURIComponent(JSON.stringify(c, null, 2)),
      "tree.json",
    );
  $("load").onclick = () => $("json").click();
  $("json").onchange = async () => {
    try {
      c = schema.parse(JSON.parse(await $("json").files![0].text()));
      clear();
      install();
      log("本地素材请重新选择");
    } catch (e) {
      log(String(e));
    }
  };
  $("render").onclick = async () => {
    $("render").disabled = true;
    try {
      if (
        (c.photos.enabled && !pics.length) ||
        (c.audio.enabled && c.audio.file && !music)
      )
        throw Error("请重新选择本地素材");
      const fd = new FormData();
      fd.set("config", JSON.stringify(schema.parse(c)));
      for (const f of pics) fd.append("photos", f);
      if (music) fd.set("music", music);
      log("准备渲染…");
      const r = await fetch("/render", {
          method: "POST",
          body: fd,
          headers: { "X-Merry": "1" },
        }),
        reader = r.body!.pipeThrough(new TextDecoderStream()).getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        log(value.trim());
      }
    } catch (e) {
      log(String(e));
    } finally {
      $("render").disabled = false;
    }
  };
  let last = performance.now();
  function tick(now: number) {
    if (playing && ready) {
      time = (time + (now - last) / 1000) % c.duration;
      paint();
    }
    last = now;
    requestAnimationFrame(tick);
  }
  install();
  requestAnimationFrame(tick);
}
