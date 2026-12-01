import { useCallback, useEffect, useRef, useState } from "react";
import {
	getGalleryScans,
	getHiddenGalleries,
	putGalleryScan,
	setGalleryHidden,
} from "../storage/db";
import { loadFolders, loadMedia } from "../storage/media";
import { trimRemoteCache } from "../storage/remote/cache";
import { loadRemoteMedia, scanRemoteSource } from "../storage/remote/gallery";
import { listShares, subscribeShares } from "../storage/shares";
import type { MediaItem, NativeFolder } from "../utils/galleries";
import { isRemoteUri, remoteUri } from "../utils/remote";
import { sortNewestFirst } from "../utils/timeline";

/**
 * Every folder with photos or videos. It is read when the tab is shown (so
 * new photos appear), not while it stays hidden.
 */
export function useMediaFolders(active: boolean) {
	const [state, setState] = useState<{
		folders: NativeFolder[];
		loaded: boolean;
		error: boolean;
	}>({ folders: [], loaded: false, error: false });
	const [reloading, setReloading] = useState(false);
	const [tick, setTick] = useState(0);

	useEffect(() => {
		if (!active) return;
		let cancelled = false;
		setReloading(true);
		loadFolders()
			.then((folders) => {
				if (!cancelled)
					setState({ folders, loaded: true, error: false });
			})
			.catch(() => {
				if (!cancelled)
					setState((s) => ({ ...s, loaded: true, error: true }));
			})
			.finally(() => {
				if (!cancelled) setReloading(false);
			});
		return () => {
			cancelled = true;
		};
	}, [active, tick]);

	const refresh = useCallback(() => setTick((n) => n + 1), []);
	return { ...state, reloading, refresh };
}

/**
 * The folders with photos or videos found on the network shares, from each
 * share's start folder. Walking a share takes time, so the last result is
 * shown at once (it is saved) and a new walk replaces it when it finishes: it
 * happens when the tab is first shown, when the shares change and on a
 * refresh, not every time the tab is shown. On a first walk, folders appear as
 * they are found.
 */
export function useRemoteFolders(active: boolean, refreshes: number) {
	const [folders, setFolders] = useState<NativeFolder[]>([]);
	const [scanning, setScanning] = useState(false);
	const [armed, setArmed] = useState(false);
	const [shareTick, setShareTick] = useState(0);
	const have = useRef(false);

	useEffect(() => {
		if (active) setArmed(true);
	}, [active]);
	// The shares load a moment after the app starts, and can be added, edited or removed.
	useEffect(() => subscribeShares(() => setShareTick((n) => n + 1)), []);

	useEffect(() => {
		if (!armed) return;
		let cancelled = false;
		const sources = listShares().map((share) => remoteUri(share.id));
		if (sources.length === 0) {
			have.current = false;
			setFolders([]);
			setScanning(false);
			return;
		}
		setScanning(true);
		trimRemoteCache();
		(async () => {
			// What the last walk found is there at once, if this is the first look.
			if (!have.current) {
				const saved = await getGalleryScans();
				const known = sources.flatMap((s) => {
					try {
						return saved[s]
							? (JSON.parse(saved[s]) as NativeFolder[])
							: [];
					} catch {
						return [];
					}
				});
				if (cancelled) return;
				if (known.length > 0) {
					have.current = true;
					setFolders(known);
				}
			}
			const streaming = !have.current;
			const all: NativeFolder[] = [];
			for (const source of sources) {
				const found: NativeFolder[] = [];
				await scanRemoteSource(
					source,
					(f) => {
						if (cancelled) return;
						found.push(f);
						if (streaming) setFolders([...all, ...found]);
					},
					() => cancelled,
				);
				if (cancelled) return;
				all.push(...found);
				putGalleryScan(source, JSON.stringify(found)).catch(() => {});
			}
			have.current = true;
			setFolders(all);
		})().finally(() => {
			if (!cancelled) setScanning(false);
		});
		return () => {
			cancelled = true;
		};
	}, [armed, shareTick, refreshes]);

	return { folders, scanning };
}

/** The keys of the galleries the person hid, and a way to hide or show one. */
export function useHiddenGalleries() {
	const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());

	useEffect(() => {
		getHiddenGalleries().then((keys) => setHidden(new Set(keys)));
	}, []);

	const setOne = useCallback((key: string, value: boolean) => {
		setHidden((prev) => {
			const next = new Set(prev);
			if (value) next.add(key);
			else next.delete(key);
			return next;
		});
		setGalleryHidden(key, value).catch(() => {});
	}, []);

	return { hidden, setHidden: setOne };
}

/** The photos and videos of a gallery (all its folders), newest first. `version` changes when the gallery does. */
export function useGalleryMedia(dirs: readonly string[], version: string) {
	const [state, setState] = useState<{ items: MediaItem[]; loaded: boolean }>(
		{
			items: [],
			loaded: false,
		},
	);
	const dirsKey = dirs.join("\n");

	useEffect(() => {
		let cancelled = false;
		const list = dirsKey.split("\n");
		// A gallery linked to a folder of a share holds both kinds of folder.
		const onShare = list.filter(isRemoteUri);
		const onPhone = list.filter((d) => !isRemoteUri(d));
		Promise.all([
			onPhone.length > 0
				? loadMedia(onPhone)
				: Promise.resolve([] as MediaItem[]),
			onShare.length > 0
				? loadRemoteMedia(onShare).catch(() => [] as MediaItem[]) // the share can't be reached: the phone's part still shows
				: Promise.resolve([] as MediaItem[]),
		])
			.then(([a, b]) => {
				if (!cancelled)
					setState({
						items: sortNewestFirst([...a, ...b]),
						loaded: true,
					});
			})
			.catch(() => {
				if (!cancelled) setState({ items: [], loaded: true });
			});
		return () => {
			cancelled = true;
		};
	}, [dirsKey, version]);

	return state;
}
