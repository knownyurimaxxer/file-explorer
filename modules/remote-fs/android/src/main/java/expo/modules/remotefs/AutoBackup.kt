package expo.modules.remotefs

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import androidx.work.Configuration
import androidx.work.Constraints
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.workDataOf
import java.security.KeyStore
import java.util.Calendar
import java.util.concurrent.TimeUnit
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import org.json.JSONArray
import org.json.JSONObject

/** A local folder linked to a folder of a share. */
data class BackupPairing(
  val id: String,
  val localDirs: List<String>,
  val share: ShareConfig,
  /** Absolute path of the folder on the server. */
  val remotePath: String
)

data class BackupConfig(
  val enabled: Boolean,
  /** 1 = Monday ... 7 = Sunday. */
  val weekday: Int,
  val hour: Int,
  val minAgeHours: Long,
  val cellular: Boolean,
  val notificationTitle: String,
  val notificationText: String,
  val pairings: List<BackupPairing>
)

/** What the last run did. */
data class BackupResult(
  val uploaded: Int,
  val failed: Int,
  val skipped: Int,
  /** "ok", "stopped", "no_access" or "error:<what went wrong>". */
  val message: String
)

/** Keeps the share passwords safe: the settings are encrypted with a key that never leaves Android's keystore. */
object Vault {
  private const val ALIAS = "file_explorer_auto_backup"
  private const val TRANSFORMATION = "AES/GCM/NoPadding"

  private fun key(): SecretKey {
    val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    (store.getEntry(ALIAS, null) as? KeyStore.SecretKeyEntry)?.let {
      return it.secretKey
    }
    val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
    generator.init(
      KeyGenParameterSpec.Builder(
          ALIAS,
          KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
        )
        .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
        .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
        .build()
    )
    return generator.generateKey()
  }

  fun encrypt(plain: String): String {
    val cipher = Cipher.getInstance(TRANSFORMATION).apply { init(Cipher.ENCRYPT_MODE, key()) }
    val bytes = cipher.iv + cipher.doFinal(plain.toByteArray(Charsets.UTF_8))
    return Base64.encodeToString(bytes, Base64.NO_WRAP)
  }

  fun decrypt(text: String): String {
    val bytes = Base64.decode(text, Base64.NO_WRAP)
    val cipher =
      Cipher.getInstance(TRANSFORMATION).apply {
        init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, bytes, 0, 12))
      }
    return String(cipher.doFinal(bytes, 12, bytes.size - 12), Charsets.UTF_8)
  }
}

/** The settings of auto upload, the schedule, and what the last run did. */
object AutoBackup {
  private const val PREFS = "auto_backup"
  private const val KEY_CONFIG = "config"
  private const val KEY_STATUS = "status"
  /** Whether auto upload is in use (a plain flag, so it can be read at startup without the keystore). */
  private const val KEY_IN_USE = "in_use"

  /** Work names: the scheduled run (there is at most one waiting), and a run started by hand. */
  const val SCHEDULED = "auto-backup"
  const val NOW = "auto-backup-now"
  const val KEY_SCHEDULED = "scheduled"

  private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun parse(json: String): BackupConfig {
    val root = JSONObject(json)
    val note = root.optJSONObject("notification")
    val pairings = ArrayList<BackupPairing>()
    val array = root.optJSONArray("pairings") ?: JSONArray()
    for (i in 0 until array.length()) {
      val p = array.getJSONObject(i)
      val s = p.getJSONObject("share")
      val dirs = p.optJSONArray("localDirs") ?: JSONArray()
      pairings.add(
        BackupPairing(
          id = p.getString("id"),
          localDirs = (0 until dirs.length()).map { dirs.getString(it) },
          share =
            ShareConfig().apply {
              id = p.getString("id")
              protocol = s.optString("protocol", "smb")
              host = s.optString("host")
              port = s.optInt("port", 0)
              share = s.optString("share")
              username = s.optString("username")
              password = s.optString("password")
            },
          remotePath = p.getString("remotePath")
        )
      )
    }
    return BackupConfig(
      enabled = root.optBoolean("enabled", false),
      weekday = root.optInt("weekday", 1).coerceIn(1, 7),
      hour = root.optInt("hour", 3).coerceIn(0, 23),
      minAgeHours = root.optLong("minAgeHours", 48).coerceAtLeast(1),
      cellular = root.optBoolean("cellular", false),
      notificationTitle = note?.optString("title") ?: "Auto upload",
      notificationText = note?.optString("text") ?: "",
      pairings = pairings
    )
  }

  /**
   * Makes sure the background-work library is started (its own automatic start is turned off in the
   * manifest). False if it can't be started: auto upload then does nothing, and the app goes on.
   */
  fun ensureWorkManager(ctx: Context): Boolean =
    try {
      WorkManager.getInstance(ctx)
      true
    } catch (e: IllegalStateException) {
      // Not started yet.
      try {
        WorkManager.initialize(ctx.applicationContext, Configuration.Builder().build())
        true
      } catch (e2: Throwable) {
        false
      }
    } catch (e: Throwable) {
      false
    }

