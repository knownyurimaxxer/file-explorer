package expo.modules.mediaindex

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.media.ExifInterface
import android.media.MediaMetadataRetriever
import android.media.MediaScannerConnection
import android.provider.MediaStore
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import kotlin.math.max
import kotlin.math.roundToInt

/** The photos and videos Android has indexed (MediaStore), all volumes together. */
@Suppress("DEPRECATION")
class MediaIndexModule : Module() {
  private class Folder {
    var images = 0
    var videos = 0
    var newest = -1L
    var cover = ""
    var coverIsVideo = false
  }

  private val context: Context
    get() = appContext.reactContext ?: throw IllegalStateException("No context")

  private companion object {
    val IMAGE_EXTENSIONS = setOf("jpg", "jpeg", "png", "gif", "webp", "bmp", "heic", "heif", "avif")
    val VIDEO_EXTENSIONS = setOf("mp4", "m4v", "mov", "mkv", "webm", "3gp", "avi", "mpg", "mpeg", "wmv", "flv")
    /** Folders of a drive that only hold system leftovers or trash. */
    val SKIP_FOLDERS = setOf("lost.dir", "lost+found", "system volume information", "\$recycle.bin")
    const val MAX_SCAN_DEPTH = 12

    /** 1 = a picture, 2 = a video, 0 = neither. */
    fun mediaKind(name: String): Int {
      val extension = name.substringAfterLast('.', "").lowercase()
      return when {
        extension in IMAGE_EXTENSIONS -> 1
        extension in VIDEO_EXTENSIONS -> 2
        else -> 0
      }
    }
  }

  override fun definition() = ModuleDefinition {
    Name("MediaIndex")

    // Every folder that directly holds photos or videos, with counts and the newest item (its cover).
    AsyncFunction("folders") {
      val folders = HashMap<String, Folder>()
      for (video in listOf(false, true)) {
        scan(video, null, null) { path, date, _, _ ->
          if (!path.contains("/.")) { // folders and files starting with a dot are hidden
            val folder = folders.getOrPut(path.substringBeforeLast('/', "")) { Folder() }
            if (video) folder.videos++ else folder.images++
            if (date >= folder.newest) {
              folder.newest = date
              folder.cover = path
              folder.coverIsVideo = video
            }
          }
        }
      }
      folders.map { (dir, f) ->
        mapOf(
          "dir" to dir,
          "images" to f.images,
          "videos" to f.videos,
          "newest" to f.newest,
          "cover" to f.cover,
          "coverIsVideo" to f.coverIsVideo
        )
      }
    }

    // The photos and videos that are directly inside any of these folders.
    AsyncFunction("media") { dirs: List<String> ->
      val out = ArrayList<Map<String, Any?>>()
      if (dirs.isNotEmpty()) {
        val wanted = dirs.toHashSet()
        val selection = dirs.joinToString(" OR ") { "${MediaStore.MediaColumns.DATA} LIKE ?" }
        val args = dirs.map { it.trimEnd('/') + "/%" }.toTypedArray()
        for (video in listOf(false, true)) {
          scan(video, selection, args) { path, date, size, duration ->
            if (!path.contains("/.") && path.substringBeforeLast('/', "") in wanted) {
              out.add(
                mapOf(
                  "path" to path,
                  "date" to date,
                  "size" to size,
                  "duration" to duration,
                  "isVideo" to video
                )
              )
            }
          }
        }
      }
      out
    }

    // A small picture of a video's first moments, saved in the cache. Returns its path.
    AsyncFunction("videoThumbnail") { path: String, size: Int -> videoThumbnail(path, size) }

    // The same for a photo: a small copy (decoded already shrunk, turned the right way up), saved in the cache.
    AsyncFunction("imageThumbnail") { path: String, size: Int -> imageThumbnail(path, size) }

    // For storage Android hasn't indexed (a USB drive, sometimes an SD card): walks the folders itself.
    // Same answer as "folders", for every folder below `roots` that directly holds photos or videos.
    AsyncFunction("scanFolders") { roots: List<String> ->
      val out = ArrayList<Map<String, Any?>>()
      for (root in roots) {
        val queue = ArrayDeque<Pair<File, Int>>()
        queue.add(File(root) to 0)
        while (queue.isNotEmpty()) {
          val (dir, depth) = queue.removeFirst()
          val children = dir.listFiles() ?: continue
          var images = 0
          var videos = 0
          var newest = -1L
          var cover = ""
          var coverIsVideo = false
          for (child in children) {
            val name = child.name
            if (name.startsWith(".")) continue
            if (child.isDirectory) {
              val skip = (depth == 0 && name.equals("Android", ignoreCase = true)) || SKIP_FOLDERS.contains(name.lowercase())
              if (!skip && depth < MAX_SCAN_DEPTH) queue.add(child to depth + 1)
              continue
            }
            val kind = mediaKind(name)
            if (kind == 0) continue
            if (kind == 2) videos++ else images++
            val date = child.lastModified()
            if (date >= newest) {
              newest = date
              cover = child.absolutePath
              coverIsVideo = kind == 2
            }
          }
          if (images + videos > 0) {
            out.add(
              mapOf(
                "dir" to dir.absolutePath,
                "images" to images,
                "videos" to videos,
                "newest" to newest,
                "cover" to cover,
                "coverIsVideo" to coverIsVideo
              )
            )
          }
        }
      }
      out
    }

    // The photos and videos directly inside these folders, read from the folders themselves (for the ones "scanFolders" found).
    AsyncFunction("listMedia") { dirs: List<String> ->
      val out = ArrayList<Map<String, Any?>>()
      for (dir in dirs) {
        for (file in File(dir).listFiles() ?: continue) {
          if (file.name.startsWith(".") || file.isDirectory) continue
          val kind = mediaKind(file.name)
          if (kind == 0) continue
          out.add(
            mapOf(
              "path" to file.absolutePath,
              "date" to file.lastModified(),
              "size" to file.length(),
              "duration" to 0L,
              "isVideo" to (kind == 2)
            )
          )
        }
      }
      out
    }

    // Files were deleted: take them out of the media index, so the Gallery stops listing them.
    AsyncFunction("forget") { paths: List<String> ->
      forget(paths)
      Unit
    }
  }

