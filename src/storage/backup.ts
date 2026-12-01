import { readBackupStatus } from "./remote/native";
import { parseBackupStatus, type BackupStatus } from "../utils/backup";

/** What the last run of auto upload did (null if it never ran, or in a build without the module). */
export function backupStatus(): BackupStatus | null {
	return parseBackupStatus(readBackupStatus());
}
