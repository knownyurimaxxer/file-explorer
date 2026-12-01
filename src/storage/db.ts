/**
 * Internal database (SQLite). Holds the app's settings (theme, language,
 * hidden-files and vibration switches) and the SD card folders you have allowed
 * the app to change: the app never copies or stores your files.
 */
import * as SQLite from "expo-sqlite";
import type { Share } from "../utils/remote";

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function getDb(): Promise<SQLite.SQLiteDatabase> {
	if (!dbPromise) {
		dbPromise = (async () => {
			const db = await SQLite.openDatabaseAsync("fileexplorer.db");
			await db.execAsync(`
				CREATE TABLE IF NOT EXISTS settings (
					key   TEXT PRIMARY KEY NOT NULL,
					value TEXT NOT NULL
				);
				CREATE TABLE IF NOT EXISTS sd_access (
					volume TEXT PRIMARY KEY NOT NULL,
					tree   TEXT NOT NULL
				);
				CREATE TABLE IF NOT EXISTS backup_config (
					id   INTEGER PRIMARY KEY CHECK (id = 1),
					json TEXT NOT NULL
				);
				CREATE TABLE IF NOT EXISTS gallery_scans (
					source TEXT PRIMARY KEY NOT NULL,
					json   TEXT NOT NULL
				);
				CREATE TABLE IF NOT EXISTS hidden_galleries (
					key TEXT PRIMARY KEY NOT NULL
				);
				CREATE TABLE IF NOT EXISTS shares (
					id       TEXT PRIMARY KEY NOT NULL,
					name     TEXT NOT NULL,
					protocol TEXT NOT NULL,
					host     TEXT NOT NULL,
					port     INTEGER NOT NULL,
					share    TEXT NOT NULL,
					root     TEXT NOT NULL,
					username TEXT NOT NULL
				);
			`);
			return db;
		})();
	}
	return dbPromise;
}

/** Opens the database ahead of time so the first real query doesn't wait for it. */
export function warmDb(): void {
	getDb().catch((e) => console.warn("Could not open the database", e));
}

/** Every saved setting in one query (instead of one query per setting). */
export async function getAllSettings(): Promise<Record<string, unknown>> {
	const out: Record<string, unknown> = {};
	try {
		const db = await getDb();
		const rows = await db.getAllAsync<{ key: string; value: string }>(
			"SELECT key, value FROM settings",
		);
		rows.forEach((r) => {
			try {
				out[r.key] = JSON.parse(r.value);
			} catch {
				/* unreadable value: behaves as if it was never saved */
			}
		});
	} catch {
		/* no database: every setting falls back to its default */
	}
	return out;
}

export async function setSetting(key: string, value: unknown): Promise<void> {
	const db = await getDb();
	await db.runAsync(
		"INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
		[key, JSON.stringify(value)],
	);
}

/** Empties the settings table. The table itself stays. */
export async function resetDb(): Promise<void> {
	const db = await getDb();
	await db.runAsync("DELETE FROM settings");
}

/**
 * The SD card folders the person has granted, by card id. Not part of the
 * settings: "Reset settings" leaves them alone (Android keeps the permission).
 */
export async function getSdTrees(): Promise<Record<string, string>> {
	const out: Record<string, string> = {};
	try {
		const db = await getDb();
		const rows = await db.getAllAsync<{ volume: string; tree: string }>(
			"SELECT volume, tree FROM sd_access",
		);
		rows.forEach((r) => {
			out[r.volume] = r.tree;
		});
	} catch {
		/* no database: no card has been granted */
	}
	return out;
}

export async function setSdTree(volume: string, tree: string): Promise<void> {
	const db = await getDb();
	await db.runAsync(
		"INSERT INTO sd_access (volume, tree) VALUES (?, ?) ON CONFLICT(volume) DO UPDATE SET tree = excluded.tree",
		[volume, tree],
	);
}

/** A saved network share without its password (that lives in the secure store, see shares.ts). */
export type ShareRow = Omit<Share, "password">;

/** The saved shares, in the order they were added. Not part of the settings: "Reset settings" leaves them alone. */
export async function getShareRows(): Promise<ShareRow[]> {
	try {
		const db = await getDb();
		return await db.getAllAsync<ShareRow>(
			"SELECT id, name, protocol, host, port, share, root, username FROM shares ORDER BY rowid",
		);
	} catch {
		return []; /* no database: no shares */
	}
}

export async function putShareRow(row: ShareRow): Promise<void> {
	const db = await getDb();
	await db.runAsync(
		`INSERT INTO shares (id, name, protocol, host, port, share, root, username)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?)
		 ON CONFLICT(id) DO UPDATE SET name = excluded.name, protocol = excluded.protocol,
		   host = excluded.host, port = excluded.port, share = excluded.share,
		   root = excluded.root, username = excluded.username`,
		[
			row.id,
			row.name,
			row.protocol,
			row.host,
			row.port,
			row.share,
			row.root,
			row.username,
		],
	);
}

export async function deleteShareRow(id: string): Promise<void> {
	const db = await getDb();
	await db.runAsync("DELETE FROM shares WHERE id = ?", [id]);
}

/** The galleries the person hid (by their keys, see utils/galleries). Not part of the settings: "Reset settings" leaves them alone. */
export async function getHiddenGalleries(): Promise<string[]> {
	try {
		const db = await getDb();
		const rows = await db.getAllAsync<{ key: string }>(
			"SELECT key FROM hidden_galleries",
		);
		return rows.map((r) => r.key);
	} catch {
		return []; /* no database: nothing is hidden */
	}
}

export async function setGalleryHidden(
	key: string,
	hidden: boolean,
): Promise<void> {
	const db = await getDb();
	if (hidden) {
		await db.runAsync(
			"INSERT OR IGNORE INTO hidden_galleries (key) VALUES (?)",
			[key],
		);
	} else {
		await db.runAsync("DELETE FROM hidden_galleries WHERE key = ?", [key]);
	}
}

/**
 * What the last scan of each share found (its folders with photos and videos),
 * as JSON by the share's address, so the Gallery has something to show before a
 * new scan is done.
 */
export async function getGalleryScans(): Promise<Record<string, string>> {
	try {
		const db = await getDb();
		const rows = await db.getAllAsync<{ source: string; json: string }>(
			"SELECT source, json FROM gallery_scans",
		);
		return Object.fromEntries(rows.map((r) => [r.source, r.json]));
	} catch {
		return {};
	}
}

export async function putGalleryScan(
	source: string,
	json: string,
): Promise<void> {
	const db = await getDb();
	await db.runAsync(
		"INSERT INTO gallery_scans (source, json) VALUES (?, ?) ON CONFLICT(source) DO UPDATE SET json = excluded.json",
		[source, json],
	);
}

/** What was set up for auto upload (as JSON; see utils/backup). Not part of the settings: "Reset settings" leaves it alone. */
export async function getBackupJson(): Promise<string | null> {
	try {
		const db = await getDb();
		const row = await db.getFirstAsync<{ json: string }>(
			"SELECT json FROM backup_config WHERE id = 1",
		);
		return row?.json ?? null;
	} catch {
		return null;
	}
}

export async function putBackupJson(json: string): Promise<void> {
	const db = await getDb();
	await db.runAsync(
		"INSERT INTO backup_config (id, json) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET json = excluded.json",
		[json],
	);
}
