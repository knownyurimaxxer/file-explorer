/**
 * The network shares the person has added. Everything but the password lives
 * in the app's database; passwords go in the system's secure store (Android's
 * Keystore). The shares are also kept in memory, so the rest of the app can
 * look one up without waiting.
 */
import * as SecureStore from "expo-secure-store";
import type { Share } from "../utils/remote";
import { deleteShareRow, getShareRows, putShareRow } from "./db";

const shares = new Map<string, Share>();
const listeners = new Set<() => void>();
let loading: Promise<void> | null = null;

const passwordKey = (id: string) => `share_pw_${id}`;
const notify = () => listeners.forEach((l) => l());

/** Called whenever a share is added, changed or removed (and after the first load). Returns the way to stop listening. */
export function subscribeShares(listener: () => void): () => void {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export const listShares = (): Share[] => [...shares.values()];
export const getShare = (id: string): Share | null => shares.get(id) ?? null;

/** Reads the saved shares (once; `force` reads them again). */
export function loadShares(force = false): Promise<void> {
	if (!loading || force) {
		loading = (async () => {
			const rows = await getShareRows();
			const next = new Map<string, Share>();
			for (const row of rows) {
				let password = "";
				try {
					password =
						(await SecureStore.getItemAsync(passwordKey(row.id))) ??
						"";
				} catch {
					/* the password can't be read: the share asks the server without one */
				}
				next.set(row.id, { ...row, password });
			}
			shares.clear();
			next.forEach((share, id) => shares.set(id, share));
			notify();
		})();
	}
	return loading;
}

/** Saves a new share or the changes to one. Throws if it can't be saved. */
export async function saveShare(share: Share): Promise<void> {
	if (share.password === "") {
		await SecureStore.deleteItemAsync(passwordKey(share.id));
	} else {
		await SecureStore.setItemAsync(passwordKey(share.id), share.password);
	}
	const { password: _password, ...row } = share;
	await putShareRow(row);
	shares.set(share.id, share);
	notify();
}

export async function removeShare(id: string): Promise<void> {
	await deleteShareRow(id);
	try {
		await SecureStore.deleteItemAsync(passwordKey(id));
	} catch {
		/* nothing more to clean up */
	}
	shares.delete(id);
	notify();
}

/** An id for a new share: letters and digits only (it ends up in addresses and storage keys). */
export const newShareId = (): string =>
	Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
