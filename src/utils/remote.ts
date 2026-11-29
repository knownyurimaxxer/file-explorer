/**
 * Network shares (SMB and FTP) as the app sees them: how one is described,
 * and the remote://<share id>/<path> address its folders and files get.
 * Plain TypeScript (no React, no Expo), so it can be tested on its own.
 */
import { safeDecode } from "./paths";

export type ShareProtocol = "smb" | "ftp";
export const SHARE_PROTOCOLS: readonly ShareProtocol[] = ["smb", "ftp"];

export type Share = {
	id: string;
	/** What the person called it: shown on its chip. */
	name: string;
	protocol: ShareProtocol;
	host: string;
	port: number;
	/** SMB: the name of the shared folder on the server. Empty for FTP. */
	share: string;
	/** The folder inside the share where browsing starts ("/" = the top). */
	root: string;
	/** Empty: guest (SMB) or anonymous (FTP) access. */
	username: string;
	password: string;
};

export const REMOTE_SCHEME = "remote://";

export const isRemoteUri = (uri: string): boolean =>
	uri.startsWith(REMOTE_SCHEME);

export const defaultPort = (protocol: ShareProtocol): number =>
	protocol === "smb" ? 445 : 21;

const segments = (path: string): string[] =>
	path
		.replace(/\\/g, "/")
		.split("/")
		.map((s) => s.trim())
		.filter(Boolean);

/** "remote://<id>/<path, each part percent-encoded>". `path` is inside the share ("/" or "" = its top). */
export function remoteUri(shareId: string, path = "/"): string {
	const encoded = path.split("/").filter(Boolean).map(encodeURIComponent);
	return (
		REMOTE_SCHEME +
		shareId +
		(encoded.length ? "/" + encoded.join("/") : "")
	);
}

/** The share and the (decoded) path inside it, starting with "/"; null if it isn't a remote address. */
export function parseRemoteUri(
	uri: string,
): { shareId: string; path: string } | null {
	if (!isRemoteUri(uri)) return null;
	const rest = uri.slice(REMOTE_SCHEME.length).replace(/\/+$/, "");
	const slash = rest.indexOf("/");
	const shareId = slash < 0 ? rest : rest.slice(0, slash);
	if (!shareId) return null;
	const parts =
		slash < 0
			? []
			: rest
					.slice(slash + 1)
					.split("/")
					.filter(Boolean)
					.map(safeDecode);
	return { shareId, path: "/" + parts.join("/") };
}

/** The address of `name` inside the folder `parent`. */
export function childRemoteUri(parent: string, name: string): string {
	return parent.replace(/\/+$/, "") + "/" + encodeURIComponent(name);
}

/** True when both addresses are on the same share. */
export function sameShare(a: string, b: string): boolean {
	const pa = parseRemoteUri(a);
	const pb = parseRemoteUri(b);
	return pa !== null && pb !== null && pa.shareId === pb.shareId;
}

/** The path on the server of `path` inside a share whose browsing starts at `root`. */
export function serverPath(root: string, path: string): string {
	return "/" + [...segments(root), ...segments(path)].join("/");
}

/** Joins a folder's path and a name ("/a" + "b" -> "/a/b"). */
export function joinPath(folder: string, name: string): string {
	return serverPath(folder, name);
}

/** "/a/b" whatever way it was typed ("a\\b/", " /a//b "). "/" for nothing. */
export function normalizeRoot(root: string): string {
	return "/" + segments(root).join("/");
}

/** The server address without "smb://" or "ftp://" in front or a path behind. */
export function normalizeHost(host: string): string {
	return host
		.trim()
		.replace(/^(smb|ftp):\/\//i, "")
		.replace(/\/.*$/, "");
}

/** What the share form holds: every field as typed. */
export type ShareDraft = {
	name: string;
	protocol: ShareProtocol;
	host: string;
	port: string;
	share: string;
	root: string;
	username: string;
	password: string;
};

export type ShareError = "name" | "host" | "port" | "share";

/** The first thing wrong with a draft, or null when it can be saved. */
export function validateShare(d: ShareDraft): ShareError | null {
	if (d.name.trim() === "") return "name";
	if (normalizeHost(d.host) === "") return "host";
	if (d.port.trim() !== "") {
		const n = Number(d.port);
		if (!Number.isInteger(n) || n < 1 || n > 65535) return "port";
	}
	if (d.protocol === "smb" && segments(d.share).length === 0) return "share";
	return null;
}

/**
 * A draft turned into a share (call validateShare first). For SMB, anything
 * typed after the share's name ("Media/Movies") becomes the start folder.
 */
export function shareFromDraft(d: ShareDraft, id: string): Share {
	let share = "";
	let root = normalizeRoot(d.root);
	if (d.protocol === "smb") {
		const parts = segments(d.share);
		share = parts[0] ?? "";
		root = normalizeRoot(
			[...parts.slice(1), ...segments(d.root)].join("/"),
		);
	}
	return {
		id,
		name: d.name.trim(),
		protocol: d.protocol,
		host: normalizeHost(d.host),
		port: d.port.trim() === "" ? defaultPort(d.protocol) : Number(d.port),
		share,
		root,
		username: d.username.trim(),
		password: d.password,
	};
}

export function draftFromShare(s: Share): ShareDraft {
	return {
		name: s.name,
		protocol: s.protocol,
		host: s.host,
		port: String(s.port),
		share: s.share,
		root: s.root === "/" ? "" : s.root,
		username: s.username,
		password: s.password,
	};
}

export const emptyDraft = (): ShareDraft => ({
	name: "",
	protocol: "smb",
	host: "",
	port: "",
	share: "",
	root: "",
	username: "",
	password: "",
});
