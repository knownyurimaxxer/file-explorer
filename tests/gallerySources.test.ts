import { describe, expect, it } from "vitest";
import {
	sourceOf,
	sourceStatus,
	withoutSource,
	withSource,
} from "../src/utils/gallerySources";

const A = "remote://abc/Photos";

describe("gallery sources", () => {
	it("says whether a folder is in the Gallery", () => {
		expect(sourceStatus([A], A)).toBe("source");
		expect(sourceStatus([A], `${A}/2024`)).toBe("inside");
		expect(sourceStatus([A], "remote://abc/Photos2")).toBe("none");
		expect(sourceStatus([], A)).toBe("none");
	});

	it("adds a folder once", () => {
		expect(withSource([], A)).toEqual([A]);
		expect(withSource([A], A)).toEqual([A]);
		expect(withSource([A], `${A}/2024`)).toEqual([A]);
	});

	it("replaces the folders below one that is added", () => {
		const sources = [`${A}/2023`, `${A}/2024`, "remote://abc/Other"];
		expect(withSource(sources, A)).toEqual(["remote://abc/Other", A]);
	});

	it("removes one", () => {
		expect(withoutSource([A, "remote://x"], `${A}/`)).toEqual([
			"remote://x",
		]);
	});

	it("finds the source a folder belongs to", () => {
		expect(sourceOf([A], `${A}/2024/Trip`)).toBe(A);
		expect(sourceOf([A], "remote://abc/Other")).toBeNull();
	});
});
