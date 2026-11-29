/**
 * A gallery's photos and videos laid out by the day, the month or the year
 * they were taken: a header for each period, then the items as rows of
 * thumbnails. Plain TypeScript, so it can be tested on its own.
 */

export type Granularity = "day" | "month" | "year";

const pad = (n: number) => String(n).padStart(2, "0");

/** The period a moment falls in, in the phone's time zone: "2024-03-15", "2024-03" or "2024". */
export function groupKey(ms: number, g: Granularity): string {
	const d = new Date(ms);
	const y = d.getFullYear();
	if (g === "year") return String(y);
	const m = pad(d.getMonth() + 1);
	return g === "month" ? `${y}-${m}` : `${y}-${m}-${pad(d.getDate())}`;
}

/** Newest first; items from the same moment keep a steady order by name. */
export function sortNewestFirst<T extends { date: number; name: string }>(
	items: readonly T[],
): T[] {
	return [...items].sort(
		(a, b) => b.date - a.date || a.name.localeCompare(b.name),
	);
}

export type TimelineRow =
	| {
			type: "header";
			key: string;
			/** A moment inside the period, to write its title from. */
			ms: number;
			/** How many items the period has. */
			count: number;
	  }
	| {
			type: "row";
			key: string;
			/** Index of the row's first item in the sorted list. */
			first: number;
			count: number;
	  };

/**
 * `sorted` must be newest first (see sortNewestFirst). Rows hold `columns`
 * items each; a new period always starts a new row.
 */
export function buildTimeline(
	sorted: readonly { date: number }[],
	g: Granularity,
	columns: number,
): { rows: TimelineRow[]; headers: number[] } {
	const rows: TimelineRow[] = [];
	const headers: number[] = [];
	const cols = Math.max(1, Math.floor(columns));
	let i = 0;
	while (i < sorted.length) {
		const key = groupKey(sorted[i].date, g);
		let end = i;
		while (end < sorted.length && groupKey(sorted[end].date, g) === key)
			end++;
		headers.push(rows.length);
		rows.push({
			type: "header",
			key: `h${key}`,
			ms: sorted[i].date,
			count: end - i,
		});
		for (let first = i; first < end; first += cols) {
			rows.push({
				type: "row",
				key: `r${first}`,
				first,
				count: Math.min(cols, end - first),
			});
		}
		i = end;
	}
	return { rows, headers };
}

/** A video's length: "0:07", "12:30", "1:02:03". */
export function formatDuration(ms: number): string {
	const total = Math.max(0, Math.round(ms / 1000));
	const h = Math.floor(total / 3600);
	const m = Math.floor((total % 3600) / 60);
	const s = total % 60;
	return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
