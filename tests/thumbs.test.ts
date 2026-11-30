import { beforeEach, describe, expect, it } from "vitest";
import { requestThumb, resetThumbs } from "../src/storage/thumbs";

/** Jobs that finish only when `releaseAll()` is called, and a list of the ones started. */
function gate() {
	const started: string[] = [];
	const releases: (() => void)[] = [];
	return {
		started,
		run: (name: string) => () => {
			started.push(name);
			return new Promise<string | null>((resolve) => {
				releases.push(() => resolve(name));
			});
		},
		releaseAll: () => releases.splice(0).forEach((release) => release()),
	};
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("requestThumb", () => {
	beforeEach(() => resetThumbs());

	it("makes only three at a time, and then the newest request first", async () => {
		const g = gate();
		const asked = ["a", "b", "c", "d", "e", "f"].map((k) =>
			requestThumb(k, g.run(k)),
		);
		expect(g.started).toEqual(["a", "b", "c"]);
		g.releaseAll();
		await flush();
		await flush();
		expect(g.started.slice(3)).toEqual(["f", "e", "d"]);
		g.releaseAll();
		await Promise.all(asked.map((a) => a.promise));
	});

	it("drops a request whose square is gone before it starts", async () => {
		const g = gate();
		for (const k of ["a", "b", "c"]) requestThumb(k, g.run(k));
		const d = requestThumb("d", g.run("d"));
		const e = requestThumb("e", g.run("e"));
		d.cancel();
		g.releaseAll();
		await flush();
		await flush();
		g.releaseAll();
		await e.promise;
		expect(g.started).toEqual(["a", "b", "c", "e"]);
	});

	it("keeps work that has started, and shares it between squares", async () => {
		const g = gate();
		const first = requestThumb("a", g.run("a"));
		const second = requestThumb("a", g.run("a"));
		first.cancel();
		g.releaseAll();
		expect(await second.promise).toBe("a");
		expect(g.started).toEqual(["a"]);
	});

	it("gives a finished picture at once, but tries again after a failure", async () => {
		expect(
			await requestThumb("a", async () => "file:///a.jpg").promise,
		).toBe("file:///a.jpg");
		let calls = 0;
		const again = requestThumb("a", async () => {
			calls++;
			return "other";
		});
		expect(await again.promise).toBe("file:///a.jpg");
		expect(calls).toBe(0);

		const failed = requestThumb("b", async () => {
			throw new Error("no");
		});
		expect(await failed.promise).toBeNull();
		expect(await requestThumb("b", async () => "later").promise).toBe(
			"later",
		);
	});
});
