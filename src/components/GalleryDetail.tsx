import { useMemo, useState } from "react";
import {
	ActivityIndicator,
	FlatList,
	Pressable,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useGalleryMedia } from "../hooks/useGallery";
import { useI18n } from "../i18n/I18nContext";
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
import MediaThumb from "./MediaThumb";

type Props = {
	gallery: Gallery;
	/** The person tapped item number `index` of `items` (the whole gallery, newest first). */
	onOpen: (items: readonly MediaItem[], index: number) => void;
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

/** Inside a gallery: everything it holds, grouped by the day, the month or the year. */
export default function GalleryDetail({ gallery, onOpen }: Props) {
	const theme = useTheme();
	const { t, locale } = useI18n();
	const insets = useSafeAreaInsets();
	const { width } = useWindowDimensions();
	const s = useMemo(() => makeStyles(theme), [theme]);
	const [granularity, setGranularity] = useState<Granularity>("day");

	const { items, loaded } = useGalleryMedia(
		gallery.dirs,
		`${gallery.count}:${gallery.newest}`,
	);

	const usable = width - insets.left - insets.right;
	const columns = Math.max(3, Math.floor(usable / 118));
	const size = (usable - GAP * (columns - 1)) / columns;

	const { rows, headers } = useMemo(
		() => buildTimeline(items, granularity, columns),
		[items, granularity, columns],
	);

	const title = (ms: number): string => {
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

	const renderRow = ({ item: row }: { item: TimelineRow }) => {
		if (row.type === "header") {
			return (
				<View style={[s.header, { paddingLeft: insets.left + 12 }]}>
					<Text style={s.headerTitle}>{title(row.ms)}</Text>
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
							onPress={() => {
								feedback("file");
								onOpen(items, row.first + k);
							}}
						/>
					))}
			</View>
		);
	};

	return (
		<View style={s.root}>
			<View style={s.segments}>
				{GRANULARITIES.map((g) => (
					<Pressable
						key={g.id}
						accessibilityRole="button"
						onPress={() => {
							feedback("tab");
							setGranularity(g.id);
						}}
						style={[s.segment, granularity === g.id && s.segmentOn]}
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
			{!loaded ? (
				<View style={s.center}>
					<ActivityIndicator color={theme.accent} />
				</View>
			) : (
				<FlatList
					data={rows}
					keyExtractor={(r) => r.key}
					renderItem={renderRow}
					stickyHeaderIndices={headers}
					initialNumToRender={12}
					windowSize={9}
					removeClippedSubviews
					contentContainerStyle={{ paddingBottom: 16 }}
				/>
			)}
		</View>
	);
}

const makeStyles = (t: Theme) =>
	StyleSheet.create({
		root: { flex: 1 },
		center: { flex: 1, alignItems: "center", justifyContent: "center" },
		segments: {
			flexDirection: "row",
			gap: 8,
			paddingHorizontal: 12,
			paddingBottom: 8,
		},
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
