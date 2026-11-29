import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { INTERNAL_ROOT } from "../constants";
import { clearMetaCache, findPlaces, listFolder } from "../storage/fs";
import { listRemoteFolder } from "../storage/remote/api";
import { loadShares, subscribeShares } from "../storage/shares";
import type { Entry, Place } from "../types";
import { isInside, parentUri, sameUri, trimSlash } from "../utils/paths";
import { isRemoteUri } from "../utils/remote";
import type { SortBy } from "../utils/sorting";

type Listing = {
	entries: Entry[];
	/** The folder couldn't be read (no permission, or it is gone). */
	error: boolean;
	/** For a share: what the server or the phone said, to show under the error. */
	errorDetail: string;
	/** The first listing has been made. */
	loaded: boolean;
};

/**
 * Which folder the Files tab is showing, and what is in it. The listing is
 * read again when the app comes back to the foreground (the person may have
 * just allowed access, or added files from another app) and on request.
 */
export function useBrowser(
	showHidden: boolean,
	sortBy: SortBy,
	sortDesc: boolean,
) {
	const [uri, setUri] = useState(INTERNAL_ROOT);
	const [listing, setListing] = useState<Listing>({
		entries: [],
		error: false,
		errorDetail: "",
		loaded: false,
	});
	const listedUri = useRef("");
	const [tick, setTick] = useState(0);
	const [placesTick, setPlacesTick] = useState(0);

	// Places can change (an SD card goes in): look again on refresh.
	const places = useMemo<Place[]>(() => findPlaces(), [placesTick]);

	// The saved network shares: read them once, and look again whenever they change.
	useEffect(() => {
		loadShares().catch(() => {});
		return subscribeShares(() => setPlacesTick((n) => n + 1));
	}, []);

	useEffect(() => {
		clearMetaCache();
		if (isRemoteUri(uri)) {
			// A share is asked over the network, so it arrives later. On a refresh of
			// the same folder the old list stays until the new one is there.
			let cancelled = false;
			const sameFolder = listedUri.current === uri;
			listedUri.current = uri;
			setListing((l) =>
				sameFolder
					? { ...l, loaded: l.loaded }
					: {
							entries: [],
							error: false,
							errorDetail: "",
							loaded: false,
						},
			);
			listRemoteFolder(uri, showHidden, { by: sortBy, desc: sortDesc })
				.then((entries) => {
					if (!cancelled)
						setListing({
							entries,
							error: false,
							errorDetail: "",
							loaded: true,
						});
				})
				.catch((e: unknown) => {
					if (!cancelled)
						setListing({
							entries: [],
							error: true,
							errorDetail: String(
								e instanceof Error ? e.message : e,
							).slice(0, 200),
							loaded: true,
						});
				});
			return () => {
				cancelled = true;
			};
		}
		listedUri.current = uri;
		try {
			setListing({
				entries: listFolder(uri, showHidden, {
					by: sortBy,
					desc: sortDesc,
				}),
				error: false,
				errorDetail: "",
				loaded: true,
			});
		} catch {
			setListing({
				entries: [],
				error: true,
				errorDetail: "",
				loaded: true,
			});
		}
	}, [uri, tick, showHidden, sortBy, sortDesc]);

	useEffect(() => {
		const sub = AppState.addEventListener("change", (state) => {
			if (state === "active") {
				setTick((n) => n + 1);
				setPlacesTick((n) => n + 1);
			}
		});
		return () => sub.remove();
	}, []);

	// The top of the place we are in: internal storage, an SD card or a share.
	const root = useMemo(() => {
		const volume = places.find(
			(p) =>
				(p.id.startsWith("volume:") || p.id.startsWith("share:")) &&
				isInside(uri, p.uri),
		);
		return volume ? trimSlash(volume.uri) : INTERNAL_ROOT;
	}, [places, uri]);

	const open = useCallback((target: string) => setUri(trimSlash(target)), []);
	const canGoUp = !sameUri(uri, root);
	const up = useCallback(() => {
		if (!sameUri(uri, root)) setUri(parentUri(uri));
	}, [uri, root]);
	const refresh = useCallback(() => {
		setTick((n) => n + 1);
		setPlacesTick((n) => n + 1);
	}, []);

	return { uri, root, places, ...listing, canGoUp, open, up, refresh };
}
