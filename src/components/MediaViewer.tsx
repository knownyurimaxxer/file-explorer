import { Ionicons } from "@expo/vector-icons";
import { useVideoPlayer, VideoView } from "expo-video";
import { useCallback, useEffect, useState } from "react";
import {
	ActivityIndicator,
	Modal,
	Pressable,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useI18n } from "../i18n/I18nContext";
import { cachedRemoteFile } from "../storage/remote/cache";
import { feedback } from "../utils/feedback";
import type { MediaItem } from "../utils/galleries";
import { isRemoteUri } from "../utils/remote";
import ZoomableImage from "./ZoomableImage";

type Props = {
	items: readonly MediaItem[];
	startIndex: number;
	onClose: () => void;
	/** Delete this item (the caller asks first, then does it, and updates `items`). Without it there is no delete button. */
	onDelete?: (item: MediaItem) => void;
};

/**
 * The file:// address to show an item from. A file of a share is fetched
 * first: `uri` is null while that goes on, and `failed` if it could not be.
 */
function useLocalUri(item: MediaItem | undefined): {
	uri: string | null;
	failed: boolean;
} {
	const path = item?.path ?? "";
	const date = item?.date ?? 0;
	const remote = isRemoteUri(path);
	const [state, setState] = useState<{
		key: string;
		uri: string | null;
		failed: boolean;
	}>({ key: "", uri: null, failed: false });

	useEffect(() => {
		if (!remote) return;
		let live = true;
		cachedRemoteFile(path, date)
			.then((uri) => {
				if (live) setState({ key: path, uri, failed: false });
			})
			.catch(() => {
				if (live) setState({ key: path, uri: null, failed: true });
			});
		return () => {
			live = false;
		};
	}, [path, date, remote]);

	if (!item) return { uri: null, failed: false };
	if (!remote) return { uri: item.uri, failed: false };
	return state.key === path ? state : { uri: null, failed: false };
}

