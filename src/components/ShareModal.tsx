import { useEffect, useMemo, useState } from "react";
import {
	KeyboardAvoidingView,
	Modal,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	View,
	type TextInputProps,
} from "react-native";
import { useI18n } from "../i18n/I18nContext";
import type { MessageKey } from "../i18n/locales/en";
import { nativeAvailable } from "../storage/remote/native";
import { testShare } from "../storage/remote/api";
import { newShareId, saveShare } from "../storage/shares";
import { useTheme } from "../theme/ThemeContext";
import type { Theme } from "../types";
import { feedback } from "../utils/feedback";
import { readableOn } from "../utils/format";
import {
	defaultPort,
	draftFromShare,
	emptyDraft,
	SHARE_PROTOCOLS,
	shareFromDraft,
	validateShare,
	type Share,
	type ShareDraft,
	type ShareError,
} from "../utils/remote";

type Props = {
	visible: boolean;
	/** The share being edited; null to add a new one. */
	share: Share | null;
	onClose: () => void;
	/** Called with the share once it is saved. */
	onSaved: (share: Share) => void;
};

const ERROR_TEXT: Record<ShareError, MessageKey> = {
	name: "share.err.name",
	host: "share.err.host",
	port: "share.err.port",
	share: "share.err.share",
};

type TestState =
	| { kind: "idle" }
	| { kind: "testing" }
	| { kind: "ok" }
	| { kind: "fail"; detail: string };

/** The form to add a network share (SMB or FTP) or change one. */
export default function ShareModal({
	visible,
	share,
	onClose,
	onSaved,
}: Props) {
	const theme = useTheme();
	const { t } = useI18n();
	const s = useMemo(() => makeStyles(theme), [theme]);
	const [draft, setDraft] = useState<ShareDraft>(emptyDraft());
	const [error, setError] = useState<string | null>(null);
	const [test, setTest] = useState<TestState>({ kind: "idle" });
	const [saving, setSaving] = useState(false);
	const available = nativeAvailable();

	// Every time it opens it starts from the share being edited, or empty.
	useEffect(() => {
		if (!visible) return;
		setDraft(share ? draftFromShare(share) : emptyDraft());
		setError(null);
		setTest({ kind: "idle" });
		setSaving(false);
	}, [visible, share]);

	const change = (patch: Partial<ShareDraft>) => {
		setDraft((d) => ({ ...d, ...patch }));
		setError(null);
		setTest({ kind: "idle" });
	};

	/** The share the form describes, or null (with the problem shown) if it can't be used yet. */
	const build = (): Share | null => {
		const problem = validateShare(draft);
		if (problem) {
			setError(t(ERROR_TEXT[problem]));
			return null;
		}
		return shareFromDraft(draft, share?.id ?? newShareId());
	};

	const onTest = async () => {
		const built = build();
		if (!built) return;
		setTest({ kind: "testing" });
		try {
			await testShare(built);
			setTest({ kind: "ok" });
			feedback("action");
		} catch (e) {
			feedback("error");
			setTest({
				kind: "fail",
				detail: String(e instanceof Error ? e.message : e).slice(
					0,
					200,
				),
			});
		}
	};

	const onSave = async () => {
		const built = build();
		if (!built || saving) return;
		setSaving(true);
		try {
			await saveShare(built);
			feedback("action");
			onSaved(built);
			onClose();
		} catch {
			setError(t("share.err.save"));
			setSaving(false);
		}
	};

	const isSmb = draft.protocol === "smb";

	return (
		<Modal
			transparent
			visible={visible}
			animationType="fade"
			onRequestClose={onClose}
		>
			<KeyboardAvoidingView style={s.flex} behavior="padding">
				<View style={s.backdrop}>
					<View style={s.card}>
						<Text style={s.title}>
							{share ? t("share.edit") : t("share.add")}
						</Text>
						<ScrollView
							keyboardShouldPersistTaps="handled"
							style={s.scroll}
							contentContainerStyle={s.form}
						>
							{!available && (
								<Text style={s.error}>
									{t("share.unavailable")}
								</Text>
							)}

							<Field
								s={s}
								theme={theme}
								label={t("share.name")}
								value={draft.name}
								placeholder={t("share.namePlaceholder")}
								onChangeText={(name) => change({ name })}
							/>

							<Text style={s.label}>{t("share.protocol")}</Text>
							<View style={s.segments}>
								{SHARE_PROTOCOLS.map((p) => (
									<Pressable
										key={p}
										accessibilityRole="button"
										onPress={() => change({ protocol: p })}
										style={[
											s.segment,
											draft.protocol === p &&
												s.segmentActive,
										]}
									>
										<Text
											style={[
												s.segmentText,
												draft.protocol === p &&
													s.segmentTextActive,
											]}
										>
											{p.toUpperCase()}
										</Text>
									</Pressable>
								))}
							</View>

							<Field
								s={s}
								theme={theme}
								label={t("share.host")}
								value={draft.host}
								placeholder={t("share.hostPlaceholder")}
								keyboardType="url"
								autoCapitalize="none"
								onChangeText={(host) => change({ host })}
							/>
							<Field
								s={s}
								theme={theme}
								label={t("share.port")}
								value={draft.port}
								placeholder={String(
									defaultPort(draft.protocol),
								)}
								keyboardType="number-pad"
								onChangeText={(port) => change({ port })}
							/>
							{isSmb && (
								<Field
									s={s}
									theme={theme}
									label={t("share.shareName")}
									value={draft.share}
									placeholder={t(
										"share.shareNamePlaceholder",
									)}
									autoCapitalize="none"
									onChangeText={(value) =>
										change({ share: value })
									}
								/>
							)}
							<Field
								s={s}
								theme={theme}
								label={t("share.root")}
								value={draft.root}
								placeholder="/"
								autoCapitalize="none"
								onChangeText={(root) => change({ root })}
							/>
							<Field
								s={s}
								theme={theme}
								label={t("share.user")}
								hint={t("share.userHint")}
								value={draft.username}
								autoCapitalize="none"
								onChangeText={(username) =>
									change({ username })
								}
							/>
							<Field
								s={s}
								theme={theme}
								label={t("share.password")}
								value={draft.password}
								secureTextEntry
								autoCapitalize="none"
								onChangeText={(password) =>
									change({ password })
								}
							/>

							{error && <Text style={s.error}>{error}</Text>}
							{test.kind === "ok" && (
								<Text style={s.ok}>{t("share.testOk")}</Text>
							)}
							{test.kind === "fail" && (
								<Text style={s.error}>
									{t("share.testFail", {
										detail: test.detail,
									})}
								</Text>
							)}
						</ScrollView>

						<View style={s.buttons}>
							<Pressable
								accessibilityRole="button"
								disabled={!available || test.kind === "testing"}
								onPress={() => {
									feedback("action");
									void onTest();
								}}
								style={({ pressed }) => [
									s.textButton,
									(pressed || !available) && s.pressed,
								]}
							>
								<Text style={s.textButtonText}>
									{test.kind === "testing"
										? t("share.testing")
										: t("share.test")}
								</Text>
							</Pressable>
							<View style={s.spacer} />
							<Pressable
								accessibilityRole="button"
								onPress={() => {
									feedback("up");
									onClose();
								}}
								style={({ pressed }) => [
									s.textButton,
									pressed && s.pressed,
								]}
							>
								<Text style={s.textButtonText}>
									{t("common.cancel")}
								</Text>
							</Pressable>
							<Pressable
								accessibilityRole="button"
								disabled={!available || saving}
								onPress={() => void onSave()}
								style={({ pressed }) => [
									s.button,
									(pressed || !available || saving) &&
										s.pressed,
								]}
							>
								<Text style={s.buttonText}>
									{t("share.save")}
								</Text>
							</Pressable>
						</View>
					</View>
				</View>
			</KeyboardAvoidingView>
		</Modal>
	);
}

