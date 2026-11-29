package expo.modules.remotefs

import java.io.File
import java.io.IOException
import java.util.Properties
import jcifs.CIFSContext
import jcifs.config.PropertyConfiguration
import jcifs.context.BaseContext
import jcifs.smb.NtlmPasswordAuthenticator
import jcifs.smb.SmbFile
import org.apache.commons.net.ftp.FTP
import org.apache.commons.net.ftp.FTPClient
import org.apache.commons.net.ftp.FTPReply

/** One line of a remote folder. `modified` is milliseconds since 1970, 0 when the server doesn't say. */
data class RemoteEntry(
  val name: String,
  val isDirectory: Boolean,
  val size: Long,
  val modified: Long
)

/** What every kind of share can do. Paths are absolute on the server and start with "/". */
interface RemoteClient {
  fun list(path: String): List<RemoteEntry>
  fun makeDirectory(path: String)
  /** A file, or a folder with everything in it. */
  fun remove(path: String)
  fun rename(from: String, to: String)
  fun download(path: String, dest: File)
  fun upload(source: File, path: String)
  fun close()
}

private const val COPY_BUFFER = 64 * 1024

/** SMB, through jcifs-ng. */
class SmbClient(config: ShareConfig) : RemoteClient {
  private val context: CIFSContext
  private val base: String

  init {
    val props = Properties().apply {
      // Names are looked up in DNS only (an address or a name the phone can resolve).
      setProperty("jcifs.resolveOrder", "DNS")
      setProperty("jcifs.smb.client.dfs.disabled", "true")
      setProperty("jcifs.smb.client.connTimeout", "15000")
      setProperty("jcifs.smb.client.responseTimeout", "30000")
      setProperty("jcifs.smb.client.soTimeout", "35000")
    }
    val root = BaseContext(PropertyConfiguration(props))
    context =
      if (config.username.isBlank()) {
        // No user typed: the server's "guest" account (jcifs-ng has no shortcut for it in every version).
        root.withCredentials(NtlmPasswordAuthenticator("", "guest", ""))
      } else {
        // "DOMAIN\user" or "DOMAIN;user" carries the domain along.
        val raw = config.username.trim()
        val cut = raw.indexOfAny(charArrayOf('\\', ';'))
        val domain = if (cut > 0) raw.substring(0, cut) else ""
        val user = if (cut > 0) raw.substring(cut + 1) else raw
        root.withCredentials(NtlmPasswordAuthenticator(domain, user, config.password))
      }
    val port = if (config.port > 0) config.port else 445
    base = "smb://${config.host}:$port/${config.share}"
  }

  private fun dir(path: String) = SmbFile(base + path.trimEnd('/') + "/", context)

  /** A file or folder; a folder's address must end with a slash. */
  private fun open(path: String): SmbFile {
    val url = base + path.trimEnd('/')
    val file = SmbFile(url, context)
    return if (file.isDirectory) SmbFile("$url/", context) else file
  }

  override fun list(path: String): List<RemoteEntry> =
    (dir(path).listFiles() ?: emptyArray()).map { f ->
      val isDir = f.isDirectory
      RemoteEntry(f.name.trimEnd('/'), isDir, if (isDir) 0L else f.length(), f.lastModified())
    }

  override fun makeDirectory(path: String) = dir(path).mkdir()

  override fun remove(path: String) = open(path).delete()

  override fun rename(from: String, to: String) {
    val source = open(from)
    val target = SmbFile(base + to.trimEnd('/') + if (source.isDirectory) "/" else "", context)
    source.renameTo(target)
  }

  override fun download(path: String, dest: File) {
    open(path).inputStream.use { input ->
      dest.outputStream().use { out -> input.copyTo(out, COPY_BUFFER) }
    }
  }

  override fun upload(source: File, path: String) {
    val target = SmbFile(base + path.trimEnd('/'), context)
    try {
      target.outputStream.use { out ->
        source.inputStream().use { input -> input.copyTo(out, COPY_BUFFER) }
      }
    } catch (e: Exception) {
      runCatching { target.delete() } // no half-written file left behind
      throw e
    }
  }

  override fun close() {
    runCatching { context.close() }
  }
}

/** FTP, through Apache Commons Net. One connection, so only one thing at a time. */
class FtpClient(private val config: ShareConfig) : RemoteClient {
  private val ftp = FTPClient()

