// Puts sample progress into the app installed on a simulator, for store screenshots.
//   node tools/store-shots/seed.mjs <app data container> <light|dark>
// The app must have been opened once (it creates the database) and be closed now.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [container, theme] = process.argv.slice(2);
const BUNDLE_ID = "com.zameel7.adkarstreak";
const STREAK_DAYS = 23;

const day = (ago) => {
  const d = new Date();
  d.setDate(d.getDate() - ago);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
};

const done = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i, true]));
const dir = join(container, "Library/Application Support", BUNDLE_ID, "RCTAsyncLocalStorage_V1");
const file = join(dir, "manifest.json");
let manifest = {};
try {
  manifest = JSON.parse(readFileSync(file, "utf8"));
} catch {
  mkdirSync(dir, { recursive: true });
}
Object.assign(manifest, {
  onboardingComplete: "true",
  name: "Yusuf",
  theme,
  translations: "true",
  streakData: JSON.stringify({ date: day(0), morning: done(9), evening: {} }),
});
writeFileSync(file, JSON.stringify(manifest));

const rows = Array.from({ length: STREAK_DAYS }, (_, i) => `(1, 1, '${day(i + 1)}')`).join(",");
execFileSync("sqlite3", [
  join(container, "Documents/SQLite/adkar.db"),
  `INSERT INTO adkarStreaks (morning, evening, date) VALUES ${rows}
   ON CONFLICT(date) DO UPDATE SET morning = 1, evening = 1;`,
]);
console.log(`Seeded ${theme}: ${STREAK_DAYS} days up to ${day(1)}`);
