import { describe, expect, it } from "vitest";
import {
	buildGalleries,
	fileUriOfPath,
	mediaKindOf,
	placeOf,
	type NativeFolder,
} from "../src/utils/galleries";

const folder = (
	dir: string,
	images: number,
	newest: number,
	videos = 0,
): NativeFolder => ({
	dir,
	images,
	videos,
	newest,
	cover: `${dir}/last.jpg`,
	coverIsVideo: false,
});

const label = (v: string) => (v === "primary" ? "Internal storage" : "SD card");
const IN = "/storage/emulated/0";
const SD = "/storage/1A2B-3C4D";

describe("placeOf", () => {
	it("finds the volume and the folders below it", () => {
		expect(placeOf(`${IN}/DCIM/Camera`)).toEqual({
			volume: "primary",
			segments: ["DCIM", "Camera"],
		});
		expect(placeOf(SD)).toEqual({ volume: "1A2B-3C4D", segments: [] });
	});

	it("encodes a path into an address", () => {
		expect(fileUriOfPath("/a b/c#d")).toBe("file:///a%20b/c%23d");
	});
});

describe("buildGalleries", () => {
	it("makes a gallery of each folder, named after it", () => {
		const g = buildGalleries(
			[
				folder(`${IN}/Pictures/Holidays`, 5, 10),
				folder(`${IN}/Download`, 2, 20),
			],
			label,
		);
		expect(g.map((x) => x.name)).toEqual(["Download", "Holidays"]);
		expect(g[1]).toMatchObject({
			kind: "folder",
			count: 5,
			dirs: [`${IN}/Pictures/Holidays`],
		});
	});

	it("joins the camera's folders, on every volume, and puts them first", () => {
		const g = buildGalleries(
			[
				folder(`${IN}/Download`, 1, 999),
				folder(`${IN}/DCIM/Camera`, 10, 100),
				folder(`${SD}/DCIM/Camera`, 4, 300),
				folder(`${IN}/DCIM/100MEDIA`, 3, 50),
				folder(`${IN}/DCIM`, 1, 5),
			],
			label,
		);
		expect(g[0]).toMatchObject({
			kind: "camera",
			name: "Camera",
			count: 18,
			newest: 300,
		});
		expect(g[0].cover).toBe(`${SD}/DCIM/Camera/last.jpg`);
		expect(g[0].dirs).toHaveLength(4);
		expect(g[1].name).toBe("Download");
	});

	it("keeps the screenshots out of the camera's gallery", () => {
		const g = buildGalleries(
			[
				folder(`${IN}/DCIM/Screenshots`, 2, 1),
				folder(`${IN}/Pictures/Screenshots`, 3, 2),
			],
			label,
		);
		expect(g).toHaveLength(1);
		expect(g[0]).toMatchObject({ name: "Screenshots", count: 5 });
	});

	it("joins WhatsApp's folders, old and new layouts", () => {
		const g = buildGalleries(
			[
				folder(
					`${IN}/Android/media/com.whatsapp/WhatsApp/Media/WhatsApp Images`,
					4,
					1,
				),
				folder(
					`${IN}/Android/media/com.whatsapp/WhatsApp/Media/WhatsApp Images/Sent`,
					2,
					2,
				),
				folder(`${IN}/WhatsApp/Media/WhatsApp Video`, 1, 3, 1),
				folder(
					`${IN}/Android/media/com.whatsapp.w4b/WhatsApp Business/Media/WhatsApp Business Images`,
					7,
					4,
				),
			],
			label,
		);
		const names = g.map((x) => x.name).sort();
		expect(names).toEqual(["WhatsApp", "WhatsApp Business"]);
		expect(g.find((x) => x.name === "WhatsApp")).toMatchObject({
			count: 8,
			videos: 1,
		});
		expect(g.find((x) => x.name === "WhatsApp Business")?.count).toBe(7);
	});

	it("joins an app's pictures and movies", () => {
		const g = buildGalleries(
			[
				folder(`${IN}/Pictures/Telegram`, 3, 1),
				folder(`${IN}/Movies/Telegram`, 0, 2, 1),
			],
			label,
		);
		expect(g).toHaveLength(1);
		expect(g[0]).toMatchObject({ kind: "app", name: "Telegram", count: 4 });
	});

	it("tells apart folders with the same name", () => {
		const onePhone = buildGalleries(
			[
				folder(`${IN}/Pictures/Trip`, 1, 1),
				folder(`${IN}/Documents/Trip`, 1, 2),
			],
			label,
		);
		expect(onePhone.map((x) => x.name).sort()).toEqual([
			"Trip (Documents)",
			"Trip (Pictures)",
		]);

		const twoVolumes = buildGalleries(
			[folder(`${IN}/Trip`, 1, 1), folder(`${SD}/Trip`, 1, 2)],
			label,
		);
		expect(twoVolumes.map((x) => x.name).sort()).toEqual([
			"Trip (Internal storage)",
			"Trip (SD card)",
		]);
	});

	it("names a volume's top folder after the volume, and skips empty folders", () => {
		const g = buildGalleries(
			[folder(SD, 2, 1), folder(`${IN}/Empty`, 0, 0)],
			label,
		);
		expect(g.map((x) => x.name)).toEqual(["SD card"]);
	});

	it("gives a gallery the same key every time", () => {
		const a = buildGalleries(
			[folder(`${IN}/Pictures/Trip`, 1, 1)],
			label,
		)[0].key;
		const b = buildGalleries(
			[folder(`${IN}/Pictures/Trip`, 9, 5)],
			label,
		)[0].key;
		expect(a).toBe(b);
		expect(a).toBe("dir:primary:Pictures/Trip");
	});
});

