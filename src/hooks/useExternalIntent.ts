import { useCallback, useEffect, useState } from "react";
import {
	appIntentAvailable,
	getLaunchIntent,
	onIntent,
} from "../storage/appIntent";
import {
	parseExternalIntent,
	type ExternalRequest,
} from "../utils/externalIntent";

/**
 * What another app asked of this one: what the app was opened with, and
 * anything asked while it runs. `clear` says it has been dealt with.
 */
export function useExternalIntent() {
	const [request, setRequest] = useState<ExternalRequest | null>(null);

	useEffect(() => {
		try {
			if (!appIntentAvailable()) return;
			const first = parseExternalIntent(getLaunchIntent());
			if (first) setRequest(first);
			const subscription = onIntent((raw) => {
				try {
					const next = parseExternalIntent(raw);
					if (next) setRequest(next);
				} catch {
					/* a request that can't be read is ignored */
				}
			});
			return () => subscription.remove();
		} catch {
			/* what other apps ask can't be read: the app works as usual without it */
		}
	}, []);

	const clear = useCallback(() => setRequest(null), []);
	return { request, clear };
}
