import {
	useEffect,
	useMemo,
	useRef,
	useState,
	type ComponentRef,
} from "react";
import {
	KeyboardAvoidingView,
	Modal,
	Pressable,
	StyleSheet,
	Text,
	TextInput,
	View,
} from "react-native";
import { useI18n } from "../i18n/I18nContext";
import type { MessageKey } from "../i18n/locales/en";
import type { CreateFolderOutcome } from "../hooks/useFileOps";
import { useTheme } from "../theme/ThemeContext";
import type { Theme } from "../types";
import { feedback } from "../utils/feedback";
import { readableOn } from "../utils/format";

/** How long after the dialog shows before the field is focused (the keyboard needs the window ready). */
const FOCUS_DELAY_MS = 150;

type Props = {
	visible: boolean;
	/** Tries to make the folder. The dialog closes on "ok" and shows the problem otherwise. */
	onSubmit: (name: string) => Promise<CreateFolderOutcome>;
	onClose: () => void;
};

const ERROR_TEXT: Record<
	Exclude<CreateFolderOutcome, "ok" | "cancelled">,
	MessageKey
> = {
	empty: "folder.err.empty",
	invalid: "folder.err.invalid",
	exists: "folder.err.exists",
	failed: "folder.err.failed",
};

/** Asks for the name of a new folder. */
export default function NewFolderModal({ visible, onSubmit, onClose }: Props) {
	const theme = useTheme();
	const { t } = useI18n();
	const s = useMemo(() => makeStyles(theme), [theme]);
	const [name, setName] = useState("");
	const [error, setError] = useState<MessageKey | null>(null);
	const [busy, setBusy] = useState(false);
	const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
	const focusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(
		() => () => {
			if (focusTimer.current) clearTimeout(focusTimer.current);
		},
		[],
	);

	// Every time it opens it starts empty.
	useEffect(() => {
		if (visible) {
			setName("");
			setError(null);
			setBusy(false);
		}
	}, [visible]);

	const submit = async () => {
		if (busy) return;
		setBusy(true);
		const result = await onSubmit(name);
		setBusy(false);
		if (result === "ok") onClose();
		else if (result !== "cancelled") setError(ERROR_TEXT[result]);
	};

	return (
		<Modal
			transparent
			visible={visible}
			animationType="fade"
			onRequestClose={onClose}
			// Focus once the dialog is really on screen, a moment later: asking too early
			// (autoFocus, or right in onShow) leaves the field "focused" with no keyboard.
			onShow={() => {
				if (focusTimer.current) clearTimeout(focusTimer.current);
				focusTimer.current = setTimeout(
					() => inputRef.current?.focus(),
					FOCUS_DELAY_MS,
				);
			}}
		>
			<KeyboardAvoidingView style={s.flex} behavior="padding">
			<Pressable style={s.backdrop} onPress={onClose}>
				{/* a tap on the card itself must not close it */}
				<Pressable style={s.card} onPress={() => {}}>
					<Text style={s.title}>{t("folder.new")}</Text>
					<TextInput
						ref={inputRef}
						style={[s.input, error && s.inputError]}
						value={name}
						onChangeText={(text) => {
							setName(text);
							setError(null);
						}}
						placeholder={t("folder.namePlaceholder")}
						placeholderTextColor={theme.text + "88"}
						showSoftInputOnFocus
						autoCorrect={false}
						returnKeyType="done"
						onSubmitEditing={submit}
						selectionColor={theme.accent}
					/>
					{error && <Text style={s.error}>{t(error)}</Text>}
					<View style={s.buttons}>
						<Pressable
							accessibilityRole="button"
							onPress={() => {
								feedback("up");
								onClose();
							}}
							style={({ pressed }) => [s.textButton, pressed && s.pressed]}
						>
							<Text style={s.textButtonText}>{t("common.cancel")}</Text>
						</Pressable>
						<Pressable
							accessibilityRole="button"
							disabled={busy}
							onPress={() => {
								feedback("action");
								void submit();
							}}
							style={({ pressed }) => [
								s.button,
								(pressed || busy) && s.pressed,
							]}
						>
							<Text style={s.buttonText}>{t("folder.create")}</Text>
						</Pressable>
					</View>
				</Pressable>
			</Pressable>
			</KeyboardAvoidingView>
		</Modal>
	);
}

const makeStyles = (t: Theme) =>
	StyleSheet.create({
		flex: { flex: 1 },
		// Centered; the KeyboardAvoidingView around it lifts it when the keyboard needs the room.
		backdrop: {
			flex: 1,
			backgroundColor: "rgba(0,0,0,0.55)",
			alignItems: "center",
			justifyContent: "center",
			padding: 24,
		},
		card: {
			width: "100%",
			maxWidth: 380,
			backgroundColor: t.card,
			borderRadius: 14,
			padding: 20,
		},
		title: { color: t.text, fontSize: 18, fontWeight: "700" },
		input: {
			marginTop: 14,
			color: t.text,
			fontSize: 16,
			borderBottomWidth: 2,
			borderBottomColor: t.accent,
			paddingVertical: 8,
		},
		inputError: { borderBottomColor: "#D64545" },
		error: { color: "#D64545", fontSize: 13, marginTop: 8 },
		buttons: {
			flexDirection: "row",
			justifyContent: "flex-end",
			alignItems: "center",
			gap: 8,
			marginTop: 18,
		},
		textButton: { paddingHorizontal: 12, paddingVertical: 10 },
		textButtonText: { color: t.text, fontSize: 15, fontWeight: "600" },
		button: {
			backgroundColor: t.accent,
			borderRadius: 20,
			paddingHorizontal: 20,
			paddingVertical: 10,
		},
		buttonText: {
			color: readableOn(t.accent),
			fontSize: 15,
			fontWeight: "700",
		},
		pressed: { opacity: 0.7 },
	});
