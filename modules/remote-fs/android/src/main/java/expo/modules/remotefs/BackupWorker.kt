package expo.modules.remotefs

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.content.pm.ServiceInfo
import android.media.MediaScannerConnection
import android.app.Notification
import android.os.Build
import android.os.Environment
import androidx.work.ForegroundInfo
import androidx.work.Worker
import androidx.work.WorkerParameters
import java.io.File

/**
 * The scheduled run: moves old photos and videos of the linked folders to the
 * share. It runs by itself, with the app closed, and keeps going in small
 * steps, so if it is stopped (the Wi-Fi went away) the next run takes up where
 * it left off.
 */
class BackupWorker(context: Context, params: WorkerParameters) : Worker(context, params) {
  override fun doWork(): Result {
    val config = AutoBackup.load(applicationContext) ?: return Result.success()
    if (!config.enabled || config.pairings.isEmpty()) return Result.success()
    val scheduled = inputData.getBoolean(AutoBackup.KEY_SCHEDULED, false)

    // A notification keeps the work alive for big uploads. Android may refuse when the app is in the background: then it just runs for as long as it is allowed.
    runCatching { setForegroundAsync(foregroundInfo(config)) }

    AutoBackup.markRunning(applicationContext, true)
    val result = BackupRunner(applicationContext, config) { isStopped }.run()
    AutoBackup.saveStatus(applicationContext, result)

    if (isStopped) return Result.retry() // Android stopped it: it will be started again and continue
    // Done: set the next scheduled run (this replaces the work that is finishing, which is fine).
    if (scheduled) AutoBackup.schedule(applicationContext, config)
    return Result.success()
  }

  private fun foregroundInfo(config: BackupConfig): ForegroundInfo {
    val manager = applicationContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    val builder =
      if (Build.VERSION.SDK_INT >= 26) {
        manager.createNotificationChannel(
          NotificationChannel(CHANNEL, config.notificationTitle, NotificationManager.IMPORTANCE_LOW)
        )
        Notification.Builder(applicationContext, CHANNEL)
      } else {
        @Suppress("DEPRECATION") Notification.Builder(applicationContext)
      }
    val notification =
      builder
        .setContentTitle(config.notificationTitle)
        .setContentText(config.notificationText)
        .setSmallIcon(android.R.drawable.stat_sys_upload)
        .setOngoing(true)
        .build()
    return if (Build.VERSION.SDK_INT >= 29) {
      ForegroundInfo(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC)
    } else {
      ForegroundInfo(NOTIFICATION_ID, notification)
    }
  }

  private companion object {
    const val CHANNEL = "auto_backup"
    const val NOTIFICATION_ID = 4711
  }
}

