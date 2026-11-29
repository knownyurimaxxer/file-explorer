import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
	Image,
	type ImageStyle,
	type StyleProp,
	type ViewStyle,
	View,
} from "react-native";
import { videoThumbnail } from "../storage/media";
import { cachedRemoteFile } from "../storage/remote/cache";
import { useTheme } from "../theme/ThemeContext";
import { fileUriOfPath } from "../utils/galleries";
import { isRemoteUri } from "../utils/remote";

/** A photo on a share bigger than this is not fetched just to draw a thumbnail. */
const MAX_REMOTE_THUMB_BYTES = 30 * 1024 * 1024;

type Props = {
	/** Path of the photo or video; on a share, its remote:// address. */
	path: string;
	isVideo: boolean;
	/** On a share: the file's modified date (a changed file is fetched again). */
	date?: number;
	/** On a share: the file's size, when known. */
	bytes?: number;
	style: StyleProp<ImageStyle>;
};

/**
 * A small picture of a photo, or of the start of a video. Photos of a share
 * are fetched to the phone first; a video of a share has no picture (it would
 * mean fetching the whole video), so it shows a plain square with a camera mark.
 */
export default function MediaImage({
	path,
	isVideo,
	date = 0,
	bytes,
	style,
}: Props) {
	const theme = useTheme();
	const remote = isRemoteUri(path);
	const [thumb, setThumb] = useState<string | null>(null);

	useEffect(() => {
		setThumb(null);
		let live = true;
		if (!remote && isVideo) {
			videoThumbnail(path).then((uri) => {
				if (live) setThumb(uri);
			});
		} else if (
			remote &&
			!isVideo &&
			(bytes ?? 0) <= MAX_REMOTE_THUMB_BYTES
		) {
			cachedRemoteFile(path, date)
				.then((uri) => {
					if (live) setThumb(uri);
				})
				.catch(() => {});
		}
		return () => {
			live = false;
		};
	}, [path, isVideo, remote, date, bytes]);

	const uri = remote || isVideo ? thumb : fileUriOfPath(path);
	if (!uri) {
		return (
			<View
				style={[
					style as StyleProp<ViewStyle>,
					{
						backgroundColor: theme.card,
						alignItems: "center",
						justifyContent: "center",
					},
				]}
			>
				{remote && isVideo && (
					<Ionicons
						name="videocam"
						size={28}
						color={theme.text + "88"}
					/>
				)}
			</View>
		);
	}
	return (
		<Image
			source={{ uri }}
			style={[style, { backgroundColor: theme.card }]}
			resizeMode="cover"
			resizeMethod="resize"
			fadeDuration={0}
		/>
	);
}