  init {
    connect()
  }

  private fun connect() {
    ftp.setConnectTimeout(15_000)
    ftp.setDefaultTimeout(30_000)
    ftp.setControlEncoding("UTF-8")
    ftp.connect(config.host, if (config.port > 0) config.port else 21)
    val anonymous = config.username.isBlank()
    val ok =
      ftp.login(
        if (anonymous) "anonymous" else config.username,
        if (anonymous) "anonymous@" else config.password
      )
    if (!ok) {
      val reply = ftp.replyString.orEmpty().trim()
      runCatching { ftp.disconnect() }
      throw IOException(if (reply.isEmpty()) "Login failed" else reply)
    }
    ftp.enterLocalPassiveMode()
    ftp.setFileType(FTP.BINARY_FILE_TYPE)
    ftp.setBufferSize(COPY_BUFFER)
    ftp.setDataTimeout(60_000)
    ftp.setListHiddenFiles(true)
  }

  /** The server may have closed the connection while it sat idle: connect again if so. */
  private fun alive() {
    val ok = ftp.isConnected && runCatching { ftp.sendNoOp() }.getOrDefault(false)
    if (!ok) {
      runCatching { ftp.disconnect() }
      connect()
    }
  }

  private fun fail(): Nothing =
    throw IOException(ftp.replyString.orEmpty().trim().ifEmpty { "The server refused" })

  override fun list(path: String): List<RemoteEntry> = synchronized(this) {
    alive()
    // Moving into the folder first works with names that have spaces in them.
    if (!ftp.changeWorkingDirectory(path)) fail()
    val files = ftp.listFiles()
    if (!FTPReply.isPositiveCompletion(ftp.replyCode)) fail()
    files
      .filter { it.name != null && it.name != "." && it.name != ".." }
      .map {
        RemoteEntry(
          it.name.substringAfterLast('/'),
          it.isDirectory,
          if (it.isDirectory) 0L else it.size,
          it.timestamp?.timeInMillis ?: 0L
        )
      }
  }

  override fun makeDirectory(path: String) = synchronized(this) {
    alive()
    if (!ftp.makeDirectory(path)) fail()
  }

  override fun remove(path: String) = synchronized(this) {
    alive()
    removeRecursively(path)
  }

  private fun removeRecursively(path: String) {
    if (ftp.deleteFile(path)) return // it was a file
    for (entry in list(path)) removeRecursively(path.trimEnd('/') + "/" + entry.name)
    if (!ftp.removeDirectory(path)) fail()
  }

  override fun rename(from: String, to: String) = synchronized(this) {
    alive()
    if (!ftp.rename(from, to)) fail()
  }

  override fun download(path: String, dest: File) = synchronized(this) {
    alive()
    dest.outputStream().use { out -> if (!ftp.retrieveFile(path, out)) fail() }
  }

  override fun upload(source: File, path: String) = synchronized(this) {
    alive()
    try {
      source.inputStream().use { input -> if (!ftp.storeFile(path, input)) fail() }
    } catch (e: Exception) {
      runCatching { ftp.deleteFile(path) } // no half-written file left behind
      throw e
    }
  }

  override fun close() {
    runCatching { ftp.logout() }
    runCatching { ftp.disconnect() }
  }
}

/** Open connections, one per share, kept for the next call. */
object Clients {
  private val cache = HashMap<String, RemoteClient>()

  private fun keyOf(c: ShareConfig) =
    listOf(c.protocol, c.host, c.port, c.share, c.username, c.password).joinToString("\u0000")

  @Synchronized
  private fun get(c: ShareConfig): RemoteClient =
    cache.getOrPut(keyOf(c)) {
      if (c.protocol == "ftp") FtpClient(c) else SmbClient(c)
    }

  @Synchronized
  private fun drop(c: ShareConfig) {
    cache.remove(keyOf(c))?.let { runCatching { it.close() } }
  }

  /** Runs `block` on the share's connection; if it fails, once more on a fresh one (the old one may have gone stale). */
  fun <T> use(config: ShareConfig, block: (RemoteClient) -> T): T =
    try {
      block(get(config))
    } catch (first: Exception) {
      drop(config)
      block(get(config))
    }
}
