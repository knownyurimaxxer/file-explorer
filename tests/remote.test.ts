import { describe, expect, it } from "vitest";
import {
	childRemoteUri,
	draftFromShare,
	emptyDraft,
	isRemoteUri,
	joinPath,
	normalizeHost,
	normalizeRoot,
	parseRemoteUri,
	remoteUri,
	sameShare,
	serverPath,
	shareFromDraft,
	validateShare,
} from "../src/utils/remote";

describe("remote addresses", () => {
	it("tells remote addresses from file ones", () => {
		expect(isRemoteUri("remote://abc")).toBe(true);
		expect(isRemoteUri("file:///storage/emulated/0")).toBe(false);
	});

	it("builds an address with every part encoded", () => {
		expect(remoteUri("abc")).toBe("remote://abc");
		expect(remoteUri("abc", "/")).toBe("remote://abc");
		expect(remoteUri("abc", "/My Files/100%")).toBe(
			"remote://abc/My%20Files/100%25",
		);
	});

	it("reads it back", () => {
		expect(parseRemoteUri("remote://abc")).toEqual({
			shareId: "abc",
			path: "/",
		});
		expect(parseRemoteUri("remote://abc/My%20Files/100%25/")).toEqual({
			shareId: "abc",
			path: "/My Files/100%",
		});
		expect(parseRemoteUri("file:///x")).toBeNull();
		expect(parseRemoteUri("remote://")).toBeNull();
	});

	it("makes the address of a child", () => {
		expect(childRemoteUri("remote://abc/", "a b.txt")).toBe(
			"remote://abc/a%20b.txt",
		);
		expect(childRemoteUri("remote://abc/x", "y")).toBe("remote://abc/x/y");
	});

	it("knows when two addresses share a share", () => {
		expect(sameShare("remote://a/x", "remote://a/y/z")).toBe(true);
		expect(sameShare("remote://a/x", "remote://b/x")).toBe(false);
		expect(sameShare("remote://a/x", "file:///x")).toBe(false);
	});
});

describe("server paths", () => {
	it("puts the start folder in front", () => {
		expect(serverPath("/", "/a/b")).toBe("/a/b");
		expect(serverPath("/Media", "/a")).toBe("/Media/a");
		expect(serverPath("/Media/", "")).toBe("/Media");
		expect(serverPath("/", "/")).toBe("/");
	});

	it("joins a folder and a name", () => {
		expect(joinPath("/a", "b.txt")).toBe("/a/b.txt");
		expect(joinPath("/", "b.txt")).toBe("/b.txt");
	});

	it("cleans what was typed", () => {
		expect(normalizeRoot("")).toBe("/");
		expect(normalizeRoot(" a\\b// ")).toBe("/a/b");
		expect(normalizeHost(" smb://nas.local/share ")).toBe("nas.local");
		expect(normalizeHost("FTP://10.0.0.2")).toBe("10.0.0.2");
	});
});

describe("shares from the form", () => {
	const draft = () => ({
		...emptyDraft(),
		name: " NAS ",
		host: "smb://192.168.1.10",
		share: "Media/Movies",
		username: " me ",
		password: "secret",
	});

	it("accepts a complete SMB draft", () => {
		expect(validateShare(draft())).toBeNull();
	});

	it("names the first problem", () => {
		expect(validateShare({ ...draft(), name: " " })).toBe("name");
		expect(validateShare({ ...draft(), host: "" })).toBe("host");
		expect(validateShare({ ...draft(), port: "70000" })).toBe("port");
		expect(validateShare({ ...draft(), port: "4x" })).toBe("port");
		expect(validateShare({ ...draft(), share: "" })).toBe("share");
	});

	it("doesn't ask an FTP draft for a share name", () => {
		expect(
			validateShare({ ...draft(), protocol: "ftp", share: "" }),
		).toBeNull();
	});

	it("fills in the default port and cuts the share name from its folders", () => {
		const s = shareFromDraft(draft(), "id1");
		expect(s).toEqual({
			id: "id1",
			name: "NAS",
			protocol: "smb",
			host: "192.168.1.10",
			port: 445,
			share: "Media",
			root: "/Movies",
			username: "me",
			password: "secret",
		});
		const f = shareFromDraft(
			{ ...draft(), protocol: "ftp", port: "2121", root: "pub" },
			"id2",
		);
		expect(f.port).toBe(2121);
		expect(f.share).toBe("");
		expect(f.root).toBe("/pub");
	});

	it("goes back to a draft", () => {
		const s = shareFromDraft(draft(), "id1");
		const d = draftFromShare(s);
		expect(d.port).toBe("445");
		expect(d.root).toBe("/Movies");
		expect(draftFromShare({ ...s, root: "/" }).root).toBe("");
	});
});
