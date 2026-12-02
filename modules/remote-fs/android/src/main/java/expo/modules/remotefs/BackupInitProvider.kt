package expo.modules.remotefs

import android.content.ContentProvider
import android.content.ContentValues
import android.database.Cursor
import android.net.Uri

/**
 * Runs as the app's process starts (even when it is started only to run the
 * scheduled upload, with no screen). It starts the background-work library, but only
 * if auto upload is in use, and a failure is swallowed: it must never stop the app opening.
 */
class BackupInitProvider : ContentProvider() {
  override fun onCreate(): Boolean {
    runCatching { context?.let { AutoBackup.initWorkManagerIfInUse(it) } }
    return true
  }

  override fun query(
    uri: Uri,
    projection: Array<out String>?,
    selection: String?,
    selectionArgs: Array<out String>?,
    sortOrder: String?
  ): Cursor? = null

  override fun getType(uri: Uri): String? = null

  override fun insert(uri: Uri, values: ContentValues?): Uri? = null

  override fun delete(uri: Uri, selection: String?, selectionArgs: Array<out String>?): Int = 0

  override fun update(
    uri: Uri,
    values: ContentValues?,
    selection: String?,
    selectionArgs: Array<out String>?
  ): Int = 0
}
