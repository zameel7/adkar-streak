import { computeStreak } from "@/lib/streak";
import { localDateString } from "@/lib/date";

const NOW = new Date(2026, 11, 3, 20, 0); // 3 Dec 2026, 8pm local

function day(offset: number) {
    const d = new Date(NOW);
    d.setDate(d.getDate() - offset);
    return localDateString(d);
}

describe("computeStreak", () => {
    it("is 0 with no history", () => {
        expect(computeStreak([], NOW)).toBe(0);
    });

    it("counts complete days back from yesterday while today is partial", () => {
        const rows = [
            { date: day(0), morning: 1, evening: 0 },
            { date: day(1), morning: 1, evening: 1 },
            { date: day(2), morning: 1, evening: 1 },
            { date: day(3), morning: 1, evening: 0 },
            { date: day(4), morning: 1, evening: 1 },
        ];
        expect(computeStreak(rows, NOW)).toBe(2);
    });

    it("includes today once both periods are done", () => {
        const rows = [
            { date: day(0), morning: true, evening: true },
            { date: day(1), morning: true, evening: true },
        ];
        expect(computeStreak(rows, NOW)).toBe(2);
    });

    it("breaks on a missing day", () => {
        const rows = [
            { date: day(1), morning: 1, evening: 1 },
            { date: day(3), morning: 1, evening: 1 },
        ];
        expect(computeStreak(rows, NOW)).toBe(1);
    });
});
