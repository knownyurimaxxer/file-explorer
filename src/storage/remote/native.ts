/**
 * The bridge to the app's own native module (modules/remote-fs), which talks
 * SMB and FTP and reads the storage volumes' names. It only exists in a
 * build that includes the module, not in Expo Go: `nativeAvailable()` says.
 */
import { requireOptionalNativeModule } from "expo";
import type { Share } from "../../utils/remote";
import type { NativeVolume } from "../../utils/volumeNames";

/** A share the way the native side wants it. */
export type NativeConfig = {
	id: string;
	protocol: "smb" | "ftp";
	host: string;
	port: number;
	share: string;
	username: string;
	password: string;
};

/** One line of a remote folder. `modified` is milliseconds, 0 when unknown. */
export type NativeEntry = {
	name: string;
	isDirectory: boolean;
	size: number;
	modified: number;
};

/** Every path is absolute on the server and starts with "/"; local paths are plain file system paths. */
type RemoteFs = {
	volumes(): NativeVolume[];
	testConnection(config: NativeConfig, path: string): Promise<void>;
	list(config: NativeConfig, path: string): Promise<NativeEntry[]>;
	makeDirectory(config: NativeConfig, path: string): Promise<void>;
	remove(config: NativeConfig, path: string): Promise<void>;
	rename(config: NativeConfig, from: string, to: string): Promise<void>;
	download(
		config: NativeConfig,
		path: string,
		localPath: string,
	): Promise<void>;
	upload(
		config: NativeConfig,
		localPath: string,
		path: string,
	): Promise<void>;
};

const nativeModule = requireOptionalNativeModule<RemoteFs>("RemoteFs");

export const nativeAvailable = (): boolean => nativeModule !== null;

/** The native module, or an error if this build doesn't have it. */
export function remoteFs(): RemoteFs {
	if (!nativeModule)
		throw new Error(
			"Network shares need a build with the RemoteFs module.",
		);
	return nativeModule;
}

export const configOf = (s: Share): NativeConfig => ({
	id: s.id,
	protocol: s.protocol,
	host: s.host,
	port: s.port,
	share: s.share,
	username: s.username,
	password: s.password,
});

/** The storage volumes as Android describes them (empty without the module). */
export function nativeVolumes(): NativeVolume[] {
	try {
		return nativeModule?.volumes() ?? [];
	} catch {
		return [];
	}
}
