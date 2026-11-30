import { describe, expect, it } from "vitest";
import {
	DOWNLOADS_PATH,
	matchesMime,
	parseExternalIntent,
	type RawIntent,
} from "../src/utils/externalIntent";

const raw = (over: Partial<RawIntent>): RawIntent => ({
	action: "android.intent.action.VIEW",
	data: null,
	type: null,
	path: null,
	picker: false,
	...over,
});

describe("parseExternalIntent", () => {
	it("knows nothing was asked", () => {
		expect(parseExternalIntent(null)).toBeNull();
		expect(
			parseExternalIntent(raw({ action: "android.intent.action.SEND" })),
		).toBeNull();
	});

	it("shows a photo", () => {
		expect(
			parseExternalIntent(
				raw({
					data: "content://media/external/images/media/12",
					type: "image/jpeg",
					path: "/storage/emulated/0/DCIM/Camera/IMG_1.jpg",
				}),
			),
		).toEqual({
			kind: "view-media",
			uri: "content://media/external/images/media/12",
			path: "/storage/emulated/0/DCIM/Camera/IMG_1.jpg",
			name: "IMG_1.jpg",
			isVideo: false,
		});
	});

	it("shows a video, also when the real path isn't known", () => {
		expect(
			parseExternalIntent(
				raw({
					data: "content://other.app/files/clip.mp4",
					type: "video/mp4",
				}),
			),
		).toMatchObject({ kind: "view-media", path: null, isVideo: true });
	});

	it("tells a photo by its name when the type is missing", () => {
		expect(
			parseExternalIntent(
				raw({
					data: "file:///sdcard/a%20b.png",
					path: "/sdcard/a b.png",
				}),
			),
		).toMatchObject({
			kind: "view-media",
			name: "a b.png",
			isVideo: false,
		});
		expect(
			parseExternalIntent(raw({ data: "file:///sdcard/notes.txt" })),
		).toBeNull();
	});

	it("opens a folder", () => {
		expect(
			parseExternalIntent(
				raw({
					type: "resource/folder",
					data: "content://com.android.externalstorage.documents/document/primary%3ADownload",
					path: "/storage/emulated/0/Download",
				}),
			),
		).toEqual({
			kind: "open-folder",
			path: "/storage/emulated/0/Download",
		});
		// a folder whose real path can't be found can't be opened
		expect(
			parseExternalIntent(
				raw({ type: "vnd.android.document/directory" }),
			),
		).toBeNull();
	});

	it("opens the downloads", () => {
		expect(
			parseExternalIntent(
				raw({ action: "android.intent.action.VIEW_DOWNLOADS" }),
			),
		).toEqual({ kind: "open-folder", path: DOWNLOADS_PATH });
	});

	it("starts choosing files", () => {
		expect(
			parseExternalIntent(
				raw({ action: "expo.modules.appintent.PICK", picker: true }),
			),
		).toEqual({ kind: "pick" });
	});
});

describe("matchesMime", () => {
	it("accepts everything when nothing, or anything, is asked for", () => {
		expect(matchesMime([], "application/pdf")).toBe(true);
		expect(matchesMime(["*/*"], "application/pdf")).toBe(true);
		expect(matchesMime(["image/*", "*/*"], "application/pdf")).toBe(true);
	});

	it("accepts a whole family", () => {
		expect(matchesMime(["image/*"], "image/png")).toBe(true);
		expect(matchesMime(["image/*"], "video/mp4")).toBe(false);
		expect(matchesMime(["image/*", "video/*"], "video/mp4")).toBe(true);
	});

	it("accepts an exact type, whatever the capitals", () => {
		expect(matchesMime(["application/pdf"], "Application/PDF")).toBe(true);
		expect(matchesMime(["application/pdf"], "application/zip")).toBe(false);
	});

	it("doesn't take a file of unknown type for an image", () => {
		expect(matchesMime(["image/*"], "*/*")).toBe(false);
	});
});
