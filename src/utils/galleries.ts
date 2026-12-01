/**
 * How the photos and videos of the phone are split into galleries. A gallery
 * is a folder, except for the usual structures that are spread over several
 * folders (the camera's, WhatsApp's...): those become one gallery with the
 * app's name. Folders of network shares (remote:// addresses) are always
 * galleries of their own. Plain TypeScript (no React, no Expo), so it can be
 * tested on its own.
 */
import { canPreview, kindOf } from "./fileTypes";
import { isRemoteUri, parseRemoteUri } from "./remote";
import { volumeOf } from "./volumes";

/** A folder that directly holds photos or videos, as the native side counts it. */
export type NativeFolder = {
	/** Absolute path ("/storage/emulated/0/DCIM/Camera"), or the remote:// address of a folder on a share. */
	dir: string;
	images: number;
	videos: number;
	/** Date of the newest item, in milliseconds. */
	newest: number;
	/** Path (or, on a share, remote:// address) of the newest item: the gallery's cover. */
	cover: string;
	coverIsVideo: boolean;
};

/** One photo or video. */
export type MediaItem = {
	/** file:// address, ready for an image or a video player. On a share: its remote:// address (the file has to be fetched first). */
	uri: string;
	/** Absolute path; on a share, the same remote:// address as `uri`. */
	path: string;
	name: string;
	/** When it was taken (or, failing that, last changed), in milliseconds. */
	date: number;
	size: number;
	/** Videos only, in milliseconds. */
	duration: number;
	isVideo: boolean;
};

export type GalleryKind = "camera" | "app" | "folder";

export type Gallery = {
	/** Stable across launches: what "hidden" is remembered by. */
	key: string;
	/** "camera" is named by the app in the person's language; the rest carry their own name. */
	kind: GalleryKind;
	name: string;
	/** The folders it is made of. */
	dirs: string[];
	images: number;
	videos: number;
	count: number;
	newest: number;
	cover: string;
	coverIsVideo: boolean;
	/** The volumes its folders are on ("primary" or a card's id). */
	volumes: string[];
	/** The folder above the gallery's own, to tell apart galleries with the same name. */
	parent: string;
};

/**
 * A local gallery linked to a folder of a share (see utils/backup). The two
 * are shown as one gallery, which has the local gallery's key and name.
 */
export type GalleryPairing = {
	localKey: string;
	localName: string;
	localKind: GalleryKind;
	/** The folder on the share, as a remote:// address. */
	remote: string;
};

/** The file:// address of an absolute path (each part encoded, like the ones the file system gives). */
export const fileUriOfPath = (path: string): string =>
	"file://" + path.split("/").map(encodeURIComponent).join("/");

/** What a file name says it is, for the gallery: a picture the phone can draw, a video, or neither. */
export function mediaKindOf(name: string): "image" | "video" | null {
	if (canPreview(name)) return "image";
	return kindOf(name, false) === "video" ? "video" : null;
}

/** Which volume a folder is on ("share:<id>" for a share) and where inside it. */
export function placeOf(dir: string): { volume: string; segments: string[] } {
	if (isRemoteUri(dir)) {
		const remote = parseRemoteUri(dir);
		return {
			volume: remote ? `share:${remote.shareId}` : "other",
			segments: remote ? remote.path.split("/").filter(Boolean) : [],
		};
	}
	const v = volumeOf(fileUriOfPath(dir));
	if (v) return { volume: v.id, segments: v.rel ? v.rel.split("/") : [] };
	return { volume: "other", segments: dir.split("/").filter(Boolean) };
}

type Rule = {
	name: string;
	kind: GalleryKind;
	test: (segments: string[]) => boolean;
};

const lower = (s: string) => s.toLowerCase();

/** A messaging or social app's folders: any part of the path is the app's folder or package name. */
const appRule = (
	name: string,
	prefixes: string[],
	packages: string[],
): Rule => ({
	name,
	kind: "app",
	test: (segments) =>
		segments.some((raw) => {
			const s = lower(raw);
			return (
				packages.includes(s) ||
				prefixes.some((p) => s === p || s.startsWith(p + " "))
			);
		}),
});

