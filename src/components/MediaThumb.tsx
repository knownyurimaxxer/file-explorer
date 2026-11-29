import { Ionicons } from "@expo/vector-icons";
import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { MediaItem } from "../utils/galleries";
import { formatDuration } from "../utils/timeline";
import MediaImage from "./MediaImage";

type Props = { item: MediaItem; size: number; onPress: () => void };

/** One square of the grid: the picture, and for a video a play mark with its length. */
function MediaThumb({ item, size, onPress }: Props) {
	return (
		<Pressable
			accessibilityRole="imagebutton"
			accessibilityLabel={item.name}
			onPress={onPress}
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
					<Text style={styles.badgeText}>
						{formatDuration(item.duration)}
					</Text>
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
});
