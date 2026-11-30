// Config plugin: tells Android what else the app can do, so it shows up in the
// "Open with" lists and in the Default apps settings:
//   - open photos and videos other apps hand over (a "gallery"),
//   - open a folder another app points at ("Show in folder" on a download),
//   - open the downloads list,
//   - be offered as the phone's Gallery app.
// Asking the person to choose a file ("Attach", "Upload") is answered by the
// invisible PickerProxyActivity in modules/app-intent, which has its own filters.
const { withAndroidManifest } = require("expo/config-plugins");

const name = (n) => ({ $: { "android:name": n } });
const mime = (m) => ({ $: { "android:mimeType": m } });
const scheme = (s) => ({ $: { "android:scheme": s } });

const FILTERS = [
	// A photo or video from another app, the camera, the notification shade...
	{
		action: [name("android.intent.action.VIEW")],
		category: [name("android.intent.category.DEFAULT")],
		data: [
			scheme("content"),
			scheme("file"),
			mime("image/*"),
			mime("video/*"),
		],
	},
	// "Show in folder" and the like.
	{
		action: [name("android.intent.action.VIEW")],
		category: [name("android.intent.category.DEFAULT")],
		data: [
			mime("resource/folder"),
			mime("vnd.android.document/directory"),
			mime("inode/directory"),
			mime("application/x-directory"),
		],
	},
	// "View all downloads".
	{
		action: [name("android.intent.action.VIEW_DOWNLOADS")],
		category: [name("android.intent.category.DEFAULT")],
	},
	// What Settings > Default apps > Gallery looks for.
	{
		action: [name("android.intent.action.MAIN")],
		category: [
			name("android.intent.category.APP_GALLERY"),
			name("android.intent.category.DEFAULT"),
		],
	},
];

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

module.exports = function withExternalIntents(config) {
	return withAndroidManifest(config, (c) => {
		const app = c.modResults.manifest.application?.[0];
		const main = app?.activity?.find(
			(a) => a.$["android:name"] === ".MainActivity",
		);
		if (!main) return c;
		main["intent-filter"] = main["intent-filter"] ?? [];
		for (const filter of FILTERS) {
			if (!main["intent-filter"].some((f) => same(f, filter)))
				main["intent-filter"].push(filter);
		}
		return c;
	});
};