/** In order: the first that fits wins (so "WhatsApp Business" comes before "WhatsApp"). */
const RULES: Rule[] = [
	{
		name: "Camera",
		kind: "camera",
		test: (segments) =>
			lower(segments[0] ?? "") === "dcim" &&
			(segments.length === 1 ||
				lower(segments[1]) === "camera" ||
				/^\d{3}[a-z0-9_]*$/i.test(segments[1])),
	},
	appRule("WhatsApp Business", ["whatsapp business"], ["com.whatsapp.w4b"]),
	appRule("WhatsApp", ["whatsapp"], ["com.whatsapp"]),
	appRule(
		"Telegram",
		["telegram"],
		["org.telegram.messenger", "org.telegram.messenger.web"],
	),
	appRule("Instagram", ["instagram"], ["com.instagram.android"]),
	appRule("Facebook", ["facebook"], ["com.facebook.katana"]),
	appRule("Messenger", ["messenger"], ["com.facebook.orca"]),
	appRule("Snapchat", ["snapchat"], ["com.snapchat.android"]),
	appRule("Signal", ["signal"], ["org.thoughtcrime.securesms"]),
	appRule("TikTok", ["tiktok"], ["com.zhiliaoapp.musically"]),
	{
		name: "Screenshots",
		kind: "folder",
		test: (segments) =>
			["screenshots", "screenshot"].includes(
				lower(segments.at(-1) ?? ""),
			),
	},
	{
		name: "Screen recordings",
		kind: "folder",
		test: (segments) =>
			["screen recordings", "screenrecorder", "screen recorder"].includes(
				lower(segments.at(-1) ?? ""),
			),
	},
];

/**
 * The galleries of a phone, from the folders that hold media. `volumeLabel`
 * names a volume ("primary" -> "Internal storage"); it is used for a gallery
 * made of a volume's top folder and to tell apart two folders with the same
 * name. A gallery linked to a folder of a share (`pairings`) is merged with
 * that folder's gallery. The camera's gallery comes first, then the most
 * recently changed.
 */
export function buildGalleries(
	folders: readonly NativeFolder[],
	volumeLabel: (volume: string) => string,
	pairings: readonly GalleryPairing[] = [],
): Gallery[] {
	const byKey = new Map<string, Gallery>();
	for (const f of folders) {
		if (f.images + f.videos <= 0) continue;
		const { volume, segments } = placeOf(f.dir);
		// The usual structures are those of the phone; a share's folders stay as they are.
		const rule = isRemoteUri(f.dir)
			? undefined
			: RULES.find((r) => r.test(segments));
		const key = rule
			? `known:${rule.name}`
			: `dir:${volume}:${segments.join("/")}`;
		let g = byKey.get(key);
		if (!g) {
			g = {
				key,
				kind: rule?.kind ?? "folder",
				name: rule
					? rule.name
					: (segments.at(-1) ?? volumeLabel(volume)),
				dirs: [],
				images: 0,
				videos: 0,
				count: 0,
				newest: -1,
				cover: f.cover,
				coverIsVideo: f.coverIsVideo,
				volumes: [],
				parent:
					segments.length > 1 ? segments[segments.length - 2] : "",
			};
			byKey.set(key, g);
		}
		g.dirs.push(f.dir);
		g.images += f.images;
		g.videos += f.videos;
		g.count += f.images + f.videos;
		if (f.newest > g.newest) {
			g.newest = f.newest;
			g.cover = f.cover;
			g.coverIsVideo = f.coverIsVideo;
		}
		if (!g.volumes.includes(volume)) g.volumes.push(volume);
	}

	// Linked galleries: the local one and the share's folder become one.
	for (const pairing of pairings) {
		const place = placeOf(pairing.remote);
		const remote = byKey.get(
			`dir:${place.volume}:${place.segments.join("/")}`,
		);
		let local = byKey.get(pairing.localKey);
		if (!remote && !local) continue;
		if (!local) {
			// Everything of the local folder has been moved: what is on the share stands for it.
			local = {
				key: pairing.localKey,
				kind: pairing.localKind,
				name: pairing.localName,
				dirs: [],
				images: 0,
				videos: 0,
				count: 0,
				newest: -1,
				cover: "",
				coverIsVideo: false,
				volumes: [],
				parent: "",
			};
			byKey.set(local.key, local);
		}
		if (remote && remote !== local) {
			local.dirs.push(...remote.dirs);
			local.images += remote.images;
			local.videos += remote.videos;
			local.count += remote.count;
			for (const v of remote.volumes)
				if (!local.volumes.includes(v)) local.volumes.push(v);
			if (remote.newest >= local.newest) {
				local.newest = remote.newest;
				local.cover = remote.cover;
				local.coverIsVideo = remote.coverIsVideo;
			}
			byKey.delete(remote.key);
		}
	}

	const all = [...byKey.values()];

	// Two galleries with the same name: say where each one is.
	const byName = new Map<string, Gallery[]>();
	for (const g of all) {
		const k = lower(g.name);
		byName.set(k, [...(byName.get(k) ?? []), g]);
	}
	for (const group of byName.values()) {
		if (group.length < 2) continue;
		const apart = new Set(group.flatMap((g) => g.volumes)).size > 1;
		for (const g of group) {
			if (!g.key.startsWith("dir:")) continue; // a known name stays as it is
			const where =
				apart || !g.parent ? volumeLabel(g.volumes[0]) : g.parent;
			g.name = `${g.name} (${where})`;
		}
	}

	return all.sort(
		(a, b) =>
			Number(b.kind === "camera") - Number(a.kind === "camera") ||
			b.newest - a.newest ||
			a.name.localeCompare(b.name),
	);
}
