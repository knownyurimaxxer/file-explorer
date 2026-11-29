/**
 * Finding and listing the photos and videos of a share. There is no media
 * index on a server, so the folders are walked over the network, one listing
 * at a time, and only for the folders the person added to the Gallery.
 */
import {
	mediaKindOf,
	type MediaItem,
	type NativeFolder,
} from "../../utils/galleries";
import { remoteList } from "./api";

/** How deep below an added folder the scan looks, and the most folders it lists. */
const MAX_DEPTH = 6;
const MAX_FOLDERS = 400;

/** Folders that only hold generated or discarded copies (a NAS's thumbnails, its recycle bin). */
const skipFolder = (name: string) => /^[.@#]/.test(name);

/**
 * Walks `source` and everything below it, calling `onFound` for each folder
 * that directly holds photos or videos. Folders that can't be read are skipped.
 */
export async function scanRemoteSource(
	source: string,
	onFound: (folder: NativeFolder) => void,
	cancelled: () => boolean,
): Promise<void> {
	const queue: { uri: string; depth: number }[] = [{ uri: source, depth: 0 }];
	let listed = 0;
	while (queue.length > 0 && listed < MAX_FOLDERS && !cancelled()) {
		const { uri, depth } = queue.shift()!;
		let entries;
		try {
			entries = await remoteList(uri);
		} catch {
			continue;
		}
		listed++;
		let images = 0;
		let videos = 0;
		let newest = -1;
		let cover = "";
		let coverIsVideo = false;
		for (const e of entries) {
			if (e.isDirectory) {
				if (depth < MAX_DEPTH && !skipFolder(e.name))
					queue.push({ uri: e.uri, depth: depth + 1 });
				continue;
			}
			const kind = mediaKindOf(e.name);
			if (!kind) continue;
			if (kind === "video") videos++;
			else images++;
			const date = e.modifiedAt ?? 0;
			if (date >= newest) {
				newest = date;
				cover = e.uri;
				coverIsVideo = kind === "video";
			}
		}
		if (images + videos > 0)
			onFound({ dir: uri, images, videos, newest, cover, coverIsVideo });
	}
}

/** The photos and videos directly inside these folders of a share (unsorted). */
export async function loadRemoteMedia(
	dirs: readonly string[],
): Promise<MediaItem[]> {
	const items: MediaItem[] = [];
	for (const dir of dirs) {
		for (const e of await remoteList(dir)) {
			if (e.isDirectory) continue;
			const kind = mediaKindOf(e.name);
			if (!kind) continue;
			items.push({
				uri: e.uri,
				path: e.uri,
				name: e.name,
				date: e.modifiedAt ?? 0,
				size: e.size ?? 0,
				duration: 0,
				isVideo: kind === "video",
			});
		}
	}
	return items;
}
