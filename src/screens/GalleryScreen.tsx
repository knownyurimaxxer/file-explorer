import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
	ActivityIndicator,
	Alert,
	BackHandler,
	FlatList,
	Pressable,
	RefreshControl,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import GalleryDetail from "../components/GalleryDetail";
import MediaImage from "../components/MediaImage";
import MediaViewer from "../components/MediaViewer";
import OperationModal from "../components/OperationModal";
import { INTERNAL_ROOT } from "../constants";
import { useFileOps } from "../hooks/useFileOps";
import type { GallerySources } from "../hooks/useGallerySources";
import {
	useHiddenGalleries,
	useMediaFolders,
	useRemoteFolders,
} from "../hooks/useGallery";
import { useI18n } from "../i18n/I18nContext";
import { needsAllFilesAccess, openAllFilesAccessSettings } from "../storage/fs";
import { forgetMedia, mediaAvailable } from "../storage/media";
import type { OpItem, OpResult } from "../storage/operations";
import { useTheme } from "../theme/ThemeContext";
import type { Place, Theme } from "../types";
import { feedback } from "../utils/feedback";
import { formatCount, readableOn } from "../utils/format";
import {
	buildGalleries,
	type Gallery,
	type MediaItem,
} from "../utils/galleries";
import { sourceOf } from "../utils/gallerySources";
import { baseName } from "../utils/paths";
import { isRemoteUri, parseRemoteUri } from "../utils/remote";
import { fsPath } from "../utils/volumes";

type Props = {
	/** The Gallery tab is the one showing. */
	active: boolean;
	/** The storage devices (for their names). */
	places: Place[];
	/** The folders of shares that are part of the Gallery. */
	gallerySources: GallerySources;
	/** The settings button, in the same place as on the other tabs. */
	onOpenSettings: () => void;
	/** Back from the list of galleries: go to the Files tab. */
	onExit: () => void;
};

const PAD = 12;

