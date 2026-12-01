package expo.modules.remotefs

import android.content.Context
import android.os.Build
import android.os.storage.StorageManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.io.File

/** A share as the app describes it (see src/storage/remote/native.ts). */
class ShareConfig : Record {
  @Field var id: String = ""
  @Field var protocol: String = "smb"
  @Field var host: String = ""
  @Field var port: Int = 0
  @Field var share: String = ""
  @Field var username: String = ""
  @Field var password: String = ""
}

class RemoteFsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("RemoteFs")

    // The storage volumes with the names Android gives them (SD card labels, USB drive names).
    Function("volumes") { volumes() }

    AsyncFunction("testConnection") { config: ShareConfig, path: String ->
      Clients.use(config) { it.list(path) }
      Unit
    }

    AsyncFunction("list") { config: ShareConfig, path: String ->
      Clients.use(config) { it.list(path) }.map { e ->
        mapOf(
          "name" to e.name,
          "isDirectory" to e.isDirectory,
          "size" to e.size,
          "modified" to e.modified
        )
      }
    }

    AsyncFunction("makeDirectory") { config: ShareConfig, path: String ->
      Clients.use(config) { it.makeDirectory(path) }
      Unit
    }

    AsyncFunction("remove") { config: ShareConfig, path: String ->
      Clients.use(config) { it.remove(path) }
      Unit
    }

    AsyncFunction("rename") { config: ShareConfig, from: String, to: String ->
      Clients.use(config) { it.rename(from, to) }
      Unit
    }

    AsyncFunction("download") { config: ShareConfig, path: String, localPath: String ->
      val dest = File(localPath)
      try {
        Clients.use(config) { it.download(path, dest) }
      } catch (e: Exception) {
        runCatching { dest.delete() } // no half-written file left behind
        throw e
      }
      Unit
    }

    AsyncFunction("upload") { config: ShareConfig, localPath: String, path: String ->
      val source = File(localPath)
      Clients.use(config) { it.upload(source, path) }
      Unit
    }

    // Auto upload: the app sets it up here; the scheduled work does it by itself, app closed.
    Function("backupConfigure") { json: String ->
      AutoBackup.configure(requireContext(), json)
      Unit
    }

    Function("backupStatus") { AutoBackup.statusJson(requireContext()) }

    Function("backupRunNow") {
      AutoBackup.runNow(requireContext())
      Unit
    }
  }

  private fun requireContext(): Context =
    appContext.reactContext ?: throw IllegalStateException("No context")

  private fun volumes(): List<Map<String, Any?>> {
    val context = appContext.reactContext ?: return emptyList()
    val manager = context.getSystemService(Context.STORAGE_SERVICE) as? StorageManager
      ?: return emptyList()
    return manager.storageVolumes.map { v ->
      val path: String? =
        if (Build.VERSION.SDK_INT >= 30) {
          v.directory?.absolutePath
        } else {
          runCatching { v.javaClass.getMethod("getPath").invoke(v) as? String }.getOrNull()
        }
      mapOf(
        "uuid" to v.uuid,
        "path" to path,
        "description" to (v.getDescription(context) ?: ""),
        "primary" to v.isPrimary,
        "removable" to v.isRemovable,
        "state" to v.state
      )
    }
  }
}
