import { useMemo } from "react";
import { ActivityIndicator, Modal, StyleSheet, Text, View } from "react-native";
import { useTheme } from "../theme/ThemeContext";
import type { Theme } from "../types";

type Props = { visible: boolean; text: string };

/** A spinner with a line of text, while something that can't be stopped is under way (a file being fetched from a share). */
export default function BusyModal({ visible, text }: Props) {
	const theme = useTheme();
	const s = useMemo(() => makeStyles(theme), [theme]);
	return (
		<Modal
			transparent
			visible={visible}
			animationType="fade"
			onRequestClose={() => {}}
		>
			<View style={s.backdrop}>
				<View style={s.card}>
					<ActivityIndicator size="large" color={theme.accent} />
					<Text style={s.text} numberOfLines={2}>
						{text}
					</Text>
				</View>
			</View>
		</Modal>
	);
}

const makeStyles = (t: Theme) =>
	StyleSheet.create({
		backdrop: {
			flex: 1,
			backgroundColor: "rgba(0,0,0,0.55)",
			alignItems: "center",
			justifyContent: "center",
			padding: 24,
		},
		card: {
			width: "100%",
			maxWidth: 320,
			backgroundColor: t.card,
			borderRadius: 14,
			padding: 24,
			alignItems: "center",
			gap: 16,
		},
		text: { color: t.text, fontSize: 15, textAlign: "center" },
	});