describe("galleries on shares", () => {
	const share = (path: string) => `remote://abc${path}`;

	it("finds the share and the folders below it", () => {
		expect(placeOf(share("/Photos/My%20Trip"))).toEqual({
			volume: "share:abc",
			segments: ["Photos", "My Trip"],
		});
		expect(placeOf("remote://abc")).toEqual({
			volume: "share:abc",
			segments: [],
		});
	});

	it("makes a gallery of each folder, never joining them by the phone's rules", () => {
		const shareLabel = (v: string) =>
			v === "share:abc" ? "My NAS" : label(v);
		const g = buildGalleries(
			[
				folder(share("/Photos/WhatsApp"), 3, 5),
				folder(share("/DCIM/Camera"), 2, 4),
				folder("remote://abc", 1, 3),
				folder(`${IN}/DCIM/Camera`, 9, 1),
			],
			shareLabel,
		);
		expect(g.map((x) => [x.name, x.kind, x.key]).sort()).toEqual(
			[
				["Camera", "camera", "known:Camera"],
				["Camera (My NAS)", "folder", "dir:share:abc:DCIM/Camera"],
				["My NAS", "folder", "dir:share:abc:"],
				["WhatsApp", "folder", "dir:share:abc:Photos/WhatsApp"],
			].sort(),
		);
	});
});

describe("mediaKindOf", () => {
	it("tells pictures and videos from the rest", () => {
		expect(mediaKindOf("a.JPG")).toBe("image");
		expect(mediaKindOf("a.mp4")).toBe("video");
		expect(mediaKindOf("a.txt")).toBeNull();
		expect(mediaKindOf("a.svg")).toBeNull();
	});
});

describe("linked galleries", () => {
	const pairing = {
		localKey: "known:Camera",
		localName: "Camera",
		localKind: "camera" as const,
		remote: "remote://abc/Backups/Camera",
	};
	const remoteFolder = (images: number, newest: number) =>
		folder("remote://abc/Backups/Camera", images, newest);

	it("merges a gallery with the share's folder it is linked to", () => {
		const g = buildGalleries(
			[
				folder(`${IN}/DCIM/Camera`, 10, 100),
				remoteFolder(40, 50),
				folder(`${IN}/Download`, 1, 5),
			],
			label,
			[pairing],
		);
		expect(g.map((x) => x.name)).toEqual(["Camera", "Download"]);
		expect(g[0]).toMatchObject({
			key: "known:Camera",
			kind: "camera",
			count: 50,
			newest: 100,
		});
		expect(g[0].dirs).toEqual([
			`${IN}/DCIM/Camera`,
			"remote://abc/Backups/Camera",
		]);
	});

	it("takes the cover from whichever side is newer", () => {
		const g = buildGalleries(
			[folder(`${IN}/DCIM/Camera`, 1, 10), remoteFolder(2, 99)],
			label,
			[pairing],
		);
		expect(g[0].cover).toBe("remote://abc/Backups/Camera/last.jpg");
	});

	it("keeps showing the share's photos when everything local was moved", () => {
		const g = buildGalleries([remoteFolder(40, 50)], label, [pairing]);
		expect(g).toHaveLength(1);
		expect(g[0]).toMatchObject({
			key: "known:Camera",
			kind: "camera",
			name: "Camera",
			count: 40,
		});
		expect(g[0].dirs).toEqual(["remote://abc/Backups/Camera"]);
	});

	it("leaves galleries alone when nothing is linked, or neither side has photos yet", () => {
		const folders = [
			folder(`${IN}/DCIM/Camera`, 10, 100),
			remoteFolder(40, 50),
		];
		expect(buildGalleries(folders, label)).toHaveLength(2);
		expect(buildGalleries([], label, [pairing])).toEqual([]);
	});

	it("links any gallery, not only the camera's", () => {
		const trip = {
			localKey: "dir:primary:Pictures/Trip",
			localName: "Trip",
			localKind: "folder" as const,
			remote: "remote://abc/Trips",
		};
		const g = buildGalleries(
			[
				folder(`${IN}/Pictures/Trip`, 3, 1),
				folder("remote://abc/Trips", 7, 2),
			],
			label,
			[trip],
		);
		expect(g).toHaveLength(1);
		expect(g[0]).toMatchObject({ name: "Trip", count: 10 });
	});
});
