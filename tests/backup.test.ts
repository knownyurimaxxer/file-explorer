import { describe, expect, it } from "vitest";
import {
	DEFAULT_BACKUP,
	nextRunAt,
	normalizeBackup,
	parseBackupStatus,
	samePairing,
	toNativeConfig,
} from "../src/utils/backup";
import type { Share } from "../src/utils/remote";

const at = (y: number, m: number, d: number, h = 0, min = 0) =>
	new Date(y, m - 1, d, h, min).getTime();

describe("nextRunAt", () => {
	// 2024-01-01 was a Monday
	it("is later the same day when the hour hasn't come yet", () => {
		expect(nextRunAt(at(2024, 1, 1, 1), 1, 3)).toBe(at(2024, 1, 1, 3));
	});

	it("is a week later when the hour has passed", () => {
		expect(nextRunAt(at(2024, 1, 1, 4), 1, 3)).toBe(at(2024, 1, 8, 3));
	});

	it("doesn't run again right at the moment it ran", () => {
		expect(nextRunAt(at(2024, 1, 1, 3), 1, 3)).toBe(at(2024, 1, 8, 3));
		expect(nextRunAt(at(2024, 1, 1, 2, 59), 1, 3)).toBe(at(2024, 1, 8, 3));
	});

	it("finds a day later in the week, Sunday included", () => {
		expect(nextRunAt(at(2024, 1, 1, 12), 3, 3)).toBe(at(2024, 1, 3, 3)); // Wednesday
		expect(nextRunAt(at(2024, 1, 1, 12), 7, 22)).toBe(at(2024, 1, 7, 22)); // Sunday
	});

	it("goes across the end of a month", () => {
		expect(nextRunAt(at(2024, 1, 30, 12), 1, 3)).toBe(at(2024, 2, 5, 3));
	});
});

describe("normalizeBackup", () => {
	it("gives the defaults for anything unusable", () => {
		expect(normalizeBackup(null)).toEqual(DEFAULT_BACKUP);
		expect(normalizeBackup("x")).toEqual(DEFAULT_BACKUP);
		expect(normalizeBackup({})).toEqual(DEFAULT_BACKUP);
	});

	it("keeps good values and fixes the ones out of range", () => {
		const c = normalizeBackup({
			enabled: true,
			weekday: 9,
			hour: -4,
			minAgeHours: 0,
			cellular: true,
		});
		expect(c).toMatchObject({
			enabled: true,
			weekday: 7,
			hour: 0,
			minAgeHours: 1,
			cellular: true,
		});
	});

	it("drops links that are broken", () => {
		const c = normalizeBackup({
			pairings: [
				{
					id: "a",
					localKey: "known:Camera",
					remote: "remote://x/Cam",
					localDirs: ["/a", 3],
				},
				{ id: "b", localKey: "k", remote: "file:///nope" },
				{ localKey: "k", remote: "remote://x/y" },
				7,
			],
		});
		expect(c.pairings).toEqual([
			{
				id: "a",
				localKey: "known:Camera",
				localName: "known:Camera",
				localKind: "folder",
				localDirs: ["/a"],
				remote: "remote://x/Cam",
			},
		]);
	});
});

describe("toNativeConfig", () => {
	const share: Share = {
		id: "x",
		name: "NAS",
		protocol: "smb",
		host: "10.0.0.2",
		port: 445,
		share: "Media",
		root: "/Backups",
		username: "me",
		password: "secret",
	};
	const config = normalizeBackup({
		enabled: true,
		pairings: [
			{
				id: "p1",
				localKey: "known:Camera",
				localKind: "camera",
				localDirs: ["/storage/emulated/0/DCIM/Camera"],
				remote: "remote://x/Phone/Camera",
			},
			{
				id: "p2",
				localKey: "k2",
				localDirs: ["/d"],
				remote: "remote://gone/y",
			},
			{ id: "p3", localKey: "k3", localDirs: [], remote: "remote://x/z" },
		],
	});
	const note = { title: "t", text: "x" };

	it("describes each link with the share's details and the path on the server", () => {
		const out = JSON.parse(
			toNativeConfig(config, (id) => (id === "x" ? share : null), note),
		);
		expect(out.enabled).toBe(true);
		expect(out.pairings).toHaveLength(1);
		expect(out.pairings[0]).toMatchObject({
			id: "p1",
			remotePath: "/Backups/Phone/Camera",
			share: { host: "10.0.0.2", share: "Media", password: "secret" },
		});
	});

	it("is off when no link can be used", () => {
		const out = JSON.parse(toNativeConfig(config, () => null, note));
		expect(out.enabled).toBe(false);
		expect(out.pairings).toEqual([]);
	});
});

describe("samePairing / parseBackupStatus", () => {
	it("tells whether two links join the same folders", () => {
		expect(
			samePairing(
				{ localKey: "a", remote: "r" },
				{ localKey: "a", remote: "r" },
			),
		).toBe(true);
		expect(
			samePairing(
				{ localKey: "a", remote: "r" },
				{ localKey: "b", remote: "r" },
			),
		).toBe(false);
	});

	it("reads the status, and survives nonsense", () => {
		expect(
			parseBackupStatus(
				'{"lastRunAt":5,"uploaded":3,"failed":1,"skipped":0,"message":"ok","running":true}',
			),
		).toEqual({
			lastRunAt: 5,
			uploaded: 3,
			failed: 1,
			skipped: 0,
			message: "ok",
			running: true,
		});
		expect(parseBackupStatus("nope")).toBeNull();
		expect(parseBackupStatus(null)).toBeNull();
	});
});
