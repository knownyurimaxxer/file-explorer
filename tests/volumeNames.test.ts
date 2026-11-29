import { describe, expect, it } from "vitest";
import { volumeLabels, type NativeVolume } from "../src/utils/volumeNames";

const vol = (
	description: string,
	folder: string,
	extra: Partial<NativeVolume> = {},
): NativeVolume => ({
	uuid: folder,
	path: `/storage/${folder}`,
	description,
	primary: false,
	removable: true,
	state: "mounted",
	...extra,
});

describe("volumeLabels", () => {
	it("gives each volume the name Android knows it by", () => {
		const labels = volumeLabels(
			["1A2B-3C4D", "5E6F-7A8B"],
			[vol("SanDisk Ultra", "1A2B-3C4D"), vol("USB drive", "5E6F-7A8B")],
		);
		expect(labels).toEqual({
			"1A2B-3C4D": "SanDisk Ultra",
			"5E6F-7A8B": "USB drive",
		});
	});

	it("numbers volumes that share a name", () => {
		const labels = volumeLabels(
			["AAAA-1111", "BBBB-2222", "CCCC-3333"],
			[
				vol("Kingston", "AAAA-1111"),
				vol("Kingston", "BBBB-2222"),
				vol("Lexar", "CCCC-3333"),
			],
		);
		expect(labels).toEqual({
			"AAAA-1111": "Kingston",
			"BBBB-2222": "Kingston 2",
			"CCCC-3333": "Lexar",
		});
	});

	it("matches the folder without caring about capitals", () => {
		expect(volumeLabels(["1a2b-3c4d"], [vol("Card", "1A2B-3C4D")])).toEqual(
			{ "1a2b-3c4d": "Card" },
		);
	});

	it("falls back to the uuid when Android gives no path", () => {
		expect(
			volumeLabels(
				["1A2B-3C4D"],
				[vol("Card", "1A2B-3C4D", { path: null })],
			),
		).toEqual({ "1A2B-3C4D": "Card" });
	});

	it("leaves out unnamed volumes, unknown folders and the internal storage", () => {
		const labels = volumeLabels(
			["1A2B-3C4D", "9999-9999"],
			[
				vol("  ", "1A2B-3C4D"),
				vol("Internal", "emulated", {
					primary: true,
					path: "/storage/emulated/0",
				}),
			],
		);
		expect(labels).toEqual({});
	});
});
