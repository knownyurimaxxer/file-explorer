/**
 * Files of a share fetched to the phone so they can be shown: thumbnails of a
 * Gallery on a share, and the photo or video being viewed. They live in the
 * app's cache folder, so Android may also clear them. Plain downloads: there is
 * no streaming from a share.
 */
import { Directory, File, Paths } from "expo-file-system";
import { baseName, extensionOf } from "../../utils/paths";
import { downloadRemote } from "./api";

/** Above this much the oldest files are deleted when a scan starts. */
const MAX_BYTES = 400 * 1024 * 1024;
const AT_ONCE = 3;

const folder = () => new Directory(Paths.cache, "remote-gallery");

const queue: (() => void)[] = [];
const inflight = new Map<string, Promise<string>>();
let running = 0;

function next() {
	while (running < AT_ONCE && queue.length > 0) queue.shift()?.();
}

/** Two 32-bit hashes in a row, so two addresses almost never share a name. */
function hash(text: string): string {
	let a = 5381;
	let b = 52711;
	for (let i = 0; i < text.length; i++) {
		const c = text.charCodeAt(i);
		a = ((a * 33) ^ c) >>> 0;
		b = ((b * 31) ^ c) >>> 0;
	}
	return a.toString(36) + b.toString(36);
}

/**
 * The file:// address of a file of a share, on the phone. It is fetched the
 * first time (three at a time) and found again later. `date` is the file's
 * modified date: a changed file is fetched again.
 */
export function cachedRemoteFile(uri: string, date: number): Promise<string> {
	const key = hash(`${uri}|${date}`);
	const ext = extensionOf(baseName(uri));
	const final = new File(folder(), ext ? `${key}.${ext}` : key);
	try {
		if (final.exists && final.size > 0) return Promise.resolve(final.uri);
	} catch {
		/* can't tell: fetch it */
	}
	const known = inflight.get(final.uri);
	if (known) return known;

	const job = new Promise<string>((resolve, reject) => {
		queue.push(() => {
			running++;
			(async () => {
				try {
					const dir = folder();
					if (!dir.exists) dir.create();
					const part = new File(dir, `${key}.part`);
					if (part.exists) part.delete();
					await downloadRemote(uri, part.uri);
					if (final.exists) final.delete();
					await part.move(final);
					resolve(final.uri);
				} catch (e) {
					reject(e);
				} finally {
					running--;
					next();
				}
			})();
		});
		next();
	}).finally(() => {
		inflight.delete(final.uri);
	});
	inflight.set(final.uri, job);
	return job;
}

/** Deletes the oldest fetched files while the cache is over its limit. */
export function trimRemoteCache(maxBytes = MAX_BYTES): void {
	try {
		const dir = folder();
		if (!dir.exists) return;
		const files = dir
			.list()
			.filter((e): e is File => e instanceof File)
			.map((f) => {
				const info = f.info() as {
					size?: number;
					modificationTime?: number;
				};
				return {
					f,
					size: info.size ?? 0,
					time: info.modificationTime ?? 0,
				};
			})
			.sort((a, b) => a.time - b.time);
		let total = files.reduce((n, x) => n + x.size, 0);
		for (const x of files) {
			if (total <= maxBytes) break;
			try {
				x.f.delete();
				total -= x.size;
			} catch {
				/* in use: leave it */
			}
		}
	} catch {
		/* nothing to trim */
	}
}

/**
 * A file of a share on the phone under its own name, to hand to another app
 * that asked for it (a picked file shows its name there, so the cache's
 * numbered names won't do). Fetched again each time, so it is never out of date.
 */
export async function downloadForPick(
	uri: string,
	name: string,
): Promise<string> {
	const dir = new Directory(Paths.cache, "remote-pick", hash(uri));
	if (dir.exists) dir.delete();
	dir.create({ intermediates: true });
	const file = new File(dir, name);
	await downloadRemote(uri, file.uri);
	return file.uri;
}

/** Removes what earlier picks left (they are only needed while the asking app reads them). */
export function clearPickedFiles(): void {
	try {
		const dir = new Directory(Paths.cache, "remote-pick");
		if (dir.exists) dir.delete();
	} catch {
		/* nothing to clear */
	}
}
