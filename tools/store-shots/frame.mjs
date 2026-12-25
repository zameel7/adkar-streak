// Frames the captures from the "iOS screenshots" workflow as App Store pictures.
//   node tools/store-shots/frame.mjs <folder with the iphone and ipad captures>
// Writes assets/app-store/{iphone-6.9,ipad-13}/*.png. Needs Google Chrome; set CHROME to use another path.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const shots = process.argv[2];
if (!shots) throw new Error("usage: frame.mjs <folder with the captures>");
const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const root = resolve(import.meta.dirname, "../../assets/app-store");

// Picture size, headline, and the device frame (its screen is `screen` wide), in pixels.
const DEVICES = [
  { from: "iphone", to: "iphone-6.9", w: 1320, h: 2868, font: 112, headTop: 170, top: 560, screen: 1000, bezel: 20, radius: 152 },
  { from: "ipad", to: "ipad-13", w: 2064, h: 2752, font: 128, headTop: 130, top: 500, screen: 1560, bezel: 36, radius: 44 },
];

// Morning pictures are sky blue, evening ones violet: the colours the app itself uses.
const DAY = "linear-gradient(170deg,#0B4A7E 0%,#1976D2 48%,#5FB4F2 100%)";
const NIGHT = "linear-gradient(170deg,#140B33 0%,#34147A 55%,#6D3BC4 100%)";
const PICTURES = [
  ["01-home", "home-light", DAY, "Remember Allah,<br>morning and evening"],
  ["02-morning", "morning-2", DAY, "Read each dhikr<br>with its translation"],
  ["03-evening", "evening-2", NIGHT, "Count repetitions<br>with one tap"],
  ["04-streak", "home-dark", NIGHT, "Keep your streak<br>alive every day"],
  ["05-reminders", "settings-light", DAY, "Reminders at the<br>times you choose"],
];

const page = (d, image, background, title) => `<!doctype html><meta charset="utf-8"><style>
  * { margin: 0; box-sizing: border-box }
  body { width: ${d.w}px; height: ${d.h}px; overflow: hidden; background: ${background}; position: relative;
         font-family: -apple-system, "SF Pro Display", system-ui, sans-serif }
  h1 { position: absolute; top: ${d.headTop}px; width: 100%; text-align: center; color: #fff; font-size: ${d.font}px;
       line-height: 1.12; font-weight: 700; letter-spacing: -0.025em }
  .phone { position: absolute; left: ${(d.w - d.screen) / 2 - d.bezel}px; top: ${d.top}px; width: ${d.screen + 2 * d.bezel}px;
           padding: ${d.bezel}px; border-radius: ${d.radius + d.bezel}px;
           background: #0b0b0f; box-shadow: 0 0 0 4px #50545e, 0 60px 140px rgba(0,0,0,.42) }
  .phone img { display: block; width: 100%; border-radius: ${d.radius}px }
</style><h1>${title}</h1><div class="phone"><img src="data:image/png;base64,${image}"></div>`;

const tmp = mkdtempSync(join(tmpdir(), "store-shots-"));
try {
  for (const d of DEVICES) {
    mkdirSync(join(root, d.to), { recursive: true });
    for (const [name, shot, background, title] of PICTURES) {
      const html = join(tmp, `${d.to}-${name}.html`);
      const image = readFileSync(join(shots, d.from, `${shot}.png`)).toString("base64");
      writeFileSync(html, page(d, image, background, title));
      execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
        `--user-data-dir=${join(tmp, "profile")}`, `--window-size=${d.w},${d.h}`,
        `--screenshot=${join(root, d.to, `${name}.png`)}`, `file://${html}`], { stdio: "ignore", timeout: 60000 });
      console.log(d.to, name);
    }
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
