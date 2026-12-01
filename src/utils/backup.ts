/**
 * Auto upload: moving old photos and videos from folders of the phone to
 * folders of a network share, on a schedule. This is what the person sets up
 * (the folders linked, the day and hour, how old a file must be, mobile data)
 * and the plain-TypeScript parts that go with it. The work itself is done by
 * the native side (modules/remote-fs), which keeps going while the app is closed.
 */
import type { GalleryKind, GalleryPairing } from "./galleries";
import { parseRemoteUri, serverPath, type Share } from "./remote";

/** A local gallery linked to a folder of a share. The gallery is shown merged with that folder. */
export type BackupPairing = GalleryPairing & {
	id: string;
	/** The local folders of that gallery, kept up to date whenever the Gallery is read (the native side works from these). */
	localDirs: string[];
};

export type BackupConfig = {
	enabled: boolean;
	/** 1 = Monday ... 7 = Sunday. */
	weekday: number;
	/** 0 to 23: the run starts at this hour o'clock. */
	hour: number;
	/** Only files at least this old are moved. */
	minAgeHours: number;
	/** Also run on mobile data (otherwise only on Wi-Fi). */
	cellular: boolean;
	pairings: BackupPairing[];
};

export const DEFAULT_BACKUP: BackupConfig = {
	enabled: false,
	weekday: 1,
	hour: 3,
	minAgeHours: 48,
	cellular: false,
	pairings: [],
};

export const MIN_AGE_LIMITS = { min: 1, max: 24 * 365 } as const;

const clampInt = (
	value: unknown,
	min: number,
	max: number,
	fallback: number,
): number => {
	const n = typeof value === "number" ? value : Number(value);
	return Number.isFinite(n)
		? Math.min(max, Math.max(min, Math.round(n)))
		: fallback;
};

const KINDS: readonly GalleryKind[] = ["camera", "app", "folder"];

/** Makes sense of what was saved (anything missing or out of range gets its default). */
export function normalizeBackup(raw: unknown): BackupConfig {
	if (typeof raw !== "object" || raw === null) return { ...DEFAULT_BACKUP };
	const r = raw as Record<string, unknown>;
	const pairings: BackupPairing[] = [];
	if (Array.isArray(r.pairings)) {
		for (const p of r.pairings) {
			if (typeof p !== "object" || p === null) continue;
			const q = p as Record<string, unknown>;
			if (
				typeof q.id !== "string" ||
				typeof q.localKey !== "string" ||
				typeof q.remote !== "string" ||
				parseRemoteUri(q.remote) === null
			)
				continue;
			pairings.push({
				id: q.id,
				localKey: q.localKey,
				localName:
					typeof q.localName === "string" ? q.localName : q.localKey,
				localKind: KINDS.includes(q.localKind as GalleryKind)
					? (q.localKind as GalleryKind)
					: "folder",
				localDirs: Array.isArray(q.localDirs)
					? q.localDirs.filter(
							(d): d is string => typeof d === "string",
						)
					: [],
				remote: q.remote,
			});
		}
	}
	return {
		enabled: r.enabled === true,
		weekday: clampInt(r.weekday, 1, 7, DEFAULT_BACKUP.weekday),
		hour: clampInt(r.hour, 0, 23, DEFAULT_BACKUP.hour),
		minAgeHours: clampInt(
			r.minAgeHours,
			MIN_AGE_LIMITS.min,
			MIN_AGE_LIMITS.max,
			DEFAULT_BACKUP.minAgeHours,
		),
		cellular: r.cellular === true,
		pairings,
	};
}

/**
 * When the next run is due: the next time it is `hour`:00 on `weekday`
 * (1 = Monday ... 7 = Sunday), local time, and more than a minute from `now`.
 * The native side counts it the same way.
 */
export function nextRunAt(now: number, weekday: number, hour: number): number {
	const d = new Date(now);
	d.setHours(hour, 0, 0, 0);
	const jsDay = weekday === 7 ? 0 : weekday; // JavaScript counts Sunday as 0
	d.setDate(d.getDate() + ((jsDay - d.getDay() + 7) % 7));
	if (d.getTime() <= now + 60_000) d.setDate(d.getDate() + 7);
	return d.getTime();
}

/** An id for a new link: letters and digits only. */
export const newPairingId = (): string =>
	Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/** Whether two links join the same two folders. */
export const samePairing = (
	a: Pick<GalleryPairing, "localKey" | "remote">,
	b: Pick<GalleryPairing, "localKey" | "remote">,
): boolean => a.localKey === b.localKey && a.remote === b.remote;

/** What the native side needs to know, as JSON. Links whose share is gone are left out. */
export function toNativeConfig(
	config: BackupConfig,
	getShare: (id: string) => Share | null,
	notification: { title: string; text: string },
): string {
	const pairings = [];
	for (const p of config.pairings) {
		const parsed = parseRemoteUri(p.remote);
		const share = parsed ? getShare(parsed.shareId) : null;
		if (!parsed || !share || p.localDirs.length === 0) continue;
		pairings.push({
			id: p.id,
			localDirs: p.localDirs,
			remotePath: serverPath(share.root, parsed.path),
			share: {
				protocol: share.protocol,
				host: share.host,
				port: share.port,
				share: share.share,
				username: share.username,
				password: share.password,
			},
		});
	}
	return JSON.stringify({
		enabled: config.enabled && pairings.length > 0,
		weekday: config.weekday,
		hour: config.hour,
		minAgeHours: config.minAgeHours,
		cellular: config.cellular,
		notification,
		pairings,
	});
}

/** What the native side says about the last run. */
export type BackupStatus = {
	/** Milliseconds since 1970; 0 = never. */
	lastRunAt: number;
	uploaded: number;
	failed: number;
	skipped: number;
	/** "ok", "stopped", "no_access", or "error:<what went wrong>". */
	message: string;
	running: boolean;
};

export function parseBackupStatus(json: string | null): BackupStatus | null {
	if (!json) return null;
	try {
		const r = JSON.parse(json) as Partial<BackupStatus>;
		return {
			lastRunAt: Number(r.lastRunAt) || 0,
			uploaded: Number(r.uploaded) || 0,
			failed: Number(r.failed) || 0,
			skipped: Number(r.skipped) || 0,
			message: typeof r.message === "string" ? r.message : "ok",
			running: r.running === true,
		};
	} catch {
		return null;
	}
}
