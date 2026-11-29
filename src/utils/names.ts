import { extensionOf } from "./paths";

/**
 * A name that is free in a folder. `taken` holds the names already there, in
 * lower case (Android's storage doesn't tell "A.txt" and "a.txt" apart).
 * "photo.jpg" becomes "photo (1).jpg", "Books" becomes "Books (1)".
 */
export function uniqueName(
	name: string,
	isDirectory: boolean,
	taken: ReadonlySet<string>,
): string {
	if (!taken.has(name.toLowerCase())) return name;
	const ext = isDirectory ? "" : extensionOf(name);
	const dot = ext ? name.length - ext.length - 1 : name.length;
	const base = name.slice(0, dot);
	const tail = name.slice(dot); // ".jpg" with its own capitals, or ""
	for (let n = 1; ; n++) {
		const candidate = `${base} (${n})${tail}`;
		if (!taken.has(candidate.toLowerCase())) return candidate;
	}
}

export type FolderNameError = "empty" | "invalid" | "exists";

/**
 * Checks what the person typed as the name of a new folder. Spaces at the
 * ends are dropped. `taken` holds the names already in the folder, in lower
 * case (see uniqueName). A name that is taken is refused, not renumbered: the
 * person chose it on purpose.
 */
export function checkFolderName(
	raw: string,
	taken: ReadonlySet<string>,
): { ok: true; name: string } | { ok: false; error: FolderNameError } {
	const name = raw.trim();
	if (name === "") return { ok: false, error: "empty" };
	if (/[/\0]/.test(name) || name === "." || name === "..") {
		return { ok: false, error: "invalid" };
	}
	if (taken.has(name.toLowerCase())) return { ok: false, error: "exists" };
	return { ok: true, name };
}
