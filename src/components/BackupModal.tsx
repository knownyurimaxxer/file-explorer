import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
	Alert,
	Modal,
	Pressable,
	ScrollView,
	Switch,
	Text,
	TextInput,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Backup } from "../hooks/useBackup";
import { useI18n } from "../i18n/I18nContext";
import { backupStatus } from "../storage/backup";
import { nativeAvailable, runBackupNow } from "../storage/remote/native";
import { listShares } from "../storage/shares";
import { useTheme } from "../theme/ThemeContext";
import type { Place } from "../types";
import {
	MIN_AGE_LIMITS,
	nextRunAt,
	type BackupPairing,
	type BackupStatus,
} from "../utils/backup";
import { feedback } from "../utils/feedback";
import { parseRemoteUri } from "../utils/remote";
import { makeBackupStyles } from "./backupStyles";
import LinkFolderModal from "./LinkFolderModal";

type Props = {
	visible: boolean;
	onClose: () => void;
	backup: Backup;
	/** The storage devices (for their names). */
	places: Place[];
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Sets up moving old photos and videos from folders of the phone to folders of a network share, on a schedule. */
export default function BackupModal({
	visible,
	onClose,
	backup,
	places,
}: Props) {
	const theme = useTheme();
	const { t, locale } = useI18n();
	const insets = useSafeAreaInsets();
	const s = useMemo(() => makeBackupStyles(theme), [theme]);
	const { config, update, addPairing, removePairing } = backup;
	const [linkOpen, setLinkOpen] = useState(false);
	const [status, setStatus] = useState<BackupStatus | null>(null);
	const [queued, setQueued] = useState(false);
	const [ageText, setAgeText] = useState(String(config.minAgeHours));

	// What the last run did: read now and every few seconds while this screen is open.
	useEffect(() => {
		if (!visible) return;
		const read = () => setStatus(backupStatus());
		read();
		const timer = setInterval(read, 3000);
		return () => clearInterval(timer);
	}, [visible]);
	useEffect(() => {
		if (status?.running) setQueued(false);
	}, [status?.running]);
	useEffect(
		() => setAgeText(String(config.minAgeHours)),
		[config.minAgeHours],
	);

	const format = (
		ms: number,
		options: Intl.DateTimeFormatOptions,
	): string => {
		try {
			return new Intl.DateTimeFormat(locale, options).format(ms);
		} catch {
			return new Intl.DateTimeFormat(undefined, options).format(ms);
		}
	};
	// 2024-01-01 was a Monday: day 1 of the week is that date, and so on.
	const weekdayName = (day: number, style: "short" | "long") =>
		format(new Date(2024, 0, day).getTime(), { weekday: style });

	const shareName = (pairing: BackupPairing): string => {
		const parsed = parseRemoteUri(pairing.remote);
		const share = listShares().find((x) => x.id === parsed?.shareId);
		return `${share?.name ?? "?"}${parsed && parsed.path !== "/" ? parsed.path : ""}`;
	};

	const setEnabled = (value: boolean) => {
		if (value && config.pairings.length === 0) {
			Alert.alert(t("backup.title"), t("backup.enableNeedsLink"));
			return;
		}
		feedback("action");
		update((c) => ({ ...c, enabled: value }));
	};

	const commitAge = () => {
		const n = Math.round(Number(ageText));
		const value = Number.isFinite(n)
			? Math.min(MIN_AGE_LIMITS.max, Math.max(MIN_AGE_LIMITS.min, n))
			: config.minAgeHours;
		setAgeText(String(value));
		if (value !== config.minAgeHours)
			update((c) => ({ ...c, minAgeHours: value }));
	};

	const confirmUnlink = (pairing: BackupPairing) => {
		feedback("action");
		Alert.alert(
			t("backup.unlink"),
			t("backup.unlinkBody", { name: pairing.localName }),
			[
				{ text: t("common.cancel"), style: "cancel" },
				{
					text: t("backup.unlink"),
					style: "destructive",
					onPress: () => removePairing(pairing.id),
				},
			],
		);
	};

	const lastRun = (() => {
		if (!status || status.lastRunAt === 0) return t("backup.never");
		const when = format(status.lastRunAt, {
			dateStyle: "medium",
			timeStyle: "short",
		});
		return t("backup.lastRun", {
			when,
			n: String(status.uploaded),
			failed: String(status.failed),
		});
	})();
	const problem = (() => {
		if (!status) return null;
		if (status.message === "no_access") return t("backup.noAccess");
		if (status.message.startsWith("error:"))
			return t("backup.errorMsg", { detail: status.message.slice(6) });
		if (status.message === "stopped") return t("backup.stopped");
		return null;
	})();

	const nextRun = nextRunAt(Date.now(), config.weekday, config.hour);

	return (
		<Modal
			visible={visible}
			animationType="slide"
			onRequestClose={onClose}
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
					<Text style={s.title}>{t("backup.title")}</Text>
					<Pressable
						accessibilityRole="button"
						onPress={() => {
							feedback("done");
							onClose();
						}}
						style={s.doneBtn}
					>
						<Text style={s.doneText}>{t("common.done")}</Text>
					</Pressable>
				</View>

				<ScrollView
					contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
					keyboardShouldPersistTaps="handled"
				>
					<Text style={s.intro}>{t("backup.intro")}</Text>
					{!nativeAvailable() && (
						<Text style={s.error}>{t("share.unavailable")}</Text>
					)}

					<View style={[s.row, { marginTop: 12 }]}>
						<View style={[s.flex1, { paddingRight: 12 }]}>
							<Text style={s.rowTitle}>{t("backup.enable")}</Text>
						</View>
						<Switch
							value={config.enabled}
							onValueChange={setEnabled}
							trackColor={{
								true: theme.accent,
								false: "#88888888",
							}}
						/>
					</View>

					<Text style={[s.section, { marginTop: 24 }]}>
						{t("backup.linked")}
					</Text>
					<View style={s.card}>
						{config.pairings.length === 0 && (
							<Text style={[s.rowHint, { padding: 14 }]}>
								{t("backup.noLinked")}
							</Text>
						)}
						{config.pairings.map((p, i) => (
							<View
								key={p.id}
								style={[s.cardRow, i > 0 && s.cardRowBorder]}
							>
								<View style={s.flex1}>
									<Text style={s.rowTitle} numberOfLines={1}>
										{p.localName}
									</Text>
									<Text style={s.rowHint} numberOfLines={1}>
										→ {shareName(p)}
									</Text>
								</View>
								<Pressable
									accessibilityRole="button"
									accessibilityLabel={t("backup.unlink")}
									hitSlop={8}
									onPress={() => confirmUnlink(p)}
								>
									<Ionicons
										name="trash-outline"
										size={22}
										color="#D64545"
									/>
								</Pressable>
							</View>
						))}
					</View>
					<Pressable
						accessibilityRole="button"
						onPress={() => {
							feedback("action");
							setLinkOpen(true);
						}}
						style={[s.btn, { marginTop: 12 }]}
					>
						<Text style={s.btnText}>{t("backup.link")}</Text>
					</Pressable>

					<Text style={[s.section, { marginTop: 24 }]}>
						{t("backup.schedule")}
					</Text>
					<View style={[s.card, { padding: 14 }]}>
						<Text style={s.rowTitle}>{t("backup.day")}</Text>
						<View style={s.chips}>
							{[1, 2, 3, 4, 5, 6, 7].map((day) => (
								<Pressable
									key={day}
									accessibilityRole="button"
									accessibilityState={{
										selected: config.weekday === day,
									}}
									onPress={() => {
										feedback("tab");
										update((c) => ({ ...c, weekday: day }));
									}}
									style={[
										s.chip,
										config.weekday === day && s.chipOn,
									]}
								>
									<Text
										style={[
											s.chipText,
											config.weekday === day &&
												s.chipTextOn,
										]}
									>
										{weekdayName(day, "short")}
									</Text>
								</Pressable>
							))}
						</View>

						<View
							style={[
								s.cardRowBorder,
								{
									marginTop: 14,
									paddingTop: 14,
									flexDirection: "row",
									alignItems: "center",
								},
							]}
						>
							<Text style={[s.rowTitle, s.flex1]}>
								{t("backup.time")}
							</Text>
							<View style={s.stepper}>
								<Pressable
									accessibilityRole="button"
									hitSlop={8}
									onPress={() => {
										feedback("tab");
										update((c) => ({
											...c,
											hour: (c.hour + 23) % 24,
										}));
									}}
									style={s.stepButton}
								>
									<Ionicons
										name="remove-circle-outline"
										size={28}
										color={theme.accent}
									/>
								</Pressable>
								<Text style={s.stepValue}>
									{pad(config.hour)}:00
								</Text>
								<Pressable
									accessibilityRole="button"
									hitSlop={8}
									onPress={() => {
										feedback("tab");
										update((c) => ({
											...c,
											hour: (c.hour + 1) % 24,
										}));
									}}
									style={s.stepButton}
								>
									<Ionicons
										name="add-circle-outline"
										size={28}
										color={theme.accent}
									/>
								</Pressable>
							</View>
						</View>

						<View
							style={[
								s.cardRowBorder,
								{ marginTop: 14, paddingTop: 14 },
							]}
						>
							<View
								style={{
									flexDirection: "row",
									alignItems: "center",
								}}
							>
								<Text style={[s.rowTitle, s.flex1]}>
									{t("backup.minAge")}
								</Text>
								<TextInput
									value={ageText}
									onChangeText={(text) =>
										setAgeText(text.replace(/[^0-9]/g, ""))
									}
									onBlur={commitAge}
									onSubmitEditing={commitAge}
									keyboardType="number-pad"
									maxLength={5}
									style={s.input}
								/>
							</View>
							<Text style={s.rowHint}>
								{t("backup.minAgeHint")}
							</Text>
						</View>
					</View>

					<Text style={[s.section, { marginTop: 24 }]}>
						{t("backup.network")}
					</Text>
					<View style={s.row}>
						<View style={[s.flex1, { paddingRight: 12 }]}>
							<Text style={s.rowTitle}>
								{t("backup.cellular")}
							</Text>
							<Text style={s.rowHint}>
								{t("backup.cellularHint")}
							</Text>
						</View>
						<Switch
							value={config.cellular}
							onValueChange={(v) => {
								feedback("action");
								update((c) => ({ ...c, cellular: v }));
							}}
							trackColor={{
								true: theme.accent,
								false: "#88888888",
							}}
						/>
					</View>

					<Text style={[s.section, { marginTop: 24 }]}>
						{t("backup.status")}
					</Text>
					<View style={[s.card, { padding: 14 }]}>
						<Text style={s.rowTitle}>
							{status?.running
								? t("backup.running")
								: queued
									? t("backup.queued")
									: lastRun}
						</Text>
						{problem && <Text style={s.error}>{problem}</Text>}
						{config.enabled && config.pairings.length > 0 && (
							<Text style={s.rowHint}>
								{t("backup.next", {
									when: format(nextRun, {
										weekday: "long",
										hour: "2-digit",
										minute: "2-digit",
									}),
								})}
							</Text>
						)}
						<Pressable
							accessibilityRole="button"
							disabled={
								config.pairings.length === 0 ||
								status?.running === true ||
								queued
							}
							onPress={() => {
								feedback("action");
								runBackupNow();
								setQueued(true);
							}}
							style={[
								s.btn,
								{ marginTop: 12 },
								(config.pairings.length === 0 ||
									status?.running ||
									queued) && { opacity: 0.4 },
							]}
						>
							<Text style={s.btnText}>{t("backup.runNow")}</Text>
						</Pressable>
						<Text style={s.rowHint}>{t("backup.runNowHint")}</Text>
					</View>
				</ScrollView>
			</View>

			<LinkFolderModal
				visible={linkOpen}
				places={places}
				onClose={() => setLinkOpen(false)}
				onLink={addPairing}
			/>
		</Modal>
	);
}
