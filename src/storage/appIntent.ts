/**
 * The bridge to the app's intent module (modules/app-intent): what other apps
 * ask of this one, and the way to answer a request to choose files. It only
 * exists in a build that includes the module, not in Expo Go: `appIntentAvailable()` says.
 */
import { requireOptionalNativeModule } from "expo";
import type { RawIntent } from "../utils/externalIntent";

/** What an app that wants a file asked for. */
export type PickRequest = {
	/** Types of file it accepts ("image/*", "application/pdf"); empty = any. */
	mimeTypes: string[];
	multiple: boolean;
	/** The asking app's package, when Android says. */
	caller: string | null;
};

type Subscription = { remove: () => void };

type AppIntent = {
	getLaunchIntent(): RawIntent | null;
	getPickRequest(): PickRequest | null;
	completePick(uris: string[]): void;
	cancelPick(): void;
	moveToBack(): void;
	addListener(
		event: "onIntent",
		listener: (intent: RawIntent) => void,
	): Subscription;
};

const nativeModule = requireOptionalNativeModule<AppIntent>("AppIntent");

export const appIntentAvailable = (): boolean => nativeModule !== null;

/** What the app was opened with (null if it was just opened normally). Asked once: a second call gives null. */
export function getLaunchIntent(): RawIntent | null {
	try {
		return nativeModule?.getLaunchIntent() ?? null;
	} catch {
		return null;
	}
}

/** Called whenever the app, already running, is asked something new. */
export function onIntent(listener: (intent: RawIntent) => void): Subscription {
	try {
		return (
			nativeModule?.addListener("onIntent", listener) ?? {
				remove: () => {},
			}
		);
	} catch {
		return {
			remove: () => {},
		}; /* no events: the app just won't hear about new requests while it runs */
	}
}

export function getPickRequest(): PickRequest | null {
	try {
		return nativeModule?.getPickRequest() ?? null;
	} catch {
		return null;
	}
}

/** Hands the chosen files (content:// addresses) to the app that asked, and goes back to it. */
export function completePick(uris: string[]): void {
	try {
		nativeModule?.completePick(uris);
	} catch {
		/* the asking app gets no answer */
	}
}

/** Nothing was chosen: tells the asking app so, and goes back to it. */
export function cancelPick(): void {
	try {
		nativeModule?.cancelPick();
	} catch {
		/* nothing to cancel */
	}
}

/** Done with something another app asked for (a photo it wanted shown): back to that app. */
export function moveToBack(): void {
	try {
		nativeModule?.moveToBack();
	} catch {
		/* stays where it is */
	}
}
