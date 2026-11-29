import { useCallback, useEffect, useRef, useState } from "react";
import { getHiddenGalleries, setGalleryHidden } from "../storage/db";
import { loadFolders, loadMedia } from "../storage/media";
import { trimRemoteCache } from "../storage/remote/cache";
import { loadRemoteMedia, scanRemoteSource } from "../storage/remote/gallery";
import { getShare, subscribeShares } from "../storage/shares";
import type { MediaItem, NativeFolder } from "../utils/galleries";
import { isRemoteUri, parseRemoteUri } from "../utils/remote";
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
 * The folders with photos or videos found on the shares' folders added to the
 * Gallery. Walking a share takes time, so it happens when the tab is first
 * shown, when the added folders change and on a refresh, not every time the
 * tab is shown. Folders appear as they are found.
 */
export function useRemoteFolders(
	active: boolean,
	sources: readonly string[],
	refreshes: number,
) {
	const [folders, setFolders] = useState<NativeFolder[]>([]);
	const [scanning, setScanning] = useState(false);
	const [armed, setArmed] = useState(false);
	const [shareTick, setShareTick] = useState(0);
	const have = useRef(false);

	useEffect(() => {
		if (active) setArmed(true);
	}, [active]);
	// The shares load a moment after the app starts, and can be edited.
	useEffect(() => subscribeShares(() => setShareTick((n) => n + 1)), []);

	const key = `${sources.join("\n")}|${shareTick}|${refreshes}`;

	useEffect(() => {
		if (!armed) return;
		let cancelled = false;
		const usable = sources.filter((s) => {
			const parsed = parseRemoteUri(s);
			return parsed !== null && getShare(parsed.shareId) !== null;
		});
		if (usable.length === 0) {
			have.current = false;
			setFolders([]);
			setScanning(false);
			return;
		}
		setScanning(true);
		trimRemoteCache();
		// First scan: show folders as they turn up. Later scans keep the old list until they finish.
		const streaming = !have.current;
		const found: NativeFolder[] = [];
		(async () => {
			for (const source of usable) {
				await scanRemoteSource(
					source,
					(f) => {
						if (cancelled) return;
						found.push(f);
						if (streaming) setFolders([...found]);
					},
					() => cancelled,
				);
			}
		})().finally(() => {
			if (cancelled) return;
			have.current = true;
			setFolders(found);
			setScanning(false);
		});
		return () => {
			cancelled = true;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [armed, key]);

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
		const load = isRemoteUri(list[0])
			? loadRemoteMedia(list)
			: loadMedia(list);
		load.then((items) => {
			if (!cancelled)
				setState({ items: sortNewestFirst(items), loaded: true });
		}).catch(() => {
			if (!cancelled) setState({ items: [], loaded: true });
		});
		return () => {
			cancelled = true;
		};
	}, [dirsKey, version]);

	return state;
}
