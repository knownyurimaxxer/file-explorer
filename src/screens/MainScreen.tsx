import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, BackHandler, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BusyModal from "../components/BusyModal";
import MediaViewer from "../components/MediaViewer";
import SettingsModal from "../components/SettingsModal";
import TabBar, { TabId } from "../components/TabBar";
import { APP_ID } from "../constants";
import { useBackup } from "../hooks/useBackup";
import { useBrowser } from "../hooks/useBrowser";
import { useExternalIntent } from "../hooks/useExternalIntent";
import { useI18n } from "../i18n/I18nContext";
import {
	cancelPick,
	completePick,
	getPickRequest,
	moveToBack,
	type PickRequest,
} from "../storage/appIntent";
import { requestLegacyReadAccess } from "../storage/fs";
import { loadMedia } from "../storage/media";
import type { OpItem } from "../storage/operations";
import { clearPickedFiles, downloadForPick } from "../storage/remote/cache";
import { useTheme } from "../theme/ThemeContext";
import type { Settings, Theme, UpdateSetting } from "../types";
import type { ExternalRequest } from "../utils/externalIntent";
import { feedback } from "../utils/feedback";
import { fileUriOfPath, type MediaItem } from "../utils/galleries";
import { providerUriFor } from "../utils/openUri";
import { isRemoteUri } from "../utils/remote";
import { sortNewestFirst } from "../utils/timeline";
import FilesScreen, { type PickerMode } from "./FilesScreen";
import GalleryScreen from "./GalleryScreen";
import StorageScreen from "./StorageScreen";

type Props = {
	settings: Settings;
	updateSetting: UpdateSetting;
	resetSettings: () => Promise<void>;
	/** Called once the first folder has been listed. */
	onFirstLoad: () => void;
};

/**
 * What to show for a photo or video another app asked to see: the photo
 * itself and, when its folder is known, the rest of that folder around it.
 */
async function viewerFor(
	request: Extract<ExternalRequest, { kind: "view-media" }>,
): Promise<{ items: readonly MediaItem[]; index: number }> {
	const single: MediaItem = {
		uri: request.uri,
		path: request.uri,
		name: request.name,
		date: Date.now(),
		size: 0,
		duration: 0,
		isVideo: request.isVideo,
	};
	if (request.path) {
		try {
			const dir = request.path.slice(0, request.path.lastIndexOf("/"));
			const siblings = sortNewestFirst(await loadMedia([dir]));
			const index = siblings.findIndex((m) => m.path === request.path);
			if (index >= 0) return { items: siblings, index };
		} catch {
			/* just the one photo then */
		}
	}
	return { items: [single], index: 0 };
}

