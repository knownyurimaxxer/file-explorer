import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n/I18nContext";
import { getBackupJson, putBackupJson } from "../storage/db";
import { configureBackup } from "../storage/remote/native";
import { getShare, listShares, subscribeShares } from "../storage/shares";
import {
	DEFAULT_BACKUP,
	normalizeBackup,
	samePairing,
	toNativeConfig,
	type BackupConfig,
	type BackupPairing,
} from "../utils/backup";
import type { Gallery } from "../utils/galleries";
import { isRemoteUri } from "../utils/remote";

/**
 * What was set up for auto upload. Whenever it changes, or the shares do (a
 * password, an address), the native side is given the new setup: it is what
 * runs on schedule, even with the app closed.
 */
export function useBackup() {
	const { t } = useI18n();
	const [config, setConfig] = useState<BackupConfig>(DEFAULT_BACKUP);
	const [loaded, setLoaded] = useState(false);
	const [shareTick, setShareTick] = useState(0);
	const configRef = useRef(config);
	configRef.current = config;

	useEffect(() => {
		getBackupJson().then((json) => {
			let parsed: unknown = null;
			try {
				parsed = json ? JSON.parse(json) : null;
			} catch {
				/* unreadable: start from the defaults */
			}
			setConfig(normalizeBackup(parsed));
			setLoaded(true);
		});
	}, []);
	useEffect(() => subscribeShares(() => setShareTick((n) => n + 1)), []);

	// Passwords come from the saved shares, which load a moment after the start.
	// Only a setup that differs from the one last sent is sent: sending it replaces the scheduled run.
	const sent = useRef("");
	const sentSomething = useRef(false);
	useEffect(() => {
		if (!loaded) return;
		// Nothing set up (and nothing ever sent): there is nothing to tell the native side, so it isn't even touched.
		const inUse = config.enabled || config.pairings.length > 0;
		if (!inUse && !sentSomething.current) return;
		try {
			const json = toNativeConfig(config, getShare, {
				title: t("backup.notificationTitle"),
				text: t("backup.notificationText"),
			});
			if (json === sent.current) return;
			sent.current = json;
			sentSomething.current = true;
			configureBackup(json);
		} catch {
			/* the setup can't be sent now; it is sent again at the next change */
		}
	}, [config, loaded, shareTick, t]);

	/** Changes the setup (and saves it). */
	const update = useCallback((change: (c: BackupConfig) => BackupConfig) => {
		const next = change(configRef.current);
		configRef.current = next;
		setConfig(next);
		putBackupJson(JSON.stringify(next)).catch(() => {});
	}, []);

	const addPairing = useCallback(
		(pairing: BackupPairing) =>
			update((c) =>
				c.pairings.some((p) => samePairing(p, pairing))
					? c
					: { ...c, pairings: [...c.pairings, pairing] },
			),
		[update],
	);

	const removePairing = useCallback(
		(id: string) =>
			update((c) => ({
				...c,
				pairings: c.pairings.filter((p) => p.id !== id),
			})),
		[update],
	);

	/**
	 * The local folders of each linked gallery change (a card is put in, a new
	 * camera folder appears): keep the setup in step with the Gallery, which
	 * knows them. A gallery that has no local photos left keeps its last folders.
	 */
	const refreshFolders = useCallback(
		(galleries: readonly Gallery[]) => {
			const current = configRef.current;
			let changed = false;
			const pairings = current.pairings.map((p) => {
				const gallery = galleries.find((g) => g.key === p.localKey);
				if (!gallery) return p;
				const dirs = gallery.dirs.filter((d) => !isRemoteUri(d)).sort();
				if (
					dirs.length === 0 ||
					dirs.join("\n") === [...p.localDirs].sort().join("\n")
				)
					return p;
				changed = true;
				return { ...p, localDirs: dirs };
			});
			if (changed) update((c) => ({ ...c, pairings }));
		},
		[update],
	);

	return {
		config,
		loaded,
		update,
		addPairing,
		removePairing,
		refreshFolders,
	};
}

export type Backup = ReturnType<typeof useBackup>;

/** How many network shares there are (it changes as they are added and removed). */
export function useShareCount(): number {
	const [count, setCount] = useState(() => listShares().length);
	useEffect(() => {
		setCount(listShares().length);
		return subscribeShares(() => setCount(listShares().length));
	}, []);
	return count;
}
