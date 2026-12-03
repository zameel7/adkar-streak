import AsyncStorage from "@react-native-async-storage/async-storage";
import type { SQLiteDatabase } from "expo-sqlite";

import EveningAdkar from "@/assets/adkars/evening.json";
import MorningAdkar from "@/assets/adkars/morning.json";
import { localDateString } from "@/lib/date";
import { hijriDateLabel } from "@/lib/greeting";
import { ADKAR_TOTALS, computeStreak, countRead, getTodayProgress, type StreakRow } from "@/lib/streak";
import { isWidgetModuleAvailable, setWidgetSnapshot } from "@/modules/adkar-widget";

/**
 * What the Android home screen widgets draw. Written to SharedPreferences by
 * the native module; the widgets re-derive "today" themselves, so a snapshot
 * left over from yesterday still renders correctly (see AdkarWidgetState.kt).
 */
export type WidgetSnapshot = {
    v: 1;
    /** Local date the snapshot was taken, YYYY-MM-DD. */
    date: string;
    /** Last 8 local days: "MD" flags, e.g. "10" = morning done, evening not. */
    days: Record<string, string>;
    morningRead: number;
    eveningRead: number;
    morningTotal: number;
    eveningTotal: number;
    /** Streak as of `date` (today may be partial). */
    streak: number;
    /** Reminder times as minutes after local midnight. */
    morningMinutes: number;
    eveningMinutes: number;
    theme: "light" | "dark";
    hijri: string;
    dhikr: { ar: string; tr: string; n: number }[];
};

// Same defaults as lib/notifications.ts.
const DEFAULT_MORNING = 5 * 60 + 30;
const DEFAULT_EVENING = 16 * 60 + 30;

function minutesOf(stored: string | null, fallback: number): number {
    if (!stored) return fallback;
    const d = new Date(stored);
    return Number.isNaN(d.getTime()) ? fallback : d.getHours() * 60 + d.getMinutes();
}

type AdkarEntry = { adkar?: string[]; translation?: string[]; repeatCount?: number };

/** Short single-line adkar from both collections, de-duplicated, for the dhikr widget. */
function shortDhikr(): WidgetSnapshot["dhikr"] {
    const seen = new Set<string>();
    const out: WidgetSnapshot["dhikr"] = [];
    for (const set of [MorningAdkar, EveningAdkar] as Record<string, AdkarEntry>[]) {
        for (const item of Object.values(set)) {
            const ar = item.adkar?.length === 1 ? item.adkar[0].trim() : "";
            const tr = item.translation?.length === 1 ? item.translation[0].trim() : "";
            if (!ar || !tr || ar.length > 110 || tr.length > 110 || seen.has(ar)) continue;
            seen.add(ar);
            out.push({ ar, tr, n: item.repeatCount ?? 1 });
        }
    }
    return out;
}

const DHIKR = shortDhikr();

export async function buildWidgetSnapshot(
    db: SQLiteDatabase,
    overrides: { theme?: "light" | "dark" } = {}
): Promise<WidgetSnapshot> {
    const now = new Date();
    const today = localDateString(now);
    const since = new Date(now);
    since.setDate(since.getDate() - 400);

    const rows = await db.getAllAsync<StreakRow>(
        "SELECT date, morning, evening FROM adkarStreaks WHERE date >= ? ORDER BY date DESC",
        [localDateString(since)]
    );
    const byDate = new Map(rows.map((r) => [r.date, r]));
    const days: Record<string, string> = {};
    for (let i = 0; i < 8; i++) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const key = localDateString(d);
        const r = byDate.get(key);
        days[key] = `${r?.morning ? 1 : 0}${r?.evening ? 1 : 0}`;
    }

    const progress = await getTodayProgress();
    const [morningTime, eveningTime, storedTheme] = await Promise.all([
        AsyncStorage.getItem("morningTime"),
        AsyncStorage.getItem("eveningTime"),
        AsyncStorage.getItem("theme"),
    ]);

    return {
        v: 1,
        date: today,
        days,
        morningRead: countRead(progress, "morning"),
        eveningRead: countRead(progress, "evening"),
        morningTotal: ADKAR_TOTALS.morning,
        eveningTotal: ADKAR_TOTALS.evening,
        streak: computeStreak(rows, now),
        morningMinutes: minutesOf(morningTime, DEFAULT_MORNING),
        eveningMinutes: minutesOf(eveningTime, DEFAULT_EVENING),
        theme: overrides.theme ?? (storedTheme === "dark" ? "dark" : "light"),
        hijri: hijriDateLabel(),
        dhikr: DHIKR,
    };
}

let queue: Promise<unknown> = Promise.resolve();
// The app theme can follow the system without being saved to AsyncStorage,
// so remember what ThemeContext last reported (via WidgetSync).
let knownTheme: "light" | "dark" | undefined;

/**
 * Push a fresh snapshot to the home screen widgets. Never throws; no-op where
 * the native module doesn't exist (web, iOS, Expo Go, tests). Calls are
 * serialized so an older snapshot can't overwrite a newer one.
 */
export function refreshWidgets(
    db: SQLiteDatabase,
    overrides: { theme?: "light" | "dark" } = {}
): Promise<void> {
    if (!isWidgetModuleAvailable) return Promise.resolve();
    if (overrides.theme) knownTheme = overrides.theme;
    const theme = overrides.theme ?? knownTheme;
    const run = queue.then(async () => {
        try {
            const snapshot = await buildWidgetSnapshot(db, { theme });
            setWidgetSnapshot(JSON.stringify(snapshot));
        } catch (e) {
            console.warn("Widget refresh skipped:", e);
        }
    });
    queue = run;
    return run;
}