/** The Gallery tab: the galleries of every storage device, and inside one, its photos and videos by date. */
export default function GalleryScreen({
	active,
	places,
	gallerySources,
	onOpenSettings,
	onExit,
}: Props) {
	const theme = useTheme();
	const { t, locale } = useI18n();
	const insets = useSafeAreaInsets();
	const { width } = useWindowDimensions();
	const s = useMemo(() => makeStyles(theme), [theme]);

	const local = useMediaFolders(active);
	const [refreshes, setRefreshes] = useState(0);
	const remote = useRemoteFolders(active, gallerySources.sources, refreshes);
	const { loaded, error } = local;
	const folders = useMemo(
		() => [...local.folders, ...remote.folders],
		[local.folders, remote.folders],
	);
	const refresh = () => {
		local.refresh();
		setRefreshes((n) => n + 1);
	};
	const { hidden, setHidden } = useHiddenGalleries();
	const [showHidden, setShowHidden] = useState(false);
	const [openKey, setOpenKey] = useState<string | null>(null);
	const [viewer, setViewer] = useState<{
		items: readonly MediaItem[];
		index: number;
	} | null>(null);

	const volumeLabel = useCallback(
		(volume: string): string => {
			if (volume === "primary") return t("place.internal");
			if (volume.startsWith("share:"))
				return places.find((p) => p.id === volume)?.label ?? volume;
			const place = places.find((p) => p.id === `volume:${volume}`);
			return place
				? (place.label ?? t(place.labelKey ?? "place.sd"))
				: volume;
		},
		[places, t],
	);

	const galleries = useMemo(
		() => buildGalleries(folders, volumeLabel),
		[folders, volumeLabel],
	);
	const shown = useMemo(
		() =>
			showHidden
				? galleries
				: galleries.filter((g) => !hidden.has(g.key)),
		[galleries, hidden, showHidden],
	);
	const open = openKey
		? (galleries.find((g) => g.key === openKey) ?? null)
		: null;
	const nameOf = (g: Gallery) =>
		g.kind === "camera" ? t("gallery.camera") : g.name;

	// Back: out of a gallery, then out of the tab. (Inside the viewer, the viewer's own window handles it;
	// while pictures are selected, the gallery's own handler, registered after this one, runs first.)
	const exitRef = useRef(onExit);
	exitRef.current = onExit;
	useEffect(() => {
		if (!active) return;
		const sub = BackHandler.addEventListener("hardwareBackPress", () => {
			if (openKey) setOpenKey(null);
			else exitRef.current();
			return true;
		});
		return () => sub.remove();
	}, [active, openKey]);

	// Deleting. The questions and the progress are the Files tab's (useFileOps).
	// `pending` is what the running delete is about, for when it ends.
	const pending = useRef<{ items: OpItem[]; fromViewer: boolean }>({
		items: [],
		fromViewer: false,
	});
	const [detailReload, setDetailReload] = useState(0);
	const localRefresh = local.refresh;
	const onChanged = useCallback(
		(result?: OpResult) => {
			const { items, fromViewer } = pending.current;
			pending.current = { items: [], fromViewer: false };
			if (items.length === 0) return;
			// One picture deleted from the viewer: show the next one (or close the viewer if that was the last).
			if (
				fromViewer &&
				result?.done === 1 &&
				result.failures.length === 0
			) {
				const gone = items[0].uri;
				setViewer((v) => {
					if (!v) return v;
					const left = v.items.filter((m) => m.uri !== gone);
					return left.length > 0 ? { ...v, items: left } : null;
				});
			}
			// Android's media index has to hear about files that are gone; then everything is read again.
			const paths = items
				.filter((i) => !isRemoteUri(i.uri))
				.map((i) => fsPath(i.uri));
			const onShares = items.some((i) => isRemoteUri(i.uri));
			void (async () => {
				await forgetMedia(paths);
				localRefresh();
				setDetailReload((n) => n + 1);
				if (onShares) setRefreshes((n) => n + 1);
			})();
		},
		[localRefresh],
	);
	const ops = useFileOps({ currentUri: INTERNAL_ROOT, onChanged });

	/** Asks first (the standard question), then deletes. `onConfirmed` runs right before the work starts. */
	const deleteItems = (
		items: OpItem[],
		fromViewer: boolean,
		onConfirmed?: () => void,
	) => {
		ops.remove(items, () => {
			pending.current = { items, fromViewer };
			onConfirmed?.();
		});
	};

	/** What to call a folder added to the Gallery: its own name, or the share's when it is the share's top. */
	const sourceName = (source: string): string => {
		const parsed = parseRemoteUri(source);
		if (!parsed || parsed.path === "/")
			return volumeLabel(`share:${parsed?.shareId ?? ""}`);
		return baseName(source);
	};

	const onMenu = (g: Gallery) => {
		feedback("action");
		const isHidden = hidden.has(g.key);
		// A folder of a share belongs to a folder added to the Gallery: that one can be taken out.
		const source = isRemoteUri(g.dirs[0])
			? sourceOf(gallerySources.sources, g.dirs[0])
			: null;
		Alert.alert(nameOf(g), undefined, [
			{
				text: isHidden ? t("gallery.unhide") : t("gallery.hide"),
				onPress: () => setHidden(g.key, !isHidden),
			},
			...(source
				? [
						{
							text: t("gallery.removeSource", {
								name: sourceName(source),
							}),
							style: "destructive" as const,
							onPress: () => gallerySources.remove(source),
						},
					]
				: []),
			{ text: t("common.cancel"), style: "cancel" },
		]);
	};

	const cardWidth = (width - insets.left - insets.right - PAD * 3) / 2;

	const empty = (() => {
		if (!loaded)
			return <Text style={s.emptyText}>{t("files.loading")}</Text>;
		if (!mediaAvailable())
			return <Text style={s.emptyText}>{t("gallery.unavailable")}</Text>;
		if (error) return <Text style={s.emptyText}>{t("gallery.error")}</Text>;
		if (galleries.length > 0)
			return <Text style={s.emptyText}>{t("gallery.allHidden")}</Text>;
		return (
			<View style={s.emptyBox}>
				<Text style={s.emptyText}>{t("gallery.empty")}</Text>
				{needsAllFilesAccess() && (
					<>
						<Text style={s.emptyHint}>{t("files.accessHint")}</Text>
						<Pressable
							accessibilityRole="button"
							onPress={() => {
								feedback("action");
								openAllFilesAccessSettings();
							}}
							style={s.button}
						>
							<Text style={s.buttonText}>
								{t("files.accessButton")}
							</Text>
						</Pressable>
					</>
				)}
			</View>
		);
	})();

	return (
		<View style={s.root}>
			{!open && (
				<View style={s.top}>
					<Text style={s.title}>{t("tab.gallery")}</Text>
					<View style={s.right}>
						{remote.scanning && (
							<ActivityIndicator
								size="small"
								color={theme.accent}
							/>
						)}
						{(hidden.size > 0 || showHidden) && (
							<Pressable
								accessibilityRole="button"
								accessibilityLabel={
									showHidden
										? t("gallery.hideHidden")
										: t("gallery.showHidden")
								}
								hitSlop={8}
								onPress={() => {
									feedback("action");
									setShowHidden((v) => !v);
								}}
								style={s.icon}
							>
								<Ionicons
									name={
										showHidden ? "eye" : "eye-off-outline"
									}
									size={24}
									color={readableOn(theme.background)}
								/>
							</Pressable>
						)}
						<Pressable
							accessibilityRole="button"
							onPress={() => {
								feedback("settings");
								onOpenSettings();
							}}
							hitSlop={8}
							style={s.gear}
						>
							<Ionicons
								name="settings-outline"
								size={24}
								color={readableOn(theme.background)}
							/>
						</Pressable>
					</View>
				</View>
			)}

			{open ? (
				<GalleryDetail
					gallery={open}
					title={nameOf(open)}
					subtitle={t("gallery.count", {
						n: formatCount(open.count, locale),
					})}
					onBack={() => setOpenKey(null)}
					reloadKey={detailReload}
					onOpen={(items, index) => setViewer({ items, index })}
					onDelete={(items, onConfirmed) =>
						deleteItems(items, false, onConfirmed)
					}
				/>
			) : (
				<FlatList
					data={shown}
					numColumns={2}
					keyExtractor={(g) => g.key}
					columnWrapperStyle={{
						gap: PAD,
						paddingLeft: insets.left + PAD,
					}}
					contentContainerStyle={{
						paddingTop: 4,
						paddingBottom: 16,
						gap: PAD,
						flexGrow: 1,
					}}
					refreshControl={
						<RefreshControl
							refreshing={local.reloading && loaded}
							onRefresh={refresh}
							colors={[theme.accent]}
						/>
					}
					ListEmptyComponent={empty}
					renderItem={({ item: g }) => {
						const isHidden = hidden.has(g.key);
						return (
							<Pressable
								accessibilityRole="button"
								onPress={() => {
									feedback("place");
									setOpenKey(g.key);
								}}
								onLongPress={() => onMenu(g)}
								style={[
									{ width: cardWidth },
									isHidden && s.dim,
								]}
							>
								<MediaImage
									path={g.cover}
									isVideo={g.coverIsVideo}
									date={g.newest}
									style={{
										width: cardWidth,
										height: cardWidth,
										borderRadius: 14,
									}}
								/>
								{isHidden && (
									<View style={s.badge}>
										<Ionicons
											name="eye-off"
											size={14}
											color="#fff"
										/>
									</View>
								)}
								<Text style={s.cardTitle} numberOfLines={1}>
									{nameOf(g)}
								</Text>
								<Text style={s.cardCount}>
									{t("gallery.count", {
										n: formatCount(g.count, locale),
									})}
								</Text>
							</Pressable>
						);
					}}
				/>
			)}

			{viewer && (
				<MediaViewer
					items={viewer.items}
					startIndex={viewer.index}
					onClose={() => setViewer(null)}
					onDelete={(item) =>
						deleteItems(
							[
								{
									uri: item.uri,
									name: item.name,
									isDirectory: false,
								},
							],
							true,
						)
					}
				/>
			)}

			<OperationModal
				run={ops.run}
				onStop={ops.stop}
				onClose={ops.closeRun}
			/>
		</View>
	);
}

