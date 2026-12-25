// Draws the App Store header (3840 x 1646) and search results picture (3840 x 2560): night turning into morning.
//   node tools/store-shots/header.mjs
// Uses the phone captures in assets/app-store/screens. Needs Google Chrome; set CHROME to use another path.
// Apple crops both differently per device, so whatever matters sits in the centre.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");
const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const data = (path) => `data:image/png;base64,${readFileSync(join(root, path)).toString("base64")}`;

let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const scene = (w, h) => {
  const stars = Array.from({ length: 150 }, () => {
    const x = random() ** 1.5 * w * 0.62;
    const o = (1 - x / (w * 0.62)) * (0.35 + random() * 0.65);
    return `<circle cx="${x}" cy="${random() * h * 0.7}" r="${2 + random() * 5}" fill="#fff" opacity="${o}"/>`;
  }).join("");
  const hill = (base, height, color, phase) => {
    let d = `M0 ${h} `;
    for (let x = 0; x <= w; x += 40) {
      const y = Math.sin(x / 520 + phase) * 0.5 + Math.sin(x / 233 + phase * 2) * 0.22 + Math.sin(x / 1100 + phase) * 0.6;
      d += `L${x} ${h * base - y * h * height} `;
    }
    return `<path d="${d}L${w} ${h}Z" fill="${color}"/>`;
  };
  const m = h * 0.1;
  return `<svg width="${w}" height="${h}" style="position:absolute;inset:0"><defs>
    <linearGradient id="sky"><stop offset="0" stop-color="#130A30"/><stop offset=".3" stop-color="#34147A"/>
      <stop offset=".55" stop-color="#2A4FB8"/><stop offset=".78" stop-color="#1E8BE0"/><stop offset="1" stop-color="#7CC8F8"/></linearGradient>
    <radialGradient id="sun"><stop offset="0" stop-color="#FFF6D6"/><stop offset=".16" stop-color="#FFE7A3"/>
      <stop offset=".2" stop-color="#FFD98A" stop-opacity=".5"/><stop offset="1" stop-color="#FFD98A" stop-opacity="0"/></radialGradient>
    <mask id="moon"><circle r="${m}" fill="#fff"/><circle cx="${m * 0.45}" cy="${-m * 0.22}" r="${m * 0.86}" fill="#000"/></mask></defs>
    <rect width="${w}" height="${h}" fill="url(#sky)"/>${stars}
    <g transform="translate(${w * 0.2} ${h * 0.27})"><circle r="${m}" fill="#F3EDFF" mask="url(#moon)"/></g>
    <circle cx="${w * 0.81}" cy="${h * 0.36}" r="${h * 0.42}" fill="url(#sun)"/>
    ${hill(0.8, 0.07, "rgba(20,16,70,.35)", 1)}${hill(0.88, 0.06, "rgba(16,14,60,.5)", 3.1)}${hill(0.95, 0.05, "rgba(12,10,46,.75)", 5)}</svg>`;
};

const phone = (shot, style) => `<div class="phone" style="${style}"><img src="${data(`assets/app-store/screens/${shot}.png`)}"></div>`;
const LOGO = data("assets/images/icon-dark.png");
const PICTURES = {
  header: [3840, 1646, `<img src="${LOGO}" style="position:absolute;height:1050px;left:50%;top:44%;transform:translate(-50%,-50%);filter:drop-shadow(0 20px 60px rgba(10,6,40,.45))">`],
  search: [3840, 2560, `<h1>Remember Allah,<br>morning and evening</h1>
    ${phone("evening-2", "left:980px;top:1010px;width:760px;transform:rotate(-7deg)")}
    ${phone("morning-2", "left:2100px;top:1010px;width:760px;transform:rotate(7deg)")}
    ${phone("home-light", "left:1490px;top:860px;width:860px")}`],
};

const tmp = mkdtempSync(join(tmpdir(), "store-header-"));
try {
  for (const [name, [w, h, art]] of Object.entries(PICTURES)) {
    const html = join(tmp, `${name}.html`);
    writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>
      * { margin: 0; box-sizing: border-box } body { width: ${w}px; height: ${h}px; overflow: hidden; position: relative;
        font-family: -apple-system, "SF Pro Display", system-ui, sans-serif }
      h1 { position: absolute; top: 300px; width: 100%; text-align: center; color: #fff; font-size: 210px; line-height: 1.1;
        letter-spacing: -.025em; text-shadow: 0 10px 50px rgba(10,6,40,.4) }
      .phone { position: absolute; padding: 18px; border-radius: 130px; background: #0b0b0f;
        box-shadow: 0 0 0 4px #50545e, 0 50px 130px rgba(5,3,30,.55) }
      .phone img { display: block; width: 100%; border-radius: 114px }</style>${scene(w, h)}${art}`);
    execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
      `--user-data-dir=${join(tmp, "profile")}`, `--window-size=${w},${h}`,
      `--screenshot=${join(root, `assets/app-store/${name}.png`)}`, `file://${html}`], { stdio: "ignore", timeout: 60000 });
    console.log(name);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
