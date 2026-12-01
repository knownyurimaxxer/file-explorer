import { StyleSheet } from "react-native";
import type { Theme } from "../types";
import { readableOn } from "../utils/format";

/** The look of the auto upload screens: the same as the Settings screen's. */
export const makeBackupStyles = (t: Theme) => {
	const onBg = readableOn(t.background);
	return StyleSheet.create({
		root: { flex: 1, backgroundColor: t.background },
		header: {
			flexDirection: "row",
			alignItems: "center",
			justifyContent: "space-between",
			padding: 14,
		},
		title: { flex: 1, color: onBg, fontSize: 20, fontWeight: "800" },
		doneBtn: {
			backgroundColor: t.accent,
			paddingHorizontal: 20,
			paddingVertical: 8,
			borderRadius: 18,
		},
		doneText: {
			color: readableOn(t.accent),
			fontWeight: "800",
			fontSize: 15,
		},
		section: {
			color: onBg,
			fontWeight: "700",
			marginBottom: 8,
			fontSize: 14,
			opacity: 0.85,
		},
		intro: {
			color: onBg,
			opacity: 0.75,
			fontSize: 13,
			lineHeight: 19,
			marginBottom: 4,
		},
		row: {
			flexDirection: "row",
			alignItems: "center",
			backgroundColor: t.card,
			borderRadius: 8,
			padding: 14,
		},
		card: { backgroundColor: t.card, borderRadius: 8, overflow: "hidden" },
		cardRow: {
			flexDirection: "row",
			alignItems: "center",
			gap: 12,
			paddingHorizontal: 14,
			paddingVertical: 12,
		},
		cardRowBorder: {
			borderTopWidth: StyleSheet.hairlineWidth,
			borderTopColor: t.text + "33",
		},
		pressed: { backgroundColor: t.text + "14" },
		rowTitle: { color: t.text, fontWeight: "700", fontSize: 15 },
		rowHint: {
			color: t.text + "99",
			fontSize: 13,
			marginTop: 4,
			lineHeight: 18,
		},
		flex1: { flex: 1 },
		btn: {
			alignSelf: "flex-start",
			backgroundColor: t.accent,
			paddingHorizontal: 16,
			paddingVertical: 9,
			borderRadius: 18,
			borderWidth: 1,
			borderColor: t.accent,
		},
		btnGhost: { backgroundColor: "transparent" },
		btnText: {
			color: readableOn(t.accent),
			fontWeight: "700",
			fontSize: 14,
			textAlign: "center",
		},
		btnGhostText: { color: t.accent },
		chips: {
			flexDirection: "row",
			flexWrap: "wrap",
			gap: 8,
			marginTop: 10,
		},
		chip: {
			paddingHorizontal: 14,
			paddingVertical: 7,
			borderRadius: 16,
			borderWidth: 1,
			borderColor: t.accent,
		},
		chipOn: { backgroundColor: t.accent },
		chipText: { color: t.accent, fontWeight: "700", fontSize: 13 },
		chipTextOn: { color: readableOn(t.accent) },
		stepper: { flexDirection: "row", alignItems: "center", gap: 6 },
		stepButton: { padding: 6 },
		stepValue: {
			minWidth: 64,
			textAlign: "center",
			color: t.text,
			fontSize: 17,
			fontWeight: "700",
		},
		input: {
			minWidth: 64,
			textAlign: "center",
			color: t.text,
			fontSize: 17,
			fontWeight: "700",
			borderBottomWidth: 2,
			borderBottomColor: t.accent,
			paddingVertical: 4,
		},
		error: { color: "#D64545", fontSize: 13, marginTop: 6, lineHeight: 18 },
		empty: { color: onBg, opacity: 0.7, textAlign: "center", padding: 24 },
		thumb: { width: 52, height: 52, borderRadius: 8 },
	});
};

export type BackupStyles = ReturnType<typeof makeBackupStyles>;
