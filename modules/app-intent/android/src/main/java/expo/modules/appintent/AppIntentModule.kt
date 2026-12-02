package expo.modules.appintent

import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Environment
import android.provider.DocumentsContract
import android.provider.MediaStore
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * What other apps ask of this one: "show this photo", "open this folder", "choose
 * a file for me". The app's screens read the request from here and answer it.
 */
class AppIntentModule : Module() {
  private val context: Context?
    get() = appContext.reactContext

  override fun definition() = ModuleDefinition {
    Name("AppIntent")

    // The app was already running and is asked something new.
    Events("onIntent")
    OnNewIntent { intent -> runCatching { describe(intent)?.let { sendEvent("onIntent", it) } } }

    // What the app was opened with (null when it was just opened from the launcher, or already read).
    Function("getLaunchIntent") { runCatching { describe(appContext.currentActivity?.intent) }.getOrNull() }

    // What the app asking for a file wants: the kinds of file, one or several.
    Function("getPickRequest") {
      PickerBridge.request?.let {
        mapOf("mimeTypes" to it.mimeTypes, "multiple" to it.multiple, "caller" to it.caller)
      }
    }

    // The addresses (content://) of the files chosen; they are handed to the app that asked.
    Function("completePick") { uris: List<String> ->
      PickerBridge.complete(uris)
      toBack()
      Unit
    }

    Function("cancelPick") {
      PickerBridge.cancel()
      toBack()
      Unit
    }

    // Done with what another app asked (a photo it wanted shown): back to that app.
    Function("moveToBack") {
      toBack()
      Unit
    }
  }

  /** Sends the app's screen to the back, which shows the app the person came from. Done on the UI thread. */
  private fun toBack() {
    appContext.currentActivity?.let { activity ->
      activity.runOnUiThread { activity.moveTaskToBack(true) }
    }
  }

  /** The intent as plain values, once: asking again about the same intent gives null. */
  private fun describe(intent: Intent?): Map<String, Any?>? {
    if (intent == null) return null
    val action = intent.action ?: return null
    if (action == Intent.ACTION_MAIN || intent.getBooleanExtra(HANDLED, false)) return null
    intent.putExtra(HANDLED, true)
    val data = intent.data
    val type =
      intent.type
        ?: data?.let { runCatching { context?.contentResolver?.getType(it) }.getOrNull() }
    return mapOf(
      "action" to action,
      "data" to data?.toString(),
      "type" to type,
      "path" to data?.let { pathOf(it) },
      "picker" to (action == PickerProxyActivity.ACTION_PICK)
    )
  }

  /** The real path of a file or folder, when the address leads to one on the phone's storage. */
  private fun pathOf(uri: Uri): String? {
    val ctx = context ?: return null
    return runCatching {
        when (uri.scheme) {
          "file" -> uri.path
          "content" ->
            if (DocumentsContract.isDocumentUri(ctx, uri)) documentPath(ctx, uri)
            else dataColumn(ctx, uri)
          else -> null
        }
      }
      .getOrNull()
  }

  private fun documentPath(ctx: Context, uri: Uri): String? {
    val docId = DocumentsContract.getDocumentId(uri)
    return when (uri.authority) {
      "com.android.externalstorage.documents" -> {
        val parts = docId.split(":", limit = 2)
        val base =
          if (parts[0].equals("primary", ignoreCase = true)) {
            Environment.getExternalStorageDirectory().absolutePath
          } else {
            "/storage/${parts[0]}"
          }
        if (parts.size > 1 && parts[1].isNotEmpty()) "$base/${parts[1]}" else base
      }
      "com.android.providers.downloads.documents" ->
        if (docId.startsWith("raw:")) docId.removePrefix("raw:") else dataColumn(ctx, uri)
      "com.android.providers.media.documents" -> {
        val parts = docId.split(":", limit = 2)
        val table =
          when (parts[0]) {
            "image" -> MediaStore.Images.Media.EXTERNAL_CONTENT_URI
            "video" -> MediaStore.Video.Media.EXTERNAL_CONTENT_URI
            else -> null
          }
        if (table != null && parts.size > 1) {
          dataColumn(ctx, ContentUris.withAppendedId(table, parts[1].toLong()))
        } else {
          null
        }
      }
      else -> dataColumn(ctx, uri)
    }
  }

  @Suppress("DEPRECATION")
  private fun dataColumn(ctx: Context, uri: Uri): String? =
    ctx.contentResolver
      .query(uri, arrayOf(MediaStore.MediaColumns.DATA), null, null, null)
      ?.use { cursor -> if (cursor.moveToFirst()) cursor.getString(0) else null }

  private companion object {
    const val HANDLED = "expo.modules.appintent.HANDLED"
  }
}
