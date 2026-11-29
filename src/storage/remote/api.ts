/**
 * Working with the files of a network share, by their remote:// addresses.
 * Every function looks the share up, turns the address into a path on the
 * server and asks the native module. Nothing here is synchronous.
 */
import { Directory, File, Paths } from "expo-file-system";
import type { Entry } from "../../types";
import { kindOf } from "../../utils/fileTypes";
import { visibleOnly } from "../../utils/hidden";
import {
	childRemoteUri,
	joinPath,
	parseRemoteUri,
	serverPath,
	type Share,
} from "../../utils/remote";
import { sortEntries, type SortOrder } from "../../utils/sorting";
import { fsPath } from "../../utils/volumes";
import { getShare } from "../shares";
import { configOf, remoteFs } from "./native";

export type RemoteEntry = {
	name: string;
	uri: string;
	isDirectory: boolean;
	size: number | null;
	modifiedAt: number | null;
};

export type RemoteMeta = { size: number | null; modifiedAt: number | null };

const metaCache = new Map<string, RemoteMeta>();

/** Size and date of a remote entry seen in a listing (null when it hasn't been listed). */
export const remoteMeta = (uri: string): RemoteMeta =>
	metaCache.get(uri) ?? { size: null, modifiedAt: null };

function resolve(uri: string) {
	const parsed = parseRemoteUri(uri);
	const share = parsed ? getShare(parsed.shareId) : null;
	if (!parsed || !share)
		throw new Error("This share doesn't exist any more.");
	return {
		config: configOf(share),
		path: serverPath(share.root, parsed.path),
	};
}

/** What is in a remote folder. */
export async function remoteList(uri: string): Promise<RemoteEntry[]> {
	const { config, path } = resolve(uri);
	const raw = await remoteFs().list(config, path);
	if (metaCache.size > 20000) metaCache.clear();
	return raw.map((e) => {
		const entry: RemoteEntry = {
			name: e.name,
			uri: childRemoteUri(uri, e.name),
			isDirectory: e.isDirectory,
			size: e.isDirectory ? null : e.size,
			modifiedAt: e.modified > 0 ? e.modified : null,
		};
		metaCache.set(entry.uri, {
			size: entry.size,
			modifiedAt: entry.modifiedAt,
		});
		return entry;
	});
}

/** A remote folder for the Files tab: folders first, hidden names left out unless asked for, in the order asked for. */
export async function listRemoteFolder(
	uri: string,
	showHidden: boolean,
	sort: SortOrder,
): Promise<Entry[]> {
	const raw = await remoteList(uri);
	const entries = visibleOnly(raw, showHidden).map((e): Entry => ({
		name: e.name,
		uri: e.uri,
		isDirectory: e.isDirectory,
		kind: kindOf(e.name, e.isDirectory),
	}));
	return sortEntries(entries, sort, (e) => remoteMeta(e.uri));
}

/** Makes a folder in `parentUri`. Returns the new folder's address. */
export async function makeRemoteDirectory(
	parentUri: string,
	name: string,
): Promise<string> {
	const { config, path } = resolve(parentUri);
	await remoteFs().makeDirectory(config, joinPath(path, name));
	return childRemoteUri(parentUri, name);
}

/** Deletes a file, or a folder with all that is in it. */
export async function removeRemote(uri: string): Promise<void> {
	const { config, path } = resolve(uri);
	await remoteFs().remove(config, path);
}

/** Moves `uri` into `toParentUri` as `newName`, on the server itself (both on the same share). */
export async function renameRemote(
	uri: string,
	toParentUri: string,
	newName: string,
): Promise<void> {
	const from = resolve(uri);
	const to = resolve(toParentUri);
	await remoteFs().rename(from.config, from.path, joinPath(to.path, newName));
}

/** Copies a remote file to a place on the phone (a file:// address of the file to make). */
export async function downloadRemote(
	uri: string,
	localFileUri: string,
): Promise<void> {
	const { config, path } = resolve(uri);
	await remoteFs().download(config, path, fsPath(localFileUri));
}

/** Copies a file of the phone into `parentUri` under `name`. */
export async function uploadRemote(
	localFileUri: string,
	parentUri: string,
	name: string,
): Promise<void> {
	const { config, path } = resolve(parentUri);
	await remoteFs().upload(config, fsPath(localFileUri), joinPath(path, name));
}

/** Throws (with the server's reason) if the share can't be reached with these details. */
export async function testShare(share: Share): Promise<void> {
	await remoteFs().testConnection(
		configOf(share),
		serverPath(share.root, "/"),
	);
}

/**
 * Copies a remote file into the app's cache so another app can open it.
 * Returns the file:// address of the copy. The copy of the previous file
 * opened this way is removed first.
 */
export async function downloadForOpen(
	uri: string,
	name: string,
): Promise<string> {
	const folder = new Directory(Paths.cache, "remote-open");
	try {
		if (folder.exists) folder.delete();
	} catch {
		/* an old copy that can't be removed isn't a reason to stop */
	}
	folder.create();
	const file = new File(folder, name);
	await downloadRemote(uri, file.uri);
	return file.uri;
}