  private fun forget(paths: List<String>) {
    if (paths.isEmpty()) return
    val gone = paths.filter { !File(it).exists() }
    // Only rows of files that are really gone: removing the row of a file that still exists would delete it.
    for (path in gone) {
      runCatching {
        context.contentResolver.delete(
          MediaStore.Files.getContentUri("external"),
          "${MediaStore.MediaColumns.DATA} = ?",
          arrayOf(path)
        )
      }
    }
    // Also let the scanner look at each path (it drops what is gone and refreshes what is not).
    val done = CountDownLatch(paths.size)
    MediaScannerConnection.scanFile(context, paths.toTypedArray(), null) { _, _ -> done.countDown() }
    done.await(5, TimeUnit.SECONDS)
  }

  /** Calls `each` for every row of the images or the videos table that matches. `date` is milliseconds; `duration` is 0 for images. */
  private fun scan(
    video: Boolean,
    selection: String?,
    args: Array<String>?,
    each: (path: String, date: Long, size: Long, duration: Long) -> Unit
  ) {
    val uri =
      if (video) MediaStore.Video.Media.EXTERNAL_CONTENT_URI
      else MediaStore.Images.Media.EXTERNAL_CONTENT_URI
    val projection =
      arrayOf(
        MediaStore.MediaColumns.DATA,
        MediaStore.Images.Media.DATE_TAKEN,
        MediaStore.MediaColumns.DATE_MODIFIED,
        MediaStore.MediaColumns.DATE_ADDED,
        MediaStore.MediaColumns.SIZE,
        if (video) MediaStore.Video.Media.DURATION else MediaStore.MediaColumns.SIZE
      )
    context.contentResolver.query(uri, projection, selection, args, null)?.use { c ->
      while (c.moveToNext()) {
        val path = c.getString(0) ?: continue
        val taken = c.getLong(1)
        val modified = c.getLong(2) * 1000
        val added = c.getLong(3) * 1000
        val date = if (taken > 0) taken else if (modified > 0) modified else added
        each(path, date, c.getLong(4), if (video) c.getLong(5) else 0L)
      }
    }
  }

