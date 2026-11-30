import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
	type ComponentRef,
} from "react";
import {
	ActivityIndicator,
	Alert,
	BackHandler,
	FlatList,
	Pressable,
	RefreshControl,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	useWindowDimensions,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { PasteBar, SelectionActions } from "../components/ActionBars";
import Chip from "../components/Chip";
import FileRow from "../components/FileRow";
import BusyModal from "../components/BusyModal";
import NewFolderModal from "../components/NewFolderModal";
import OperationModal from "../components/OperationModal";
import SelectionHeader from "../components/SelectionHeader";
import ShareModal from "../components/ShareModal";
import SortModal from "../components/SortModal";
import { useI18n } from "../i18n/I18nContext";
import { useBrowser } from "../hooks/useBrowser";
import { useFileOps } from "../hooks/useFileOps";
import { useFileSearch } from "../hooks/useFileSearch";
import { useSelection } from "../hooks/useSelection";
import {
	needsAllFilesAccess,
	openAllFilesAccessSettings,
	openFile,
	type OpenResult,
} from "../storage/fs";
import { INTERNAL_ROOT } from "../constants";
import type { OpItem } from "../storage/operations";
import { downloadForOpen } from "../storage/remote/api";
import { listShares, removeShare } from "../storage/shares";
import { useTheme } from "../theme/ThemeContext";
import type { Entry, Place, SearchHit, Theme } from "../types";
import { feedback } from "../utils/feedback";
import { matchesMime } from "../utils/externalIntent";
import { mimeOf } from "../utils/fileTypes";
import { formatCount, readableOn } from "../utils/format";
import { crumbsBelow, isInside, relativePath, sameUri } from "../utils/paths";
import { isRemoteUri, remoteUri, type Share } from "../utils/remote";
import type { SortBy } from "../utils/sorting";

type Props = {
	browser: ReturnType<typeof useBrowser>;
	/** This tab is the one on screen (only then does it answer the back button). */
	active: boolean;
	/** Show files and folders whose name starts with a dot (in the search; the folder list is handled by `browser`). */
	showHidden: boolean;
	/** How the folder list is ordered (the ordering itself is done by `browser`). */
	sortBy: SortBy;
	sortDesc: boolean;
	onSortChange: (by: SortBy, desc: boolean) => void;
	accessAsked: boolean;
	onAccessAsked: () => void;
	onOpenSettings: () => void;
	/** Another app asked for files: tapping a file chooses it (instead of opening it). */
	picker?: PickerMode | null;
};

/** The Files tab while another app is waiting for the person to choose files. */
export type PickerMode = {
	/** What the app accepts ("image/*", "application/pdf"); empty = anything. */
	mimeTypes: string[];
	multiple: boolean;
	/** The files chosen. */
	onDone: (items: OpItem[]) => void;
	onCancel: () => void;
};

const COLUMN_MIN_WIDTH = 360;
const MAX_COLUMNS = 3;

export default function FilesScreen({
	browser,
	active,
	showHidden,
	sortBy,
	sortDesc,
	onSortChange,
	accessAsked,
	onAccessAsked,
	onOpenSettings,
	picker = null,
}: Props) {
	const theme = useTheme();
	const { t, locale } = useI18n();
	const insets = useSafeAreaInsets();
	const { width } = useWindowDimensions();
	const s = useMemo(() => makeStyles(theme), [theme]);
	const onBg = readableOn(theme.background);
	const listRef = useRef<FlatList<Entry | SearchHit>>(null);
	const crumbsRef = useRef<ComponentRef<typeof ScrollView>>(null);
	const [query, setQuery] = useState("");
	const [sortOpen, setSortOpen] = useState(false);
	const [newFolderOpen, setNewFolderOpen] = useState(false);
	const [refreshing, setRefreshing] = useState(false);
	/** The share form: `share` is the one being edited (null = a new one). */
	const [shareForm, setShareForm] = useState<{ share: Share | null } | null>(
		null,
	);
	/** Name of the file being fetched from a share to be opened. */
	const [opening, setOpening] = useState<string | null>(null);

	const { uri, root, places, entries, error, canGoUp } = browser;
	const remoteHere = isRemoteUri(uri);
	// These two never change, so rows aren't redrawn just because the list state did.
	const { open: openFolder, up: goUp } = browser;
	// Searching walks folders of the phone; on a share it only filters the folder shown.
	const search = useFileSearch(uri, remoteHere ? "" : query, showHidden);
	const searching = search.active;
	// Files ticked while choosing several for another app.
	const [picked, setPicked] = useState<ReadonlyMap<string, OpItem>>(
		new Map(),
	);
	const pickMode = picker !== null;
	const pickMulti = pickMode && picker.multiple;
	useEffect(() => {
		if (!pickMode) setPicked(new Map());
	}, [pickMode]);
	const selection = useSelection();
	const { clear: clearSelection, toggle: toggleSelected } = selection;
	const { selecting } = selection;
	const ops = useFileOps({ currentUri: uri, onChanged: browser.refresh });

	const columns = Math.min(
		MAX_COLUMNS,
		Math.max(
			1,
			Math.floor((width - insets.left - insets.right) / COLUMN_MIN_WIDTH),
		),
	);

	// Moving to another folder clears the search and starts at the top.
	useEffect(() => {
		setQuery("");
		clearSelection();
		listRef.current?.scrollToOffset({ offset: 0, animated: false });
	}, [uri, clearSelection]);

	const crumbs = useMemo(() => crumbsBelow(uri, root), [uri, root]);
	useEffect(() => {
		const id = setTimeout(
			() => crumbsRef.current?.scrollToEnd({ animated: true }),
			50,
		);
		return () => clearTimeout(id);
	}, [crumbs]);

	// The chip of the place we are in: the deepest place that contains this folder.
	const activePlaceId = useMemo(() => {
		let best: { id: string; len: number } | null = null;
		for (const p of places)
			if (isInside(uri, p.uri) && (!best || p.uri.length > best.len))
				best = { id: p.id, len: p.uri.length };
		return best?.id ?? null;
	}, [places, uri]);

	// The back button: end the selection, clear the search, then go up a folder, then leave.
	useEffect(() => {
		if (!active) return;
		const sub = BackHandler.addEventListener("hardwareBackPress", () => {
			if (selecting) {
				clearSelection();
				return true;
			}
			if (query !== "") {
				setQuery("");
				return true;
			}
			if (canGoUp) {
				feedback("up");
				goUp();
				return true;
			}
			// At the top while choosing files for another app: nothing was chosen.
			if (picker) {
				picker.onCancel();
				return true;
			}
			return false;
		});
		return () => sub.remove();
	}, [active, selecting, clearSelection, query, canGoUp, goUp, picker]);

	const onPressEntry = useCallback(
		async (entry: Entry) => {
			if (picker) {
				if (entry.isDirectory) {
					feedback("folder");
					openFolder(entry.uri);
				} else if (picker.multiple) {
					feedback("action");
					setPicked((prev) => {
						const next = new Map(prev);
						if (next.has(entry.uri)) next.delete(entry.uri);
						else next.set(entry.uri, entry);
						return next;
					});
				} else {
					feedback("action");
					picker.onDone([entry]);
				}
				return;
			}
			if (selecting) {
				feedback("action");
				toggleSelected(entry);
				return;
			}
			if (entry.isDirectory) {
				feedback("folder");
				openFolder(entry.uri);
				return;
			}
			feedback("file");
			let result: OpenResult;
			if (isRemoteUri(entry.uri)) {
				setOpening(entry.name);
				try {
					const local = await downloadForOpen(entry.uri, entry.name);
					result = await openFile(local, entry.name);
				} catch (e) {
					result = {
						status: "error",
						detail: String(
							e instanceof Error ? e.message : e,
						).slice(0, 200),
					};
				} finally {
					setOpening(null);
				}
			} else {
				result = await openFile(entry.uri, entry.name);
			}
			if (result.status !== "ok") {
				feedback("error");
				Alert.alert(
					t("files.openFailedTitle"),
					result.status === "noApp"
						? t("files.noApp")
						: `${t("files.openError")}\n\n${result.detail}`,
				);
			}
		},
		[selecting, toggleSelected, openFolder, t, picker],
	);

	// Holding a row starts selecting with it; while selecting it ticks or unticks it.
	const onLongPressEntry = useCallback(
		(entry: Entry) => {
			if (picker) return; // choosing files: nothing to copy, move or delete here
			feedback("action");
			toggleSelected(entry);
		},
		[toggleSelected, picker],
	);

	const onAllowAccess = () => {
		feedback("action");
		onAccessAsked();
		openAllFilesAccessSettings();
	};

	/** The text of a place's chip: its own name (an SD card's label, a share's name) or the app's generic one. */
	const placeLabel = (p: Place | undefined): string =>
		p?.label ?? t(p?.labelKey ?? "place.internal");

	/** Holding a share's chip: change it or remove it. */
	const onShareMenu = (id: string) => {
		const share = listShares().find((x) => x.id === id);
		if (!share) return;
		feedback("action");
		Alert.alert(share.name, undefined, [
			{
				text: t("share.edit"),
				onPress: () => setShareForm({ share }),
			},
			{
				text: t("share.remove"),
				style: "destructive",
				onPress: () =>
					Alert.alert(
						t("share.remove"),
						t("share.removeBody", { name: share.name }),
						[
							{ text: t("common.cancel"), style: "cancel" },
							{
								text: t("share.remove"),
								style: "destructive",
								onPress: () => {
									if (isInside(uri, remoteUri(share.id)))
										browser.open(INTERNAL_ROOT);
									void removeShare(share.id);
								},
							},
						],
					),
			},
			{ text: t("common.cancel"), style: "cancel" },
		]);
	};

	const onRefresh = () => {
		feedback("refresh");
		setRefreshing(true);
		browser.refresh();
		setTimeout(() => setRefreshing(false), 400);
	};

	const showBanner =
		!remoteHere && needsAllFilesAccess() && (!accessAsked || error);
	const typed = query.trim().toLowerCase();
	const shown =
		remoteHere && typed
			? entries.filter((e) => e.name.toLowerCase().includes(typed))
			: entries;
	const listed: (Entry | SearchHit)[] = searching ? search.results : shown;
	// Choosing files: folders stay (to go through), files only if the asking app accepts them.
	const data: (Entry | SearchHit)[] = picker
		? listed.filter(
				(e) =>
					e.isDirectory ||
					matchesMime(picker.mimeTypes, mimeOf(e.name)),
			)
		: listed;
	const allSelected =
		data.length > 0 && data.every((e) => selection.items.has(e.uri));

	const renderItem = useCallback(
		({ item }: { item: Entry | SearchHit }) => {
			const hit = searching ? (item as SearchHit) : null;
			return (
				<View style={s.cell}>
					<FileRow
						entry={item}
						subtitle={
							hit
								? relativePath(hit.parentUri, uri) || undefined
								: undefined
						}
						onPress={onPressEntry}
						onLongPress={onLongPressEntry}
						selecting={
							pickMode
								? pickMulti && !item.isDirectory
								: selecting
						}
						selected={
							pickMode
								? picked.has(item.uri)
								: selection.items.has(item.uri)
						}
					/>
				</View>
			);
		},
		[
			searching,
			uri,
			onPressEntry,
			onLongPressEntry,
			selecting,
			selection.items,
			pickMode,
			pickMulti,
			picked,
			s,
		],
	);

	const header = (
		<View>
			{searching && (
				<View style={s.status}>
					{search.searching && (
						<ActivityIndicator size="small" color={theme.accent} />
					)}
					<Text style={s.statusText}>
						{search.searching
							? t("files.searching")
							: search.results.length === 0
								? t("files.noMatch")
								: search.truncated
									? t("files.foundMore", {
											n: formatCount(
												search.results.length,
												locale,
											),
										})
									: t("files.found", {
											n: formatCount(
												search.results.length,
												locale,
											),
										})}
					</Text>
				</View>
			)}
		</View>
	);

	const empty = searching ? null : (
		<View style={s.emptyBox}>
			<Ionicons
				name={error ? "lock-closed-outline" : "folder-open-outline"}
				size={40}
				color={onBg + "88"}
			/>
			<Text style={s.emptyText}>
				{!browser.loaded
					? t("files.loading")
					: error
						? remoteHere
							? `${t("files.remoteError")}${browser.errorDetail ? `\n${browser.errorDetail}` : ""}`
							: t("files.unreadable")
						: t("files.empty")}
			</Text>
			{browser.loaded && !remoteHere && needsAllFilesAccess() && (
				<>
					<Text style={s.emptyHint}>{t("files.accessHint")}</Text>
					<Pressable
						accessibilityRole="button"
						onPress={onAllowAccess}
						style={({ pressed }) => [
							s.accessBtn,
							pressed && s.pressed,
						]}
					>
						<Text style={s.accessBtnText}>
							{t("files.accessButton")}
						</Text>
					</Pressable>
				</>
			)}
		</View>
	);

	return (
		<View style={s.root}>
			{showBanner && (
				<Pressable
					accessibilityRole="button"
					onPress={onAllowAccess}
					style={s.banner}
				>
					<Text style={s.bannerText}>{t("files.accessBanner")}</Text>
				</Pressable>
			)}

			{picker && (
				<View style={s.pickBanner}>
					<Text style={s.pickTitle} numberOfLines={1}>
						{picker.multiple
							? t("picker.titleMany")
							: t("picker.title")}
					</Text>
					<Pressable
						accessibilityRole="button"
						onPress={() => {
							feedback("up");
							picker.onCancel();
						}}
						style={s.pickButton}
					>
						<Text style={s.pickButtonText}>
							{t("common.cancel")}
						</Text>
					</Pressable>
					{picker.multiple && (
						<Pressable
							accessibilityRole="button"
							disabled={picked.size === 0}
							onPress={() => {
								feedback("action");
								picker.onDone([...picked.values()]);
							}}
							style={[
								s.pickDone,
								picked.size === 0 && { opacity: 0.4 },
							]}
						>
							<Text style={s.pickDoneText}>
								{t("picker.done", {
									n: formatCount(picked.size, locale),
								})}
							</Text>
						</Pressable>
					)}
				</View>
			)}

			{selecting ? (
				<SelectionHeader
					count={selection.count}
					allSelected={allSelected}
					onCancel={clearSelection}
					onToggleAll={() =>
						allSelected ? clearSelection() : selection.setAll(data)
					}
				/>
			) : (
				<View style={s.searchRow}>
					<View style={s.searchBox}>
						<Ionicons
							name="search"
							size={18}
							color={theme.text + "88"}
						/>
						<TextInput
							style={s.searchInput}
							value={query}
							onChangeText={setQuery}
							placeholder={t("files.search")}
							placeholderTextColor={theme.text + "88"}
							autoCapitalize="none"
							autoCorrect={false}
							returnKeyType="search"
						/>
						{query !== "" && (
							<Pressable
								accessibilityRole="button"
								accessibilityLabel={t("files.clearSearch")}
								hitSlop={8}
								onPress={() => setQuery("")}
							>
								<Ionicons
									name="close-circle"
									size={18}
									color={theme.text + "88"}
								/>
							</Pressable>
						)}
					</View>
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
							color={onBg}
						/>
					</Pressable>
				</View>
			)}

			<ScrollView
				horizontal
				showsHorizontalScrollIndicator={false}
				style={s.chipsScroll}
				contentContainerStyle={s.chips}
			>
				{places.map((p) => (
					<Chip
						key={p.id}
						label={placeLabel(p)}
						active={p.id === activePlaceId && sameUri(uri, p.uri)}
						onPress={() => {
							feedback("place");
							browser.open(p.uri);
						}}
						onLongPress={
							p.id.startsWith("share:")
								? () => onShareMenu(p.id.slice("share:".length))
								: undefined
						}
					/>
				))}
				<Chip
					label="+"
					accessibilityLabel={t("share.add")}
					active={false}
					onPress={() => {
						feedback("action");
						setShareForm({ share: null });
					}}
				/>
			</ScrollView>

			<View style={s.pathRow}>
				<ScrollView
					ref={crumbsRef}
					horizontal
					showsHorizontalScrollIndicator={false}
					contentContainerStyle={s.crumbs}
				>
					<Pressable
						onPress={() => {
							if (!sameUri(uri, root)) {
								feedback("up");
								browser.open(root);
							}
						}}
					>
						<Text
							style={[
								s.crumb,
								crumbs.length === 0 && s.crumbLast,
							]}
						>
							{placeLabel(
								places.find((p) => sameUri(p.uri, root)) ??
									places[0],
							)}
						</Text>
					</Pressable>
					{crumbs.map((c, i) => (
						<View key={c.uri} style={s.crumbItem}>
							<Ionicons
								name="chevron-forward"
								size={14}
								color={onBg + "88"}
								style={{
									top: 2,
									left: 1,
								}}
							/>
							<Pressable
								onPress={() => {
									if (i < crumbs.length - 1) {
										feedback("up");
										browser.open(c.uri);
									}
								}}
							>
								<Text
									style={[
										s.crumb,
										i === crumbs.length - 1 && s.crumbLast,
									]}
								>
									{c.name}
								</Text>
							</Pressable>
						</View>
					))}
				</ScrollView>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={t("folder.new")}
					hitSlop={8}
					onPress={() => {
						feedback("action");
						setNewFolderOpen(true);
					}}
					style={s.newFolderBtn}
				>
					<View>
						<Ionicons
							name="folder-outline"
							size={24}
							color={onBg}
						/>
						<View style={s.newFolderPlus} pointerEvents="none">
							<Ionicons name="add" size={14} color={onBg} />
						</View>
					</View>
				</Pressable>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={t("sort.button")}
					hitSlop={8}
					onPress={() => {
						feedback("action");
						setSortOpen(true);
					}}
					style={s.sortBtn}
				>
					<Ionicons name="swap-vertical" size={22} color={onBg} />
				</Pressable>
			</View>

			<FlatList
				ref={listRef}
				key={columns}
				data={data}
				extraData={selection.items}
				numColumns={columns}
				keyExtractor={(item) => item.uri}
				renderItem={renderItem}
				ListHeaderComponent={header}
				ListEmptyComponent={empty ?? undefined}
				keyboardShouldPersistTaps="handled"
				keyboardDismissMode="on-drag"
				initialNumToRender={14}
				windowSize={7}
				contentContainerStyle={[
					s.list,
					{
						paddingLeft: Math.max(insets.left, 10),
						paddingRight: Math.max(insets.right, 10),
					},
				]}
				refreshControl={
					<RefreshControl
						refreshing={refreshing}
						onRefresh={onRefresh}
						tintColor={theme.accent}
						colors={[theme.accent]}
					/>
				}
			/>

			{selecting ? (
				<SelectionActions
					onCopy={() => {
						ops.copy([...selection.items.values()]);
						clearSelection();
					}}
					onMove={() => {
						ops.move([...selection.items.values()]);
						clearSelection();
					}}
					onDelete={() =>
						ops.remove(
							[...selection.items.values()],
							clearSelection,
						)
					}
				/>
			) : ops.clipboard ? (
				<PasteBar
					mode={ops.clipboard.mode}
					count={ops.clipboard.items.length}
					onPaste={ops.paste}
					onCancel={ops.cancelClipboard}
				/>
			) : null}

			<SortModal
				visible={sortOpen}
				sortBy={sortBy}
				sortDesc={sortDesc}
				onChange={onSortChange}
				onClose={() => setSortOpen(false)}
			/>

			<NewFolderModal
				visible={newFolderOpen}
				onSubmit={ops.createFolder}
				onClose={() => setNewFolderOpen(false)}
			/>

			<ShareModal
				visible={shareForm !== null}
				share={shareForm?.share ?? null}
				onClose={() => setShareForm(null)}
				onSaved={(saved) => {
					// A new share opens right away; a changed one reloads if it is the one shown.
					if (shareForm?.share === null)
						browser.open(remoteUri(saved.id));
					else browser.refresh();
				}}
			/>

			<BusyModal
				visible={opening !== null}
				text={t("files.opening", { name: opening ?? "" })}
			/>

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
		root: { flex: 1 },
		banner: {
			backgroundColor: "#FF4D4D",
			paddingVertical: 10,
			paddingHorizontal: 14,
		},
		bannerText: { color: "#FFFFFF", fontWeight: "600", fontSize: 13 },
		pickBanner: {
			flexDirection: "row",
			alignItems: "center",
			gap: 8,
			paddingHorizontal: 14,
			paddingVertical: 8,
			backgroundColor: t.card,
		},
		pickTitle: {
			flex: 1,
			color: readableOn(t.card),
			fontSize: 16,
			fontWeight: "700",
		},
		pickButton: { paddingHorizontal: 10, paddingVertical: 8 },
		pickButtonText: {
			color: readableOn(t.card),
			fontWeight: "600",
			fontSize: 14,
		},
		pickDone: {
			backgroundColor: t.accent,
			borderRadius: 18,
			paddingHorizontal: 16,
			paddingVertical: 8,
		},
		pickDoneText: {
			color: readableOn(t.accent),
			fontWeight: "700",
			fontSize: 14,
		},
		searchRow: {
			flexDirection: "row",
			alignItems: "center",
			gap: 8,
			paddingHorizontal: 14,
			paddingTop: 8,
		},
		searchBox: {
			flex: 1,
			flexDirection: "row",
			alignItems: "center",
			gap: 8,
			backgroundColor: t.card,
			borderRadius: 8,
			paddingHorizontal: 12,
			minHeight: 40,
		},
		searchInput: {
			flex: 1,
			color: t.text,
			fontSize: 15,
			paddingVertical: 10,
		},
		// the negative margin pulls the icon itself to 15 from the edge (not its 4 of padding)
		gear: { padding: 4, marginRight: -4 },
		chipsScroll: { flexShrink: 0, flexGrow: 0 },
		chips: {
			gap: 8,
			paddingHorizontal: 14,
			paddingTop: 8,
			paddingBottom: 10,
		},
		pathRow: {
			flexDirection: "row",
			alignItems: "center",
			gap: 8,
			paddingLeft: 14,
			paddingBottom: 8,
		},
		upBtn: {
			width: 28,
			height: 28,
			borderRadius: 14,
			backgroundColor: t.accent,
			alignItems: "center",
			justifyContent: "center",
		},
		newFolderBtn: { padding: 4 },
		// the plus sits inside the folder's body
		newFolderPlus: {
			...StyleSheet.absoluteFill,
			alignItems: "center",
			justifyContent: "center",
			top: 2,
		},
		// 10 + the icon button's 4 of padding: the icon sits 14 from the edge
		sortBtn: { padding: 4, marginRight: 10 },
		crumbs: { alignItems: "center", paddingRight: 14 },
		crumbItem: { flexDirection: "row", alignItems: "center", gap: 2 },
		crumb: {
			color: readableOn(t.background) + "BB",
			fontSize: 13,
			fontWeight: "600",
		},
		crumbLast: { color: readableOn(t.background), fontWeight: "800" },
		list: { paddingTop: 4, paddingBottom: 4, flexGrow: 1 },
		cell: { flex: 1, paddingHorizontal: 4 },
		status: {
			flexDirection: "row",
			alignItems: "center",
			gap: 8,
			paddingBottom: 10,
		},
		statusText: {
			color: readableOn(t.background) + "CC",
			fontSize: 13,
			fontWeight: "600",
		},
		emptyBox: {
			alignItems: "center",
			paddingTop: 48,
			gap: 10,
			paddingHorizontal: 24,
		},
		emptyText: {
			color: readableOn(t.background),
			fontWeight: "700",
			fontSize: 16,
			textAlign: "center",
		},
		emptyHint: {
			color: readableOn(t.background) + "BB",
			fontSize: 13,
			textAlign: "center",
		},
		accessBtn: {
			marginTop: 6,
			backgroundColor: t.accent,
			borderRadius: 18,
			paddingVertical: 10,
			paddingHorizontal: 20,
		},
		accessBtnText: { color: readableOn(t.accent), fontWeight: "700" },
		pressed: { opacity: 0.7 },
	});
