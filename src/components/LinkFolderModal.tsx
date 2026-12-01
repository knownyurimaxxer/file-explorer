import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
	ActivityIndicator,
	FlatList,
	Modal,
	Pressable,
	Text,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useI18n } from "../i18n/I18nContext";
import { loadFolders } from "../storage/media";
import { createFolder } from "../storage/operations";
import { remoteList } from "../storage/remote/api";
import { listShares } from "../storage/shares";
import { useTheme } from "../theme/ThemeContext";
import type { Place } from "../types";
import { newPairingId, type BackupPairing } from "../utils/backup";
import { feedback } from "../utils/feedback";
import { formatCount } from "../utils/format";
import { buildGalleries, type Gallery } from "../utils/galleries";
import { parseRemoteUri, remoteUri } from "../utils/remote";
import { makeBackupStyles, type BackupStyles } from "./backupStyles";
import MediaImage from "./MediaImage";
import NewFolderModal from "./NewFolderModal";

type Props = {
	visible: boolean;
	/** The storage devices (for their names). */
	places: Place[];
	onClose: () => void;
	/** The person linked a gallery of the phone to a folder of a share. */
	onLink: (pairing: BackupPairing) => void;
};

/**
 * Links a folder of the phone (a gallery) to a folder of a network share: first
 * the gallery is chosen, then the folder on the share (which can be made here).
 */