type FieldProps = Pick<
	TextInputProps,
	| "value"
	| "placeholder"
	| "onChangeText"
	| "keyboardType"
	| "autoCapitalize"
	| "secureTextEntry"
> & {
	s: ReturnType<typeof makeStyles>;
	theme: Theme;
	label: string;
	hint?: string;
};

function Field({ s, theme, label, hint, ...input }: FieldProps) {
	return (
		<View>
			<Text style={s.label}>{label}</Text>
			<TextInput
				{...input}
				style={s.input}
				placeholderTextColor={theme.text + "88"}
				selectionColor={theme.accent}
				autoCorrect={false}
			/>
			{hint && <Text style={s.hint}>{hint}</Text>}
		</View>
	);
}

const makeStyles = (t: Theme) =>
	StyleSheet.create({
		flex: { flex: 1 },
		backdrop: {
			flex: 1,
			backgroundColor: "rgba(0,0,0,0.55)",
			alignItems: "center",
			justifyContent: "center",
			padding: 16,
		},
		card: {
			width: "100%",
			maxWidth: 420,
			maxHeight: "100%",
			backgroundColor: t.card,
			borderRadius: 14,
			padding: 20,
		},
		title: {
			color: t.text,
			fontSize: 18,
			fontWeight: "700",
			marginBottom: 8,
		},
		scroll: { flexGrow: 0 },
		form: { gap: 12, paddingVertical: 8 },
		label: { color: t.text, fontSize: 12, fontWeight: "600", opacity: 0.7 },
		input: {
			color: t.text,
			fontSize: 16,
			borderBottomWidth: 2,
			borderBottomColor: t.accent,
			paddingVertical: 6,
		},
		hint: { color: t.text, fontSize: 12, opacity: 0.6, marginTop: 4 },
		segments: { flexDirection: "row", gap: 8, marginTop: 6 },
		segment: {
			paddingHorizontal: 18,
			paddingVertical: 7,
			borderRadius: 16,
			borderWidth: 1,
			borderColor: t.accent,
		},
		segmentActive: { backgroundColor: t.accent },
		segmentText: { color: t.accent, fontWeight: "700", fontSize: 13 },
		segmentTextActive: { color: readableOn(t.accent) },
		error: { color: "#D64545", fontSize: 13 },
		ok: { color: "#2E9E5B", fontSize: 13, fontWeight: "600" },
		buttons: {
			flexDirection: "row",
			alignItems: "center",
			gap: 4,
			marginTop: 12,
		},
		spacer: { flex: 1 },
		textButton: { paddingHorizontal: 10, paddingVertical: 10 },
		textButtonText: { color: t.text, fontSize: 14, fontWeight: "600" },
		button: {
			backgroundColor: t.accent,
			borderRadius: 20,
			paddingHorizontal: 18,
			paddingVertical: 10,
		},
		buttonText: {
			color: readableOn(t.accent),
			fontSize: 14,
			fontWeight: "700",
		},
		pressed: { opacity: 0.6 },
	});
