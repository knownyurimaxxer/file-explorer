import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
	ActivityIndicator,
	BackHandler,
	FlatList,
	Pressable,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useGalleryMedia } from "../hooks/useGallery";
import { useSelection } from "../hooks/useSelection";
import { useI18n } from "../i18n/I18nContext";
import type { OpItem } from "../storage/operations";
import { useTheme } from "../theme/ThemeContext";
import type { Theme } from "../types";
import { feedback } from "../utils/feedback";
import { readableOn } from "../utils/format";
import type { Gallery, MediaItem } from "../utils/galleries";
import {
	buildTimeline,
	type Granularity,
	type TimelineRow,
} from "../utils/timeline";
import { SelectionActions } from "./ActionBars";
import MediaThumb from "./MediaThumb";
import SelectionHeader from "./SelectionHeader";

type Props = {
	gallery: Gallery;
	/** The gallery's name, and the line under it. */
	title: string;
	subtitle: string;
	onBack: () => void;
	/** Changes when something was deleted, so the list is read again. */
	reloadKey: number;
	/** The person tapped item number `index` of `items` (the whole gallery, newest first). */
	onOpen: (items: readonly MediaItem[], index: number) => void;
	/** Delete these (the caller asks first); `onConfirmed` runs right before the work starts. */
	onDelete: (items: OpItem[], onConfirmed: () => void) => void;
};

const GAP = 2;
const GRANULARITIES: {
	id: Granularity;
	label: "gallery.byDay" | "gallery.byMonth" | "gallery.byYear";
}[] = [
	{ id: "day", label: "gallery.byDay" },
	{ id: "month", label: "gallery.byMonth" },
	{ id: "year", label: "gallery.byYear" },
];

const asOpItem = (m: MediaItem): OpItem => ({
	uri: m.uri,
	name: m.name,
	isDirectory: false,
});

/** Inside a gallery: everything it holds, grouped by the day, the month or the year. Holding a picture selects, to delete several at once. */
export default function GalleryDetail({
	gallery,
	title: galleryName,
	subtitle,
	onBack,
	reloadKey,
	onOpen,
	onDelete,
}: Props) {
	const theme = useTheme();
	const { t, locale } = useI18n();
	const insets = useSafeAreaInsets();
	const { width } = useWindowDimensions();
	const s = useMemo(() => makeStyles(theme), [theme]);
	const onBg = readableOn(theme.background);
	const [granularity, setGranularity] = useState<Granularity>("day");
	const selection = useSelection();
	const { selecting, clear: clearSelection, toggle } = selection;

	const { items, loaded } = useGalleryMedia(
		gallery.dirs,
		`${gallery.count}:${gallery.newest}:${reloadKey}`,
	);

	// The back button ends the selection first.
	useEffect(() => {
		if (!selecting) return;
		const sub = BackHandler.addEventListener("hardwareBackPress", () => {
			clearSelection();
			return true;
		});
		return () => sub.remove();
	}, [selecting, clearSelection]);

	const usable = width - insets.left - insets.right;
	const columns = Math.max(3, Math.floor(usable / 118));
	const size = (usable - GAP * (columns - 1)) / columns;

	const { rows, headers } = useMemo(
		() => buildTimeline(items, granularity, columns),
		[items, granularity, columns],
	);

	const dateTitle = (ms: number): string => {
		const options: Intl.DateTimeFormatOptions =
			granularity === "day"
				? {
						weekday: "long",
						day: "numeric",
						month: "long",
						year: "numeric",
					}
				: granularity === "month"
					? { month: "long", year: "numeric" }
					: { year: "numeric" };
		try {
			return new Date(ms).toLocaleDateString(locale, options);
		} catch {
			return new Date(ms).toLocaleDateString(undefined, options);
		}
	};

	const allSelected =
		items.length > 0 && items.every((m) => selection.items.has(m.uri));

	const renderRow = ({ item: row }: { item: TimelineRow }) => {
		if (row.type === "header") {
			return (
				<View style={[s.header, { paddingLeft: insets.left + 12 }]}>
					<Text style={s.headerTitle}>{dateTitle(row.ms)}</Text>
					<Text style={s.headerCount}>{row.count}</Text>
				</View>
			);
		}
		return (
			<View style={[s.row, { paddingLeft: insets.left }]}>
				{items
					.slice(row.first, row.first + row.count)
					.map((media, k) => (
						<MediaThumb
							key={media.path}
							item={media}
							size={size}
							selecting={selecting}
							selected={selection.items.has(media.uri)}
							onPress={() => {
								if (selecting) {
									feedback("action");
									toggle(asOpItem(media));
								} else {
									feedback("file");
									onOpen(items, row.first + k);
								}
							}}
							onLongPress={() => {
								feedback("action");
								toggle(asOpItem(media));
							}}
						/>
					))}
			</View>
		);
	};

	return (
		<View style={s.root}>
			{selecting ? (
				<SelectionHeader
					count={selection.count}
					allSelected={allSelected}
					onCancel={clearSelection}
					onToggleAll={() =>
						allSelected
							? clearSelection()
							: selection.setAll(items.map(asOpItem))
					}
				/>
			) : (
				<View style={s.top}>
					<Text style={s.title} numberOfLines={1}>
						{galleryName}
					</Text>
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={t("gallery.close")}
						hitSlop={8}
						onPress={() => {
							feedback("up");
							onBack();
						}}
						style={s.close}
					>
						<Ionicons name="close" size={24} color={onBg} />
					</Pressable>
				</View>
			)}

			<View style={s.segments}>
				<View style={s.segmentGroup}>
					{GRANULARITIES.map((g) => (
						<Pressable
							key={g.id}
							accessibilityRole="button"
							onPress={() => {
								feedback("tab");
								setGranularity(g.id);
							}}
							style={[
								s.segment,
								granularity === g.id && s.segmentOn,
							]}
						>
							<Text
								style={[
									s.segmentText,
									granularity === g.id && s.segmentTextOn,
								]}
							>
								{t(g.label)}
							</Text>
						</Pressable>
					))}
				</View>
				<Text style={s.count}>{subtitle}</Text>
			</View>
			{!loaded ? (
				<View style={s.center}>
					<ActivityIndicator color={theme.accent} />
				</View>
			) : (
				<FlatList
					data={rows}
					extraData={selection.items}
					keyExtractor={(r) => r.key}
					renderItem={renderRow}
					stickyHeaderIndices={headers}
					initialNumToRender={12}
					windowSize={9}
					removeClippedSubviews
					contentContainerStyle={{ paddingBottom: 16 }}
				/>
			)}

			{selecting && (
				<SelectionActions
					onDelete={() =>
						onDelete([...selection.items.values()], clearSelection)
					}
				/>
			)}
		</View>
	);
}