  private fun imageThumbnail(path: String, size: Int): String {
    val source = File(path)
    val dir = File(context.cacheDir, "image-thumbs").apply { mkdirs() }
    val name = "${path.hashCode().toUInt()}_${source.lastModified()}_${source.length()}_$size.jpg"
    val out = File(dir, name)
    if (out.exists() && out.length() > 0) return out.absolutePath

    // Read only the size first, then decode at the smallest scale that is still big enough:
    // a 12-megapixel photo is never fully loaded just to draw a small square.
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeFile(path, bounds)
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0) throw IOException("Not a picture")
    var sample = 1
    while (max(bounds.outWidth, bounds.outHeight) / (sample * 2) >= size) sample *= 2
    val decoded =
      BitmapFactory.decodeFile(path, BitmapFactory.Options().apply { inSampleSize = sample })
        ?: throw IOException("The picture can't be read")

    val matrix = Matrix()
    when (
      runCatching {
          ExifInterface(path)
            .getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
        }
        .getOrDefault(ExifInterface.ORIENTATION_NORMAL)
    ) {
      ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
      ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
      ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(270f)
      ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> matrix.postScale(-1f, 1f)
      ExifInterface.ORIENTATION_FLIP_VERTICAL -> matrix.postScale(1f, -1f)
      ExifInterface.ORIENTATION_TRANSPOSE -> {
        matrix.postRotate(90f)
        matrix.postScale(-1f, 1f)
      }
      ExifInterface.ORIENTATION_TRANSVERSE -> {
        matrix.postRotate(270f)
        matrix.postScale(-1f, 1f)
      }
    }
    val scale = size.toFloat() / max(decoded.width, decoded.height)
    if (scale < 1f) matrix.postScale(scale, scale)
    var bitmap = Bitmap.createBitmap(decoded, 0, 0, decoded.width, decoded.height, matrix, true)
    if (bitmap.hasAlpha()) {
      // JPEG has no see-through parts: put the picture on white.
      val flat = Bitmap.createBitmap(bitmap.width, bitmap.height, Bitmap.Config.ARGB_8888)
      Canvas(flat).apply {
        drawColor(Color.WHITE)
        drawBitmap(bitmap, 0f, 0f, null)
      }
      bitmap = flat
    }
    FileOutputStream(out).use { bitmap.compress(Bitmap.CompressFormat.JPEG, 82, it) }
    return out.absolutePath
  }

  private fun videoThumbnail(path: String, size: Int): String {
    val source = File(path)
    val dir = File(context.cacheDir, "video-thumbs").apply { mkdirs() }
    val name = "${path.hashCode().toUInt()}_${source.lastModified()}_${source.length()}_$size.jpg"
    val out = File(dir, name)
    if (out.exists() && out.length() > 0) return out.absolutePath

    val retriever = MediaMetadataRetriever()
    try {
      retriever.setDataSource(path)
      val frame =
        retriever.getFrameAtTime(1_000_000, MediaMetadataRetriever.OPTION_CLOSEST_SYNC)
          ?: retriever.getFrameAtTime(0)
          ?: throw IOException("The video has no picture to show")
      val scale = size.toFloat() / max(frame.width, frame.height)
      val bitmap =
        if (scale < 1f) {
          Bitmap.createScaledBitmap(
            frame,
            max(1, (frame.width * scale).roundToInt()),
            max(1, (frame.height * scale).roundToInt()),
            true
          )
        } else {
          frame
        }
      FileOutputStream(out).use { bitmap.compress(Bitmap.CompressFormat.JPEG, 80, it) }
    } finally {
      runCatching { retriever.release() }
    }
    return out.absolutePath
  }
}
