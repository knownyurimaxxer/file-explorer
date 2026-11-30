/**
 * What other apps ask of this one, turned into something the screens can act
 * on: show a photo or video, open a folder, or let the person choose files for
 * the app that asked. Plain TypeScript (no React, no Expo), so it can be tested
 * on its own.
 */
import { mediaKindOf } from "./galleries";
import { safeDecode } from "./paths";

/** An intent as the native side describes it (see modules/app-intent). */
export type RawIntent = {
	action: string;
	data: string | null;
	type: string | null;
	/** The real path of `data` on the phone's storage, when there is one. */
	path: string | null;
	/** Another app is asking the person to choose a file. */
	picker: boolean;
};

export type ExternalRequest =
	| {
			kind: "view-media";
			/** What to show it from: a content:// or file:// address. */
			uri: string;
			/** Its real path, when known (the rest of its folder can then be shown too). */
			path: string | null;
			name: string;
			isVideo: boolean;
	  }
	| { kind: "open-folder"; path: string }
	| { kind: "pick" };

/** What other apps call a folder when they ask for one to be opened. */
const FOLDER_TYPES = [
	"resource/folder",
	"vnd.android.document/directory",
	"inode/directory",
	"application/x-directory",
];

/** Where "view all downloads" goes. */
export const DOWNLOADS_PATH = "/storage/emulated/0/Download";

const ACTION_VIEW = "android.intent.action.VIEW";
const ACTION_VIEW_DOWNLOADS = "android.intent.action.VIEW_DOWNLOADS";

/** The last part of a path or address, decoded ("/a/b%20c.png" -> "b c.png"). */
const lastPart = (text: string): string =>
	safeDecode(
		text
			.replace(/[?#].*$/, "")
			.replace(/\/+$/, "")
			.split("/")
			.pop() ?? "",
	);

/** What a request means, or null for one this app doesn't act on. */
export function parseExternalIntent(
	raw: RawIntent | null,
): ExternalRequest | null {
	if (!raw) return null;
	if (raw.picker) return { kind: "pick" };
	if (raw.action === ACTION_VIEW_DOWNLOADS)
		return { kind: "open-folder", path: DOWNLOADS_PATH };
	if (raw.action !== ACTION_VIEW) return null;

	const type = (raw.type ?? "").toLowerCase();
	if (FOLDER_TYPES.includes(type)) {
		return raw.path ? { kind: "open-folder", path: raw.path } : null;
	}

	const name = raw.path
		? lastPart(raw.path)
		: raw.data
			? lastPart(raw.data)
			: "";
	const byType = type.startsWith("image/")
		? "image"
		: type.startsWith("video/")
			? "video"
			: null;
	const kind = byType ?? mediaKindOf(name);
	if (!kind || !raw.data) return null;
	return {
		kind: "view-media",
		uri: raw.data,
		path: raw.path,
		name,
		isVideo: kind === "video",
	};
}

/** Whether a file of type `mime` is one the asking app wants. No filter, or a filter that allows any type, wants everything; a family such as image/* wants any image. */
export function matchesMime(filters: readonly string[], mime: string): boolean {
	const wanted = filters.map((f) => f.trim().toLowerCase()).filter(Boolean);
	if (wanted.length === 0 || wanted.includes("*/*")) return true;
	const type = mime.toLowerCase();
	return wanted.some((f) =>
		f.endsWith("/*") ? type.startsWith(f.slice(0, -1)) : f === type,
	);
}
