package expo.modules.appintent

import android.app.Activity
import android.content.ClipData
import android.content.Intent
import android.net.Uri
import android.os.Bundle

/** What another app asked for when it wanted the person to choose a file. */
data class PickRequest(
  val mimeTypes: List<String>,
  val multiple: Boolean,
  val caller: String?
)

/**
 * The door other apps knock on to get a file ("Attach", "Upload"...). The app's
 * own screen can't answer them (it lives in a task of its own, and Android
 * cancels a result that would cross tasks), so this invisible activity stays
 * in the asking app's task, opens the app for the person to choose, and hands the
 * choice back as its result.
 */
class PickerProxyActivity : Activity() {
  private var launched = false
  private var delivered = false

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val types =
      intent.getStringArrayExtra(Intent.EXTRA_MIME_TYPES)?.toList()
        ?: listOfNotNull(intent.type)
    PickerBridge.begin(
      this,
      PickRequest(
        mimeTypes = types,
        multiple = intent.getBooleanExtra(Intent.EXTRA_ALLOW_MULTIPLE, false),
        caller = callingActivity?.packageName
      )
    )
    val main = packageManager.getLaunchIntentForPackage(packageName)?.component
    if (main == null) {
      deliver(null)
      return
    }
    // An explicit address, with an action of our own: the running app gets it as a new intent.
    startActivity(
      Intent().setComponent(main).setAction(ACTION_PICK).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    )
    launched = true
  }

  /** The person came back here without choosing (back from the app): nothing was picked. */
  override fun onRestart() {
    super.onRestart()
    if (launched && !delivered) deliver(null)
  }

  override fun onDestroy() {
    PickerBridge.end(this)
    super.onDestroy()
  }

  /** Sends the result to the app that asked and closes. `uris` null or empty = nothing chosen. */
  fun deliver(uris: List<String>?) {
    runOnUiThread {
      if (delivered || isFinishing) return@runOnUiThread
      delivered = true
      if (uris.isNullOrEmpty()) {
        setResult(RESULT_CANCELED)
      } else {
        val parsed = uris.map { Uri.parse(it) }
        val clip = ClipData.newUri(contentResolver, "files", parsed[0])
        for (extra in parsed.drop(1)) clip.addItem(ClipData.Item(extra))
        val result =
          Intent().apply {
            data = parsed[0]
            clipData = clip
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
          }
        setResult(RESULT_OK, result)
      }
      finish()
    }
  }

  companion object {
    /** The action the app is opened with when a file is being picked. */
    const val ACTION_PICK = "expo.modules.appintent.PICK"
  }
}

/** Connects the door (above) with the app's own screen (the module). */
object PickerBridge {
  @Volatile var request: PickRequest? = null
  @Volatile private var proxy: PickerProxyActivity? = null

  fun begin(activity: PickerProxyActivity, newRequest: PickRequest) {
    // A request that was still open is given up.
    if (proxy !== activity) proxy?.deliver(null)
    proxy = activity
    request = newRequest
  }

  fun end(activity: PickerProxyActivity) {
    if (proxy === activity) {
      proxy = null
      request = null
    }
  }

  fun complete(uris: List<String>) {
    proxy?.deliver(uris)
  }

  fun cancel() {
    proxy?.deliver(null)
  }
}