/** The three tabs, the tab bar and the settings sheet. All tabs stay alive, so each keeps its place. */
export default function MainScreen({
	settings,
	updateSetting,
	resetSettings,
	onFirstLoad,
}: Props) {
	const theme = useTheme();
	const { t } = useI18n();
	const insets = useSafeAreaInsets();
	const s = useMemo(() => makeStyles(theme), [theme]);
	const browser = useBrowser(
		settings.showHidden,
		settings.sortBy,
		settings.sortDesc,
	);
	const [tab, setTab] = useState<TabId>("files");
	const [settingsOpen, setSettingsOpen] = useState(false);

	const backup = useBackup();

	// Other apps: a photo to show, a folder to open, files to choose.
	const external = useExternalIntent();
	const [pick, setPick] = useState<PickRequest | null>(null);
	const [viewer, setViewer] = useState<{
		items: readonly MediaItem[];
		index: number;
	} | null>(null);
	const [preparing, setPreparing] = useState<string | null>(null);

	useEffect(() => {
		if (browser.loaded) onFirstLoad();
	}, [browser.loaded, onFirstLoad]);

	// Android 10 and older ask for the ordinary read permission up front.
	const { refresh } = browser;
	useEffect(() => {
		requestLegacyReadAccess().then((granted) => {
			if (granted) refresh();
		});
	}, [refresh]);

	// On the Storage tab the back button returns to Files (Files handles its own).
	useEffect(() => {
		if (tab !== "storage" || settingsOpen) return;
		const sub = BackHandler.addEventListener("hardwareBackPress", () => {
			setTab("files");
			return true;
		});
		return () => sub.remove();
	}, [tab, settingsOpen]);

	const openSettings = useCallback(() => setSettingsOpen(true), []);
	const onAccessAsked = useCallback(
		() => updateSetting("accessAsked", true),
		[updateSetting],
	);
	const showFolder = useCallback(
		(uri: string) => {
			browser.open(uri);
			setTab("files");
		},
		[browser],
	);

	const { request, clear: clearRequest } = external;
	useEffect(() => {
		if (!request) return;
		clearRequest();
		if (request.kind === "open-folder") {
			showFolder(fileUriOfPath(request.path));
		} else if (request.kind === "pick") {
			clearPickedFiles();
			setSettingsOpen(false);
			setPick(
				getPickRequest() ?? {
					mimeTypes: [],
					multiple: false,
					caller: null,
				},
			);
			setTab("files");
		} else {
			void viewerFor(request).then(setViewer);
		}
	}, [request, clearRequest, showFolder]);

	/** The files chosen: handed to the app that asked (a file of a share is fetched first). */
	const finishPick = useCallback(
		async (items: OpItem[]) => {
			const uris: string[] = [];
			try {
				for (const item of items) {
					setPreparing(item.name);
					const local = isRemoteUri(item.uri)
						? await downloadForPick(item.uri, item.name)
						: item.uri;
					const content = providerUriFor(local, APP_ID);
					if (content) uris.push(content);
				}
				setPreparing(null);
				setPick(null);
				if (uris.length > 0) completePick(uris);
				else cancelPick();
			} catch (e) {
				setPreparing(null);
				feedback("error");
				Alert.alert(
					t("files.openFailedTitle"),
					String(e instanceof Error ? e.message : e).slice(0, 200),
				);
			}
		},
		[t],
	);
	const cancelPicking = useCallback(() => {
		setPick(null);
		cancelPick();
	}, []);
	const pickerMode = useMemo<PickerMode | null>(
		() =>
			pick
				? {
						mimeTypes: pick.mimeTypes,
						multiple: pick.multiple,
						onDone: finishPick,
						onCancel: cancelPicking,
					}
				: null,
		[pick, finishPick, cancelPicking],
	);

	const confirmReset = () => {
		feedback("action");
		Alert.alert(t("settings.resetTitle"), t("settings.resetBody"), [
			{ text: t("common.cancel"), style: "cancel" },
			{
				text: t("settings.resetButton"),
				style: "destructive",
				onPress: () => {
					resetSettings().catch((e) =>
						console.warn("Could not reset the settings", e),
					);
				},
			},
		]);
	};

	return (
		<View style={[s.root, { paddingTop: insets.top }]}>
			<View style={[s.pane, tab !== "files" && s.hidden]}>
				<FilesScreen
					browser={browser}
					active={tab === "files" && !settingsOpen}
					showHidden={settings.showHidden}
					sortBy={settings.sortBy}
					sortDesc={settings.sortDesc}
					onSortChange={(by, desc) => {
						updateSetting("sortBy", by);
						updateSetting("sortDesc", desc);
					}}
					accessAsked={settings.accessAsked}
					onAccessAsked={onAccessAsked}
					onOpenSettings={openSettings}
					picker={pickerMode}
				/>
			</View>
			<View style={[s.pane, tab !== "gallery" && s.hidden]}>
				<GalleryScreen
					active={tab === "gallery" && !settingsOpen}
					places={browser.places}
					showHidden={settings.showHidden}
					backup={backup}
					onOpenSettings={openSettings}
					onExit={() => setTab("files")}
				/>
			</View>
			<View style={[s.pane, tab !== "storage" && s.hidden]}>
				<StorageScreen
					onOpenFolder={showFolder}
					onOpenSettings={openSettings}
				/>
			</View>
			{!pick && <TabBar active={tab} onChange={setTab} />}
			<SettingsModal
				visible={settingsOpen}
				settings={settings}
				update={updateSetting}
				onResetAll={confirmReset}
				backup={backup}
				places={browser.places}
				onClose={() => setSettingsOpen(false)}
			/>
			{viewer && (
				<MediaViewer
					items={viewer.items}
					startIndex={viewer.index}
					onClose={() => {
						setViewer(null);
						moveToBack(); // back to the app that asked to see it
					}}
				/>
			)}
			<BusyModal
				visible={preparing !== null}
				text={t("files.opening", { name: preparing ?? "" })}
			/>
		</View>
	);
}

const makeStyles = (t: Theme) =>
	StyleSheet.create({
		root: { flex: 1, backgroundColor: t.background },
		pane: { flex: 1 },
		hidden: { display: "none" },
	});