/** The work of one run, apart from Android's scheduling. `stopped` says when to give up (the work was cancelled). */
class BackupRunner(
  private val ctx: Context,
  private val config: BackupConfig,
  private val stopped: () -> Boolean
) {
  private class Counts(var uploaded: Int = 0, var failed: Int = 0, var skipped: Int = 0)

  fun run(): BackupResult {
    // Deleting the local copies needs the "All files access".
    if (Build.VERSION.SDK_INT >= 30 && !Environment.isExternalStorageManager()) {
      return BackupResult(0, 0, 0, "no_access")
    }
    val cutoff = System.currentTimeMillis() - config.minAgeHours * 3_600_000L
    val total = Counts()
    var message = "ok"
    for (pairing in config.pairings) {
      if (stopped()) break
      val files = eligible(pairing, cutoff)
      if (files.isEmpty()) continue
      try {
        backUp(pairing, files, total)
      } catch (e: Exception) {
        total.failed += files.size
        message = "error:" + (e.message ?: e.javaClass.simpleName).take(160)
      }
    }
    if (stopped()) message = "stopped"
    return BackupResult(total.uploaded, total.failed, total.skipped, message)
  }

  /** The photos and videos directly in the linked folders that are old enough. */
  private fun eligible(pairing: BackupPairing, cutoff: Long): List<File> =
    pairing.localDirs
      .flatMap { dir -> File(dir).listFiles()?.toList() ?: emptyList() }
      .filter { it.isFile && !it.name.startsWith(".") && isMedia(it.name) && it.lastModified() <= cutoff }
      .sortedBy { it.lastModified() }

  private fun backUp(pairing: BackupPairing, files: List<File>, total: Counts) {
    val deleted = ArrayList<String>()
    try {
      Clients.use(pairing.share) { client ->
        ensureFolder(client, pairing.remotePath)
        // What the share's folder already holds, by name (lower case) and size.
        val onShare = HashMap<String, Long>()
        for (entry in client.list(pairing.remotePath)) {
          if (!entry.isDirectory) onShare[entry.name.lowercase()] = entry.size
        }
        for (chunk in files.chunked(CHUNK)) {
          if (stopped()) break
          val sent = ArrayList<Pair<File, String>>()
          for (file in chunk) {
            if (stopped()) break
            val size = file.length()
            if (onShare[file.name.lowercase()] == size) {
              total.skipped++ // the same file is already there
              sent.add(file to file.name)
              continue
            }
            val name = uniqueName(file.name, onShare.keys)
            try {
              client.upload(file, pairing.remotePath.trimEnd('/') + "/" + name)
              onShare[name.lowercase()] = size
              sent.add(file to name)
            } catch (e: Exception) {
              total.failed++
            }
          }
          // Look at what the share really holds before anything is deleted here.
          val confirmed = HashMap<String, Long>()
          for (entry in client.list(pairing.remotePath)) {
            if (!entry.isDirectory) confirmed[entry.name.lowercase()] = entry.size
          }
          for ((file, name) in sent) {
            if (confirmed[name.lowercase()] == file.length() && file.delete()) {
              deleted.add(file.absolutePath)
              total.uploaded++
            } else {
              total.failed++
            }
          }
        }
      }
    } finally {
      // Tell Android's media index (so the Gallery stops listing what was moved).
      if (deleted.isNotEmpty()) {
        MediaScannerConnection.scanFile(ctx, deleted.toTypedArray(), null, null)
      }
    }
  }

  /** Makes the folder (and the ones above it) on the share if it isn't there. */
  private fun ensureFolder(client: RemoteClient, path: String) {
    var current = ""
    for (part in path.split("/").filter { it.isNotEmpty() }) {
      current += "/$part"
      try {
        client.list(current)
      } catch (e: Exception) {
        client.makeDirectory(current)
      }
    }
  }

  private fun isMedia(name: String): Boolean {
    val extension = name.substringAfterLast('.', "").lowercase()
    return extension in IMAGE_EXTENSIONS || extension in VIDEO_EXTENSIONS
  }

  /** `name`, or "name (1).ext" and so on if that name is taken (`taken` holds lower case names). */
  private fun uniqueName(name: String, taken: Set<String>): String {
    if (name.lowercase() !in taken) return name
    val dot = name.lastIndexOf('.')
    val base = if (dot > 0) name.substring(0, dot) else name
    val extension = if (dot > 0) name.substring(dot) else ""
    var n = 1
    while (true) {
      val candidate = "$base ($n)$extension"
      if (candidate.lowercase() !in taken) return candidate
      n++
    }
  }

  private companion object {
    /** Files are checked (and the local copies deleted) this many at a time, so a stop loses little. */
    const val CHUNK = 25
    val IMAGE_EXTENSIONS = setOf("jpg", "jpeg", "png", "gif", "webp", "bmp", "heic", "heif", "avif")
    val VIDEO_EXTENSIONS = setOf("mp4", "m4v", "mov", "mkv", "webm", "3gp", "avi", "mpg", "mpeg", "wmv", "flv")
  }
}
