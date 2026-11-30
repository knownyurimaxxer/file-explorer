/**
 * The bridge to the app's media module (modules/media-index): the photos and
 * videos Android has indexed, and thumbnails for videos. It only exists in a
 * build that includes the module, not in Expo Go: `mediaAvailable()` says.
 */
import { requireOptionalNativeModule } from "expo";
import { nativeVolumes } from "./remote/native";
import {
	fileUriOfPath,
	type MediaItem,
	type NativeFolder,
} from "../utils/galleries";

type NativeMedia = {
	path: string;
	date: number;
	size: number;
	duration: number;
	isVideo: boolean;
};

type MediaIndex = {
	folders(): Promise<NativeFolder[]>;
	media(dirs: string[]): Promise<NativeMedia[]>;
	scanFolders(roots: string[]): Promise<NativeFolder[]>;
	listMedia(dirs: string[]): Promise<NativeMedia[]>;
	videoThumbnail(path: string, size: number): Promise<string>;
	forget(paths: string[]): Promise<void>;
};

const nativeModule = requireOptionalNativeModule<MediaIndex>("MediaIndex");

export const mediaAvailable = (): boolean => nativeModule !== null;

/**
 * Every folder with photos or videos in it, on every storage device. Android's
 * media index knows most of them; a drive it hasn't indexed (a USB drive,
 * sometimes an SD card) is looked through folder by folder instead.
 */
export async function loadFolders(): Promise<NativeFolder[]> {
	if (!nativeModule) return [];
	const indexed = await nativeModule.folders();
	const roots = nativeVolumes()
		.filter(
			(v) =>
				!v.primary &&
				v.path &&
				v.state.startsWith("mounted") &&
				!indexed.some(
					(f) => f.dir === v.path || f.dir.startsWith(`${v.path}/`),
				),
		)
		.map((v) => v.path as string);
	if (roots.length === 0) return indexed;
	try {
		return [...indexed, ...(await nativeModule.scanFolders(roots))];
	} catch {
		return indexed; /* the drive can't be read: the rest still shows */
	}
}

/** The photos and videos directly inside these folders (unsorted). */
export async function loadMedia(dirs: string[]): Promise<MediaItem[]> {
	if (!nativeModule) return [];
	let raw = await nativeModule.media(dirs);
	// Folders the media index has nothing about (see loadFolders) are read directly.
	const known = new Set(
		raw.map((m) => m.path.slice(0, m.path.lastIndexOf("/"))),
	);
	const unknown = dirs.filter((d) => !known.has(d));
	if (unknown.length > 0) {
		try {
			raw = [...raw, ...(await nativeModule.listMedia(unknown))];
		} catch {
			/* those folders can't be read */
		}
	}
	return raw.map((m) => ({
		uri: fileUriOfPath(m.path),
		path: m.path,
		name: m.path.slice(m.path.lastIndexOf("/") + 1),
		date: m.date,
		size: m.size,
		duration: m.duration,
		isVideo: m.isVideo,
	}));
}

const THUMB_SIZE = 320;
const thumbs = new Map<string, Promise<string | null>>();
const waiting: (() => void)[] = [];
let running = 0;
const MAX_AT_ONCE = 2;

function nextThumb() {
	while (running < MAX_AT_ONCE && waiting.length > 0) waiting.shift()?.();
}

/**
 * A picture for a video, as a file:// address (null if it can't be made).
 * Made two at a time and remembered, so a long grid of videos stays smooth.
 */
export function videoThumbnail(path: string): Promise<string | null> {
	const known = thumbs.get(path);
	if (known) return known;
	const made = new Promise<string | null>((resolve) => {
		waiting.push(() => {
			running++;
			nativeModule
				?.videoThumbnail(path, THUMB_SIZE)
				.then((p) => resolve(fileUriOfPath(p)))
				.catch(() => resolve(null))
				.finally(() => {
					running--;
					nextThumb();
				});
		});
		nextThumb();
	});
	thumbs.set(path, made);
	return made;
}

/**
 * Tells Android's media index that these files were deleted, so they stop
 * showing in the Gallery. Waits until it has looked at them (a few seconds at most).
 */
export async function forgetMedia(paths: string[]): Promise<void> {
	if (!nativeModule || paths.length === 0) return;
	try {
		await nativeModule.forget(paths);
	} catch {
		/* the index catches up by itself later */
	}
}
