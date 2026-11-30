/**
 * A queue for making the small pictures of the grids. While someone scrolls
 * fast, hundreds of squares appear and disappear; making every picture asked
 * for, in the order asked, would leave the squares on screen waiting behind a
 * pile of pictures nobody looks at any more. So: only a few are made at a time,
 * the newest request goes first, and a request whose square is gone is dropped
 * before it starts. A picture that was made is remembered; a failure is not. Plain TypeScript, so it can be tested on its own.
 */

type Job = {
	key: string;
	run: () => Promise<string | null>;
	/** How many squares are waiting for it. */
	waiters: number;
	started: boolean;
	promise: Promise<string | null>;
	resolve: (value: string | null) => void;
};

const MAX_AT_ONCE = 3;

const finished = new Map<string, string | null>();
const jobs = new Map<string, Job>();
const stack: Job[] = [];
let running = 0;

function pump() {
	while (running < MAX_AT_ONCE && stack.length > 0) {
		const job = stack.pop()!; // the newest request first
		job.started = true;
		running++;
		job.run()
			.catch(() => null)
			.then((value) => {
				// Forget the job before anyone is told, so that asking again starts fresh.
				running--;
				jobs.delete(job.key);
				// Only a picture that was made is remembered: a failure (a share that was out of reach for a moment) may work next time.
				if (value !== null) finished.set(job.key, value);
				job.resolve(value);
				pump();
			});
	}
}

/**
 * Asks for the picture called `key`, made by `run` (which gives its address, or
 * null if it can't be made). Asking again for the same key shares the work and
 * a picture already made is given at once. `cancel` says the square that asked
 * is gone: if no one else waits and the work hasn't started, it is dropped.
 */
export function requestThumb(
	key: string,
	run: () => Promise<string | null>,
): { promise: Promise<string | null>; cancel: () => void } {
	if (finished.has(key)) {
		return {
			promise: Promise.resolve(finished.get(key) ?? null),
			cancel: () => {},
		};
	}
	let job = jobs.get(key);
	if (!job) {
		let resolve: (value: string | null) => void = () => {};
		const promise = new Promise<string | null>((r) => {
			resolve = r;
		});
		job = { key, run, waiters: 0, started: false, promise, resolve };
		jobs.set(key, job);
		stack.push(job);
		pump();
	}
	job.waiters++;
	const mine = job;
	let cancelled = false;
	return {
		promise: mine.promise,
		cancel: () => {
			if (cancelled) return;
			cancelled = true;
			mine.waiters--;
			if (mine.waiters <= 0 && !mine.started) {
				jobs.delete(key);
				const at = stack.indexOf(mine);
				if (at >= 0) stack.splice(at, 1);
				mine.resolve(null); // no one is listening; nothing is remembered
			}
		},
	};
}

/** For tests: forget everything. */
export function resetThumbs() {
	finished.clear();
	jobs.clear();
	stack.length = 0;
	running = 0;
}
