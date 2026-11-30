import { Ionicons } from "@expo/vector-icons";
import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme } from "../theme/ThemeContext";
import type { MediaItem } from "../utils/galleries";
import { formatDuration } from "../utils/timeline";
import MediaImage from "./MediaImage";

type Props = {
	item: MediaItem;
	size: number;
	/** Items are being selected: every square shows a tick circle. */
	selecting?: boolean;
	selected?: boolean;
	/** The same two functions for every square (so a square isn't redrawn for nothing): they get the item. */
	onPress: (item: MediaItem) => void;
	onLongPress?: (item: MediaItem) => void;
};

/** One square of the grid: the picture, and for a video a play mark with its length. */
function MediaThumb({
	item,
	size,
	selecting = false,
	selected = false,
	onPress,
	onLongPress,
}: Props) {
	const theme = useTheme();
	return (
		<Pressable
			accessibilityRole="imagebutton"
			accessibilityLabel={item.name}
			accessibilityState={{ selected }}
			onPress={() => onPress(item)}
			onLongPress={onLongPress ? () => onLongPress(item) : undefined}
			style={{ width: size, height: size }}
		>
			<MediaImage
				path={item.path}
				isVideo={item.isVideo}
				date={item.date}
				bytes={item.size}
				style={{ width: size, height: size }}
			/>
			{item.isVideo && (
				<View style={styles.badge}>
					<Ionicons name="play" size={11} color="#fff" />
					{item.duration > 0 && (
						<Text style={styles.badgeText}>
							{formatDuration(item.duration)}
						</Text>
					)}
				</View>
			)}
			{selected && <View style={styles.dim} pointerEvents="none" />}
			{selecting && (
				<View style={styles.tick} pointerEvents="none">
					<Ionicons
						name={selected ? "checkmark-circle" : "ellipse-outline"}
						size={24}
						color={selected ? theme.accent : "#ffffffcc"}
					/>
				</View>
			)}
		</Pressable>
	);
}

export default memo(MediaThumb);

const styles = StyleSheet.create({
	badge: {
		position: "absolute",
		right: 4,
		bottom: 4,
		flexDirection: "row",
		alignItems: "center",
		gap: 3,
		paddingHorizontal: 5,
		paddingVertical: 2,
		borderRadius: 8,
		backgroundColor: "rgba(0,0,0,0.6)",
	},
	badgeText: { color: "#fff", fontSize: 11, fontWeight: "600" },
	dim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.35)" },
	tick: {
		position: "absolute",
		top: 4,
		left: 4,
		borderRadius: 12,
		backgroundColor: "rgba(0,0,0,0.25)",
	},
});