  /** At process start: start the library only if auto upload is in use. A fresh install never touches it. */
  fun initWorkManagerIfInUse(ctx: Context) {
    if (prefs(ctx).getBoolean(KEY_IN_USE, false)) ensureWorkManager(ctx)
  }

  /** Saves what the app sent (encrypted) and sets the schedule to match. */
  fun configure(ctx: Context, json: String) {
    // Whatever goes wrong here (the keystore, the scheduler) must not take the app down: auto upload just stays as it was.
    runCatching {
      val config = parse(json)
      // The same setup again changes nothing: scheduling it anew would cancel a run that is under way.
      val saved = prefs(ctx).getString(KEY_CONFIG, null)?.let { runCatching { Vault.decrypt(it) }.getOrNull() }
      if (saved != json) {
        prefs(ctx)
          .edit()
          .putString(KEY_CONFIG, Vault.encrypt(json))
          .putBoolean(KEY_IN_USE, config.enabled && config.pairings.isNotEmpty())
          .apply()
        schedule(ctx, config)
      }
    }
  }

  fun load(ctx: Context): BackupConfig? {
    val saved = prefs(ctx).getString(KEY_CONFIG, null) ?: return null
    return runCatching { parse(Vault.decrypt(saved)) }.getOrNull()
  }

  /** The next time it is `hour`:00 on `weekday`, more than a minute from `now`. The app counts it the same way. */
  fun nextRun(weekday: Int, hour: Int, now: Long): Long {
    val cal =
      Calendar.getInstance().apply {
        timeInMillis = now
        set(Calendar.HOUR_OF_DAY, hour)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
      }
    val wanted = if (weekday == 7) Calendar.SUNDAY else weekday + 1 // Calendar: Sunday is 1
    cal.add(Calendar.DAY_OF_MONTH, (wanted - cal.get(Calendar.DAY_OF_WEEK) + 7) % 7)
    if (cal.timeInMillis <= now + 60_000) cal.add(Calendar.DAY_OF_MONTH, 7)
    return cal.timeInMillis
  }

  private fun constraints(config: BackupConfig) =
    Constraints.Builder()
      .setRequiredNetworkType(if (config.cellular) NetworkType.CONNECTED else NetworkType.UNMETERED)
      .setRequiresBatteryNotLow(true)
      .build()

  /** Sets the one scheduled run (replacing any waiting), or removes it when auto upload is off. */
  fun schedule(ctx: Context, config: BackupConfig) {
    if (!ensureWorkManager(ctx)) return
    val manager = WorkManager.getInstance(ctx)
    if (!config.enabled || config.pairings.isEmpty()) {
      manager.cancelUniqueWork(SCHEDULED)
      return
    }
    val now = System.currentTimeMillis()
    val delay = (nextRun(config.weekday, config.hour, now) - now).coerceAtLeast(0)
    val request =
      OneTimeWorkRequestBuilder<BackupWorker>()
        .setInitialDelay(delay, TimeUnit.MILLISECONDS)
        .setConstraints(constraints(config))
        .setInputData(workDataOf(KEY_SCHEDULED to true))
        .build()
    manager.enqueueUniqueWork(SCHEDULED, ExistingWorkPolicy.REPLACE, request)
  }

  /** One run now (when the network allows it), apart from the schedule. */
  fun runNow(ctx: Context) {
    val config = load(ctx) ?: return
    if (config.pairings.isEmpty() || !ensureWorkManager(ctx)) return
    val request =
      OneTimeWorkRequestBuilder<BackupWorker>()
        .setConstraints(constraints(config))
        .setInputData(workDataOf(KEY_SCHEDULED to false))
        .build()
    WorkManager.getInstance(ctx).enqueueUniqueWork(NOW, ExistingWorkPolicy.KEEP, request)
  }

  fun markRunning(ctx: Context, running: Boolean) {
    val current = statusJson(ctx)?.let { runCatching { JSONObject(it) }.getOrNull() } ?: JSONObject()
    current.put("running", running)
    prefs(ctx).edit().putString(KEY_STATUS, current.toString()).apply()
  }

  fun saveStatus(ctx: Context, result: BackupResult) {
    val json =
      JSONObject()
        .put("lastRunAt", System.currentTimeMillis())
        .put("uploaded", result.uploaded)
        .put("failed", result.failed)
        .put("skipped", result.skipped)
        .put("message", result.message)
        .put("running", false)
    prefs(ctx).edit().putString(KEY_STATUS, json.toString()).apply()
  }

  fun statusJson(ctx: Context): String? = prefs(ctx).getString(KEY_STATUS, null)
}
