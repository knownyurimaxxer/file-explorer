import { Ionicons } from "@expo/vector-icons";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { formatCount, readableOn } from "../utils/format";
import type { Gallery, MediaItem } from "../utils/galleries";
import {
	buildTimeline,
	type Granularity,
	type TimelineRow,
} from "../utils/timeline";
import { SelectionActions } from "./ActionBars";
import MediaThumb from "./MediaThumb";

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
/** Every header and every row has a height known beforehand: the list never has to measure them while it scrolls. */
const HEADER_HEIGHT = 44;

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

type HeaderProps = {
	title: string;
	count: number;
	left: number;
	styles: Styles;
};

/** The title of a day, a month or a year, with how many items it holds. */
const DateHeader = memo(function DateHeader({
	title,
	count,
	left,
	styles: s,
}: HeaderProps) {
	return (
		<View style={[s.header, { paddingLeft: left + 14 }]}>
			<Text style={s.headerTitle} numberOfLines={1}>
				{title}
			</Text>
			<Text style={s.headerCount}>{count}</Text>
		</View>
	);
});

type RowProps = {
	items: readonly MediaItem[];
	first: number;
	count: number;
	size: number;
	left: number;
	selecting: boolean;
	selected: ReadonlyMap<string, OpItem>;
	onPress: (item: MediaItem) => void;
	onLongPress: (item: MediaItem) => void;
};

/** One row of squares. Redrawn only when its own props change, not on every scroll step. */
const GalleryRow = memo(function GalleryRow({
	items,
	first,
	count,
	size,
	left,
	selecting,
	selected,
	onPress,
	onLongPress,
}: RowProps) {
	return (
		<View
			style={{
				height: size + GAP,
				flexDirection: "row",
				alignItems: "flex-start",
				gap: GAP,
				paddingLeft: left,
			}}
		>
			{items.slice(first, first + count).map((media) => (
				<MediaThumb
					key={media.path}
					item={media}
					size={size}
					selecting={selecting}
					selected={selected.has(media.uri)}
					onPress={onPress}
					onLongPress={onLongPress}
				/>
			))}
		</View>
	);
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
	const { width, height } = useWindowDimensions();
	const s = useMemo(() => makeStyles(theme), [theme]);
	const onBg = readableOn(theme.background);
	const [granularity, setGranularity] = useState<Granularity>("day");
	const selection = useSelection();
	const { selecting, clear: clearSelection, toggle } = selection;

	const { items, loaded } = useGalleryMedia(
		gallery.dirs,
		`${gallery.count}:${gallery.newest}:${reloadKey}`,
	);

	// The parent makes a new onOpen every time it draws; the squares must not follow it.
	const openRef = useRef(onOpen);
	openRef.current = onOpen;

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
	const rowHeight = size + GAP;

	const { rows, headers } = useMemo(
		() => buildTimeline(items, granularity, columns),
		[items, granularity, columns],
	);

	// Where each row starts, so the list can place any of them without measuring the ones before.
	const offsets = useMemo(() => {
		const out: number[] = [];
		let y = 0;
		for (const row of rows) {
			out.push(y);
			y += row.type === "header" ? HEADER_HEIGHT : rowHeight;
		}
		return out;
	}, [rows, rowHeight]);

	// One formatter for the whole list (making one per title is slow).
	const formatter = useMemo(() => {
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
			return new Intl.DateTimeFormat(locale, options);
		} catch {
			return new Intl.DateTimeFormat(undefined, options);
		}
	}, [locale, granularity]);

	const allSelected =
		items.length > 0 && items.every((m) => selection.items.has(m.uri));

	const onThumbPress = useCallback(
		(media: MediaItem) => {
			if (selecting) {
				feedback("action");
				toggle(asOpItem(media));
			} else {
				feedback("file");
				openRef.current(items, items.indexOf(media));
			}
		},
		[selecting, toggle, items],
	);
	const onThumbLongPress = useCallback(
		(media: MediaItem) => {
			feedback("action");
			toggle(asOpItem(media));
		},
		[toggle],
	);

	const renderRow = useCallback(
		({ item: row }: { item: TimelineRow }) =>
			row.type === "header" ? (
				<DateHeader
					title={formatter.format(row.ms)}
					count={row.count}
					left={insets.left}
					styles={s}
				/>
			) : (
				<GalleryRow
					items={items}
					first={row.first}
					count={row.count}
					size={size}
					left={insets.left}
					selecting={selecting}
					selected={selection.items}
					onPress={onThumbPress}
					onLongPress={onThumbLongPress}
				/>
			),
		[
			formatter,
			insets.left,
			s,
			items,
			size,
			selecting,
			selection.items,
			onThumbPress,
			onThumbLongPress,
		],
	);

	return (
		<View style={s.root}>
			{/* One row for both states, so the title keeps its size and place when pictures are selected. */}
			<View style={s.top}>
				<Text style={s.title} numberOfLines={1}>
					{selecting
						? t("select.count", {
								n: formatCount(selection.count, locale),
							})
						: galleryName}
				</Text>
				<View style={s.topIcons}>
					{selecting && (
						<Pressable
							accessibilityRole="button"
							accessibilityLabel={t("select.all")}
							hitSlop={8}
							onPress={() => {
								feedback("action");
								if (allSelected) clearSelection();
								else selection.setAll(items.map(asOpItem));
							}}
							style={s.iconButton}
						>
							<Ionicons
								name={
									allSelected
										? "checkbox"
										: "checkbox-outline"
								}
								size={24}
								color={onBg}
							/>
						</Pressable>
					)}
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={
							selecting ? t("select.cancel") : t("gallery.close")
						}
						hitSlop={8}
						onPress={() => {
							feedback("up");
							if (selecting) clearSelection();
							else onBack();
						}}
						style={s.close}
					>
						<Ionicons name="close" size={24} color={onBg} />
					</Pressable>
				</View>
			</View>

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
					getItemLayout={(_, index) => ({
						length:
							rows[index].type === "header"
								? HEADER_HEIGHT
								: rowHeight,
						offset: offsets[index],
						index,
					})}
					stickyHeaderIndices={headers}
					initialNumToRender={Math.ceil(height / rowHeight) + 2}
					maxToRenderPerBatch={8}
					updateCellsBatchingPeriod={50}
					windowSize={7}
					// Not removeClippedSubviews: with sticky headers it makes rows and headers blink on Android.
					removeClippedSubviews={false}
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

type Styles = ReturnType<typeof makeStyles>;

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
		topIcons: { flexDirection: "row", alignItems: "center", gap: 4 },
		iconButton: { padding: 4 },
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
			height: HEADER_HEIGHT,
			flexDirection: "row",
			alignItems: "center",
			justifyContent: "space-between",
			paddingRight: 14,
			backgroundColor: t.background,
		},
		headerTitle: {
			flex: 1,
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
	});