/** Full screen: photos you can zoom and flick through, videos you can play. */
export default function MediaViewer({
	items,
	startIndex,
	onClose,
	onDelete,
}: Props) {
	const { t, locale } = useI18n();
	const insets = useSafeAreaInsets();
	const { width, height } = useWindowDimensions();
	const [wanted, setIndex] = useState(startIndex);
	const [barVisible, setBarVisible] = useState(true);
	// When the item shown is deleted the list gets shorter: show the one that took its place (or the last).
	const index = Math.min(wanted, Math.max(0, items.length - 1));

	const item = items[index];
	const hasPrev = index > 0;
	const hasNext = index < items.length - 1;

	const go = useCallback(
		(direction: 1 | -1) => {
			setIndex((i) =>
				Math.min(items.length - 1, Math.max(0, i + direction)),
			);
			setBarVisible(true);
		},
		[items.length],
	);

	const local = useLocalUri(item);

	// The next photo of a share is fetched while this one is looked at.
	const next = items[index + 1];
	useEffect(() => {
		if (next && isRemoteUri(next.path) && !next.isVideo)
			cachedRemoteFile(next.path, next.date).catch(() => {});
	}, [next]);

	if (!item) return null;
	const showBar = barVisible || item.isVideo || !local.uri;

	let when = "";
	try {
		when = new Date(item.date).toLocaleString(locale, {
			dateStyle: "medium",
			timeStyle: "short",
		});
	} catch {
		when = new Date(item.date).toLocaleString();
	}

	return (
		<Modal
			visible
			animationType="fade"
			statusBarTranslucent
			onRequestClose={onClose}
		>
			<View style={styles.root}>
				{local.failed ? (
					<View style={styles.center}>
						<Text style={styles.error}>
							{t("gallery.loadError")}
						</Text>
					</View>
				) : !local.uri ? (
					<View style={styles.center}>
						<ActivityIndicator size="large" color="#fff" />
						<Text style={[styles.error, styles.loading]}>
							{t("files.opening", { name: item.name })}
						</Text>
					</View>
				) : item.isVideo ? (
					<VideoPage
						key={item.path}
						uri={local.uri}
						errorText={t("gallery.videoError")}
					/>
				) : (
					<ZoomableImage
						key={item.path}
						uri={local.uri}
						width={width}
						height={height}
						hasPrev={hasPrev}
						hasNext={hasNext}
						onTap={() => setBarVisible((v) => !v)}
						onSwipe={go}
					/>
				)}

				{showBar && (
					<View
						style={[styles.bar, { paddingTop: insets.top + 6 }]}
						pointerEvents="box-none"
					>
						<Pressable
							accessibilityRole="button"
							accessibilityLabel={t("gallery.close")}
							hitSlop={10}
							onPress={() => {
								feedback("up");
								onClose();
							}}
							style={styles.iconButton}
						>
							<Ionicons
								name="arrow-back"
								size={24}
								color="#fff"
							/>
						</Pressable>
						<View style={styles.titles} pointerEvents="none">
							<Text style={styles.title} numberOfLines={1}>
								{item.name}
							</Text>
							<Text style={styles.subtitle} numberOfLines={1}>
								{index + 1} / {items.length} · {when}
							</Text>
						</View>
						{onDelete && (
							<Pressable
								accessibilityRole="button"
								accessibilityLabel={t("action.delete")}
								hitSlop={10}
								onPress={() => {
									feedback("action");
									onDelete(item);
								}}
								style={styles.iconButton}
							>
								<Ionicons
									name="trash-outline"
									size={24}
									color="#FF6B6B"
								/>
							</Pressable>
						)}
					</View>
				)}

				{showBar && hasPrev && (
					<Pressable
						accessibilityRole="button"
						onPress={() => go(-1)}
						style={[styles.side, styles.sideLeft]}
					>
						<Ionicons name="chevron-back" size={26} color="#fff" />
					</Pressable>
				)}
				{showBar && hasNext && (
					<Pressable
						accessibilityRole="button"
						onPress={() => go(1)}
						style={[styles.side, styles.sideRight]}
					>
						<Ionicons
							name="chevron-forward"
							size={26}
							color="#fff"
						/>
					</Pressable>
				)}
			</View>
		</Modal>
	);
}

/** A video with the system's playback controls; it starts by itself. */
function VideoPage({ uri, errorText }: { uri: string; errorText: string }) {
	const [failed, setFailed] = useState(false);
	const player = useVideoPlayer({ uri }, (p) => {
		p.play();
	});

	useEffect(() => {
		const sub = player.addListener("statusChange", (e) => {
			if (e.status === "error") setFailed(true);
		});
		return () => sub.remove();
	}, [player]);

	if (failed) {
		return (
			<View style={styles.center}>
				<Text style={styles.error}>{errorText}</Text>
			</View>
		);
	}
	return (
		<VideoView
			player={player}
			style={styles.fill}
			nativeControls
			contentFit="contain"
		/>
	);
}

const styles = StyleSheet.create({
	root: { flex: 1, backgroundColor: "#000" },
	fill: { flex: 1 },
	center: {
		flex: 1,
		alignItems: "center",
		justifyContent: "center",
		padding: 24,
	},
	error: { color: "#fff", fontSize: 15, textAlign: "center" },
	loading: { marginTop: 16 },
	bar: {
		position: "absolute",
		top: 0,
		left: 0,
		right: 0,
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		paddingHorizontal: 12,
		paddingBottom: 12,
		backgroundColor: "rgba(0,0,0,0.45)",
	},
	iconButton: { padding: 4 },
	titles: { flex: 1 },
	title: { color: "#fff", fontSize: 15, fontWeight: "700" },
	subtitle: { color: "#fff", opacity: 0.75, fontSize: 12, marginTop: 1 },
	side: {
		position: "absolute",
		top: "50%",
		marginTop: -26,
		width: 44,
		height: 52,
		alignItems: "center",
		justifyContent: "center",
		borderRadius: 22,
		backgroundColor: "rgba(0,0,0,0.4)",
	},
	sideLeft: { left: 8 },
	sideRight: { right: 8 },
});