export default function LinkFolderModal({
	visible,
	places,
	onClose,
	onLink,
}: Props) {
	const theme = useTheme();
	const { t, locale } = useI18n();
	const insets = useSafeAreaInsets();
	const s = useMemo(() => makeBackupStyles(theme), [theme]);
	const [chosen, setChosen] = useState<Gallery | null>(null);
	const [galleries, setGalleries] = useState<Gallery[] | null>(null);

	const volumeLabel = useCallback(
		(volume: string): string => {
			if (volume === "primary") return t("place.internal");
			const place = places.find((p) => p.id === `volume:${volume}`);
			return place
				? (place.label ?? t(place.labelKey ?? "place.sd"))
				: volume;
		},
		[places, t],
	);
	const nameOf = (g: Gallery) =>
		g.kind === "camera" ? t("gallery.camera") : g.name;

	useEffect(() => {
		if (!visible) return;
		setChosen(null);
		setGalleries(null);
		let live = true;
		loadFolders()
			.then((folders) => {
				if (live) setGalleries(buildGalleries(folders, volumeLabel));
			})
			.catch(() => {
				if (live) setGalleries([]);
			});
		return () => {
			live = false;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [visible]);

	const finish = (remote: string) => {
		if (!chosen) return;
		onLink({
			id: newPairingId(),
			localKey: chosen.key,
			localName: nameOf(chosen),
			localKind: chosen.kind,
			localDirs: chosen.dirs,
			remote,
		});
		onClose();
	};

	return (
		<Modal
			visible={visible}
			animationType="slide"
			onRequestClose={() => (chosen ? setChosen(null) : onClose())}
			statusBarTranslucent
			navigationBarTranslucent
		>
			<View
				style={[
					s.root,
					{
						paddingTop: insets.top,
						paddingBottom: insets.bottom,
						paddingLeft: insets.left,
						paddingRight: insets.right,
					},
				]}
			>
				<View style={s.header}>
					<Text style={s.title} numberOfLines={1}>
						{chosen
							? t("backup.pickRemote")
							: t("backup.pickLocal")}
					</Text>
					<Pressable
						accessibilityRole="button"
						onPress={() => {
							feedback("up");
							if (chosen) setChosen(null);
							else onClose();
						}}
						style={s.doneBtn}
					>
						<Text style={s.doneText}>{t("common.cancel")}</Text>
					</Pressable>
				</View>

				{chosen ? (
					<RemoteFolderPicker onChoose={finish} s={s} />
				) : galleries === null ? (
					<View
						style={{
							flex: 1,
							alignItems: "center",
							justifyContent: "center",
						}}
					>
						<ActivityIndicator color={theme.accent} />
					</View>
				) : (
					<FlatList
						data={galleries}
						keyExtractor={(g) => g.key}
						contentContainerStyle={{ padding: 16, gap: 8 }}
						ListEmptyComponent={
							<Text style={s.empty}>
								{t("backup.noGalleries")}
							</Text>
						}
						renderItem={({ item: g }) => (
							<Pressable
								accessibilityRole="button"
								onPress={() => {
									feedback("place");
									setChosen(g);
								}}
								style={({ pressed }) => [
									s.row,
									{ gap: 12 },
									pressed && s.pressed,
								]}
							>
								<MediaImage
									path={g.cover}
									isVideo={g.coverIsVideo}
									date={g.newest}
									style={s.thumb}
								/>
								<View style={s.flex1}>
									<Text style={s.rowTitle} numberOfLines={1}>
										{nameOf(g)}
									</Text>
									<Text style={s.rowHint}>
										{t("gallery.count", {
											n: formatCount(g.count, locale),
										})}
									</Text>
								</View>
								<Ionicons
									name="chevron-forward"
									size={20}
									color={theme.text}
								/>
							</Pressable>
						)}
					/>
				)}
			</View>
		</Modal>
	);
}

type FolderRow = { name: string; uri: string };

/** Browses the shares' folders, to choose the one the photos go to. */
function RemoteFolderPicker({
	onChoose,
	s,
}: {
	onChoose: (uri: string) => void;
	s: BackupStyles;
}) {
	const theme = useTheme();
	const { t } = useI18n();
	/** The folder shown, or null for the list of shares. */
	const [current, setCurrent] = useState<string | null>(null);
	const [rows, setRows] = useState<FolderRow[]>([]);
	const [state, setState] = useState<"loading" | "ready" | "error">("ready");
	const [reload, setReload] = useState(0);
	const [newFolderOpen, setNewFolderOpen] = useState(false);

	useEffect(() => {
		if (current === null) {
			setRows(
				listShares().map((share) => ({
					name: share.name,
					uri: remoteUri(share.id),
				})),
			);
			setState("ready");
			return;
		}
		let live = true;
		setState("loading");
		remoteList(current)
			.then((entries) => {
				if (!live) return;
				setRows(
					entries
						.filter((e) => e.isDirectory)
						.map((e) => ({ name: e.name, uri: e.uri }))
						.sort((a, b) => a.name.localeCompare(b.name)),
				);
				setState("ready");
			})
			.catch(() => {
				if (!live) return;
				setRows([]);
				setState("error");
			});
		return () => {
			live = false;
		};
	}, [current, reload]);

	const up = () => {
		if (current === null) return;
		const parsed = parseRemoteUri(current);
		if (!parsed || parsed.path === "/") setCurrent(null);
		else setCurrent(current.replace(/\/[^/]*$/, ""));
	};

	const location = (() => {
		if (current === null) return t("backup.pickShares");
		const parsed = parseRemoteUri(current);
		const share = listShares().find((x) => x.id === parsed?.shareId);
		return `${share?.name ?? ""}${parsed && parsed.path !== "/" ? parsed.path : ""}`;
	})();

	return (
		<View style={{ flex: 1 }}>
			<Text
				style={[s.intro, { paddingHorizontal: 16 }]}
				numberOfLines={2}
			>
				{location}
			</Text>
			<FlatList
				data={rows}
				keyExtractor={(r) => r.uri}
				contentContainerStyle={{ padding: 16, gap: 8, flexGrow: 1 }}
				ListHeaderComponent={
					current !== null ? (
						<Pressable
							accessibilityRole="button"
							onPress={() => {
								feedback("up");
								up();
							}}
							style={({ pressed }) => [
								s.row,
								{ gap: 12, marginBottom: 8 },
								pressed && s.pressed,
							]}
						>
							<Ionicons
								name="arrow-up"
								size={20}
								color={theme.text}
							/>
							<Text style={s.rowTitle}>..</Text>
						</Pressable>
					) : undefined
				}
				ListEmptyComponent={
					state === "loading" ? (
						<ActivityIndicator
							color={theme.accent}
							style={{ marginTop: 24 }}
						/>
					) : state === "error" ? (
						<Text style={s.error}>{t("backup.pickError")}</Text>
					) : (
						<Text style={s.empty}>{t("backup.pickEmpty")}</Text>
					)
				}
				renderItem={({ item: r }) => (
					<Pressable
						accessibilityRole="button"
						onPress={() => {
							feedback("folder");
							setCurrent(r.uri);
						}}
						style={({ pressed }) => [
							s.row,
							{ gap: 12 },
							pressed && s.pressed,
						]}
					>
						<Ionicons
							name={
								current === null
									? "server-outline"
									: "folder-outline"
							}
							size={22}
							color={theme.text}
						/>
						<Text style={[s.rowTitle, s.flex1]} numberOfLines={1}>
							{r.name}
						</Text>
						<Ionicons
							name="chevron-forward"
							size={20}
							color={theme.text}
						/>
					</Pressable>
				)}
			/>
			{current !== null && (
				<View
					style={{
						flexDirection: "row",
						gap: 10,
						padding: 16,
						borderTopWidth: 1,
						borderTopColor: theme.text + "22",
					}}
				>
					<Pressable
						accessibilityRole="button"
						onPress={() => {
							feedback("action");
							setNewFolderOpen(true);
						}}
						style={[s.btn, s.btnGhost]}
					>
						<Text style={[s.btnText, s.btnGhostText]}>
							{t("folder.new")}
						</Text>
					</Pressable>
					<Pressable
						accessibilityRole="button"
						onPress={() => {
							feedback("action");
							onChoose(current);
						}}
						style={s.btn}
					>
						<Text style={s.btnText}>
							{t("backup.pickRemoteUse")}
						</Text>
					</Pressable>
				</View>
			)}
			<NewFolderModal
				visible={newFolderOpen}
				onClose={() => setNewFolderOpen(false)}
				onSubmit={async (name) => {
					if (current === null) return "failed";
					const result = await createFolder(current, name);
					if (result === "ok") setReload((n) => n + 1);
					return result;
				}}
			/>
		</View>
	);
}
