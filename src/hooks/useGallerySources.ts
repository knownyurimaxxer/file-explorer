import { useCallback, useEffect, useState } from "react";
import { getGallerySources, saveGallerySources } from "../storage/db";
import {
	sourceStatus,
	withoutSource,
	withSource,
	type SourceStatus,
} from "../utils/gallerySources";

/** What toggling a folder did: it was added, it was removed, or it was already in the Gallery through a folder above it. */
export type ToggleResult = "added" | "removed" | "included";

/** The folders of network shares that are part of the Gallery. */
export function useGallerySources() {
	const [sources, setSources] = useState<string[]>([]);

	useEffect(() => {
		getGallerySources().then(setSources);
	}, []);

	const update = useCallback((next: string[]) => {
		setSources(next);
		saveGallerySources(next).catch(() => {});
	}, []);

	const status = useCallback(
		(uri: string): SourceStatus => sourceStatus(sources, uri),
		[sources],
	);

	const toggle = useCallback(
		(uri: string): ToggleResult => {
			const current = sourceStatus(sources, uri);
			if (current === "inside") return "included";
			if (current === "source") {
				update(withoutSource(sources, uri));
				return "removed";
			}
			update(withSource(sources, uri));
			return "added";
		},
		[sources, update],
	);

	const remove = useCallback(
		(uri: string) => update(withoutSource(sources, uri)),
		[sources, update],
	);

	return { sources, status, toggle, remove };
}

export type GallerySources = ReturnType<typeof useGallerySources>;