const makeStyles = (t: Theme) =>
	StyleSheet.create({
		root: { flex: 1, backgroundColor: t.background },
		// The same header as the Storage tab (and the same row height as the Files tab's search box),
		// so the title and the settings icon sit where they do on the other tabs.
		top: {
			flexDirection: "row",
			alignItems: "center",
			justifyContent: "space-between",
			paddingHorizontal: 14,
			paddingTop: 8,
			paddingBottom: 4,
			minHeight: 52,
		},
		title: {
			color: readableOn(t.background),
			fontSize: 22,
			fontWeight: "800",
		},
		right: { flexDirection: "row", alignItems: "center", gap: 8 },
		icon: { padding: 4 },
		// the negative margin pulls the icon itself to 15 from the edge (not its 4 of padding)
		gear: { padding: 4, marginRight: -4 },
		dim: { opacity: 0.5 },
		badge: {
			position: "absolute",
			top: 8,
			right: 8,
			padding: 5,
			borderRadius: 12,
			backgroundColor: "rgba(0,0,0,0.6)",
		},
		cardTitle: {
			color: readableOn(t.background),
			fontSize: 14,
			fontWeight: "700",
			marginTop: 6,
		},
		cardCount: {
			color: readableOn(t.background),
			opacity: 0.6,
			fontSize: 12,
		},
		emptyBox: { alignItems: "center", gap: 12, padding: 24 },
		emptyText: {
			color: readableOn(t.background),
			opacity: 0.7,
			textAlign: "center",
			padding: 24,
		},
		emptyHint: {
			color: readableOn(t.background),
			opacity: 0.6,
			textAlign: "center",
			fontSize: 13,
		},
		button: {
			backgroundColor: t.accent,
			borderRadius: 20,
			paddingHorizontal: 18,
			paddingVertical: 10,
		},
		buttonText: { color: readableOn(t.accent), fontWeight: "700" },
	});
