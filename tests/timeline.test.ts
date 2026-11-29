import { describe, expect, it } from "vitest";
import {
	buildTimeline,
	formatDuration,
	groupKey,
	sortNewestFirst,
} from "../src/utils/timeline";

const at = (y: number, m: number, d: number, h = 12) =>
	new Date(y, m - 1, d, h).getTime();

describe("groupKey", () => {
	it("names the day, the month and the year", () => {
		const t = at(2024, 3, 5);
		expect(groupKey(t, "day")).toBe("2024-03-05");
		expect(groupKey(t, "month")).toBe("2024-03");
		expect(groupKey(t, "year")).toBe("2024");
	});
});

describe("sortNewestFirst", () => {
	it("puts the newest first and breaks ties by name", () => {
		const items = [
			{ date: 1, name: "a" },
			{ date: 3, name: "c" },
			{ date: 3, name: "b" },
		];
		expect(sortNewestFirst(items).map((i) => i.name)).toEqual([
			"b",
			"c",
			"a",
		]);
	});
});

describe("buildTimeline", () => {
	const items = sortNewestFirst(
		[
			at(2024, 3, 5),
			at(2024, 3, 5, 9),
			at(2024, 3, 5, 8),
			at(2024, 3, 1),
			at(2024, 2, 20),
			at(2023, 12, 31),
		].map((date, i) => ({ date, name: `f${i}` })),
	);

	it("makes a header per day and rows of thumbnails", () => {
		const { rows, headers } = buildTimeline(items, "day", 2);
		expect(
			rows.map((r) =>
				r.type === "header" ? `H${r.count}` : `r${r.count}`,
			),
		).toEqual(["H3", "r2", "r1", "H1", "r1", "H1", "r1", "H1", "r1"]);
		expect(headers).toEqual([0, 3, 5, 7]);
	});

	it("groups coarser by month and by year", () => {
		const month = buildTimeline(items, "month", 4);
		expect(
			month.rows.filter((r) => r.type === "header").map((r) => r.count),
		).toEqual([4, 1, 1]);
		const year = buildTimeline(items, "year", 4);
		expect(
			year.rows.filter((r) => r.type === "header").map((r) => r.count),
		).toEqual([5, 1]);
	});

	it("points each row at its first item", () => {
		const { rows } = buildTimeline(items, "year", 2);
		const firsts = rows.filter((r) => r.type === "row").map((r) => r.first);
		expect(firsts).toEqual([0, 2, 4, 5]);
	});

	it("handles an empty gallery", () => {
		expect(buildTimeline([], "day", 3)).toEqual({ rows: [], headers: [] });
	});
});

describe("formatDuration", () => {
	it("writes minutes and seconds, and hours when there are any", () => {
		expect(formatDuration(7000)).toBe("0:07");
		expect(formatDuration(750000)).toBe("12:30");
		expect(formatDuration(3723000)).toBe("1:02:03");
		expect(formatDuration(0)).toBe("0:00");
	});
});