const makeStyles = (t: Theme) =>
	StyleSheet.create({
		root: { flex: 1 },
		center: { flex: 1, alignItems: "center", justifyContent: "center" },
		// Exactly the Gallery list's header (and the Storage tab's): the title starts 14 from the
		// edge and the icon sits where the settings icon sits there.
		top: {
			flexDirection: "row",
			alignItems: "center",
			justifyContent: "space-between",
			gap: 12,
			paddingHorizontal: 14,
			paddingTop: 8,
			paddingBottom: 4,
			minHeight: 52,
		},
		title: {
			flex: 1,
			color: readableOn(t.background),
			fontSize: 22,
			fontWeight: "800",
		},
		// the negative margin pulls the icon itself to 15 from the edge (not its 4 of padding)
		close: { padding: 4, marginRight: -4 },
		segments: {
			flexDirection: "row",
			alignItems: "center",
			justifyContent: "space-between",
			paddingHorizontal: 14,
			paddingBottom: 8,
		},
		segmentGroup: { flexDirection: "row", gap: 8 },
		count: { color: readableOn(t.background), opacity: 0.6, fontSize: 13 },
		segment: {
			paddingHorizontal: 16,
			paddingVertical: 6,
			borderRadius: 16,
			borderWidth: 1,
			borderColor: t.accent,
		},
		segmentOn: { backgroundColor: t.accent },
		segmentText: { color: t.accent, fontWeight: "700", fontSize: 13 },
		segmentTextOn: { color: readableOn(t.accent) },
		header: {
			flexDirection: "row",
			alignItems: "baseline",
			justifyContent: "space-between",
			paddingRight: 12,
			paddingVertical: 8,
			backgroundColor: t.background,
		},
		headerTitle: {
			color: readableOn(t.background),
			fontSize: 15,
			fontWeight: "700",
			textTransform: "capitalize",
		},
		headerCount: {
			color: readableOn(t.background),
			opacity: 0.6,
			fontSize: 13,
		},
		row: { flexDirection: "row", gap: GAP, marginBottom: GAP },
	});
