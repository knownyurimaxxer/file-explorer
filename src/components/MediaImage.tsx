import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
	Image,
	type ImageStyle,
	type StyleProp,
	type ViewStyle,
	View,
} from "react-native";
import { localThumbnail } from "../storage/media";
import { cachedRemoteFile } from "../storage/remote/cache";
import { requestThumb } from "../storage/thumbs";
import { useTheme } from "../theme/ThemeContext";
import { fileUriOfPath } from "../utils/galleries";
import { isRemoteUri } from "../utils/remote";
import { fsPath } from "../utils/volumes";

/** A photo on a share bigger than this is not fetched just to draw a small square. */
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
 * The address of the small picture to draw for a photo or video (for a share:
 * after fetching the file). It is a small copy made once and kept, so a grid
 * never has to load full-size photos. If the copy can't be made, the photo
 * itself is drawn; a video then has no picture.
 */
async function makeThumb(
	path: string,
	isVideo: boolean,
	date: number,
): Promise<string | null> {
	const remote = isRemoteUri(path);
	let localUri: string | null = null;
	let localPath = path;
	if (remote) {
		localUri = await cachedRemoteFile(path, date);
		localPath = fsPath(localUri);
	}
	try {
		return await localThumbnail(localPath, isVideo);
	} catch {
		return isVideo ? null : (localUri ?? fileUriOfPath(path));
	}
}

/**
 * A small picture of a photo, or of the start of a video. A video of a share
 * has no picture (it would mean fetching the whole video), so it shows a plain
 * square with a camera mark. The picture is asked for through a queue that
 * makes a few at a time and drops what scrolled out of sight.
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
	const wanted = !(
		remote &&
		(isVideo || (bytes ?? 0) > MAX_REMOTE_THUMB_BYTES)
	);
	const [shown, setShown] = useState<{ path: string; uri: string | null }>({
		path: "",
		uri: null,
	});

	useEffect(() => {
		if (!wanted) return;
		let live = true;
		const request = requestThumb(`${path}|${date}`, () =>
			makeThumb(path, isVideo, date),
		);
		request.promise.then((uri) => {
			if (live) setShown({ path, uri });
		});
		return () => {
			live = false;
			request.cancel();
		};
	}, [path, isVideo, date, wanted]);

	const uri = shown.path === path ? shown.uri : null;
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
