/**
 * The folders of network shares the person added to the Gallery. Each one
 * counts with everything below it. Plain TypeScript, so it can be tested on
 * its own.
 */
import { isInside, sameUri } from "./paths";

/** "source": added itself. "inside": part of the Gallery through a folder above it. "none": not in it. */
export type SourceStatus = "none" | "source" | "inside";

export function sourceStatus(
	sources: readonly string[],
	uri: string,
): SourceStatus {
	if (sources.some((s) => sameUri(s, uri))) return "source";
	if (sources.some((s) => isInside(uri, s))) return "inside";
	return "none";
}

/** The sources with `uri` added. The ones below it are dropped (it already covers them). */
export function withSource(sources: readonly string[], uri: string): string[] {
	if (sourceStatus(sources, uri) !== "none") return [...sources];
	return [...sources.filter((s) => !isInside(s, uri)), uri];
}

export function withoutSource(
	sources: readonly string[],
	uri: string,
): string[] {
	return sources.filter((s) => !sameUri(s, uri));
}

/** The source a folder belongs to, or null. */
export function sourceOf(
	sources: readonly string[],
	dir: string,
): string | null {
	return sources.find((s) => isInside(dir, s)) ?? null;
}
