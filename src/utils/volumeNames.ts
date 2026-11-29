/**
 * The names storage devices give themselves (an SD card's label, a USB
 * drive's make) matched to the folders Android lists under /storage. Plain
 * TypeScript, so it can be tested on its own.
 */

/** One storage volume as Android's StorageManager describes it. */
export type NativeVolume = {
	uuid: string | null;
	/** Where it is mounted ("/storage/1A2B-3C4D"), when Android says. */
	path: string | null;
	/** The name Android shows for it ("SD card", "SanDisk Ultra"...). */
	description: string;
	primary: boolean;
	removable: boolean;
	state: string;
};

/** The folder name under /storage that a volume lives in. */
function folderOf(v: NativeVolume): string | null {
	if (v.path) {
		const name = v.path.replace(/\/+$/, "").split("/").pop();
		if (name) return name;
	}
	return v.uuid;
}

/**
 * The name to show for each folder of /storage that is a volume of its own.
 * Folders Android doesn't name are left out (the caller falls back to a
 * generic name). Two with the same name get a number: "Kingston", "Kingston 2".
 */
export function volumeLabels(
	folders: readonly string[],
	volumes: readonly NativeVolume[],
): Record<string, string> {
	const byFolder = new Map<string, NativeVolume>();
	for (const v of volumes) {
		if (v.primary) continue;
		const folder = folderOf(v);
		if (folder) byFolder.set(folder.toLowerCase(), v);
	}

	const named: { folder: string; label: string }[] = [];
	for (const folder of folders) {
		const label = byFolder.get(folder.toLowerCase())?.description?.trim();
		if (label) named.push({ folder, label });
	}

	const total = new Map<string, number>();
	for (const { label } of named)
		total.set(label, (total.get(label) ?? 0) + 1);

	const seen = new Map<string, number>();
	const labels: Record<string, string> = {};
	for (const { folder, label } of named) {
		if ((total.get(label) ?? 0) <= 1) {
			labels[folder] = label;
			continue;
		}
		const n = (seen.get(label) ?? 0) + 1;
		seen.set(label, n);
		labels[folder] = n === 1 ? label : `${label} ${n}`;
	}
	return labels;
}
