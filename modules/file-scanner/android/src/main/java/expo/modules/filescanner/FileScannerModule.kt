package expo.modules.filescanner

import android.app.Activity
import android.content.ContentUris
import android.content.ContentValues
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.ParcelFileDescriptor
import android.provider.MediaStore
import android.provider.Settings
import android.util.Size
import android.webkit.MimeTypeMap
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

private const val TRASH_REQUEST_CODE = 0x2E1E
private const val LIST_CACHE_MS = 60_000L

/**
 * Android helpers for ZeroClutter.
 * - Task 1.5: move media to the system trash (restorable for 30 days) in ONE system dialog.
 * - Task 3.1: all-files access, file listing, folder sizes, trashing files.
 * - Task 2.2 follow-up: media sorted by size straight from MediaStore (Big videos deck).
 */
class FileScannerModule : Module() {
  /** Called once with true (allowed) / false (cancelled) when the trash dialog closes. */
  private var pendingTrash: ((Boolean) -> Unit)? = null

  @Volatile private var scanCancelled = false

  private var listCache: Triple<String, Long, List<FileEntry>>? = null

  private data class FileEntry(val name: String, val path: String, val size: Long, val modified: Long)

  private val context
    get() = appContext.reactContext ?: throw IllegalStateException("React context is not available")

  override fun definition() = ModuleDefinition {
    Name("FileScanner")

    Events("onScanProgress")

    // ---- Media trash (task 1.5) ----

    /** Resolves true if the user allowed the move to trash, false if they cancelled the dialog. */
    AsyncFunction("trashMedia") { imageIds: List<String>, videoIds: List<String>, promise: Promise ->
      val uris = imageIds.map { ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, it.toLong()) } +
        videoIds.map { ContentUris.withAppendedId(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, it.toLong()) }
      if (uris.isEmpty()) {
        promise.resolve(true)
        return@AsyncFunction
      }
      requestTrash(uris, promise) { allowed -> promise.resolve(allowed) }
    }

    // ---- All files access (task 3.1) ----

    Function("hasAllFilesAccess") {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && Environment.isExternalStorageManager()
    }

    /** Opens this app's "All files access" page in Settings. The app re-checks when it comes back. */
    Function("requestAllFilesAccess") {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        val intent = Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:${context.packageName}"))
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        try {
          context.startActivity(intent)
        } catch (e: Exception) {
          context.startActivity(Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        }
        true
      } else {
        false
      }
    }

    /** The shared storage root, e.g. /storage/emulated/0. */
    Function("storageRoot") {
      Environment.getExternalStorageDirectory().absolutePath
    }

    // ---- Files (task 3.1) ----

    /**
     * Files under `dirs` (recursive), biggest first, optionally only these extensions (lowercase, no dot).
     * The full list is kept for a minute so paging through it is cheap. Runs off the main thread.
     */
    AsyncFunction("listFiles") { dirs: List<String>, extensions: List<String>?, offset: Int, limit: Int ->
      val key = dirs.joinToString("|") + "#" + (extensions?.joinToString(",") ?: "*")
      val cached = listCache
      val all: List<FileEntry> =
        if (cached != null && cached.first == key && System.currentTimeMillis() - cached.second < LIST_CACHE_MS) {
          cached.third
        } else {
          val wanted = extensions?.map { it.lowercase() }?.toSet()
          val found = ArrayList<FileEntry>()
          val seen = HashSet<String>()
          for (dir in dirs) {
            walk(File(dir)) { file ->
              if ((wanted == null || file.extension.lowercase() in wanted) && seen.add(file.absolutePath)) {
                found.add(FileEntry(file.name, file.absolutePath, file.length(), file.lastModified()))
              }
            }
          }
          found.sortByDescending { it.size }
          listCache = Triple(key, System.currentTimeMillis(), found)
          found
        }
      val page = all.drop(offset.coerceAtLeast(0)).take(limit.coerceAtLeast(0)).map { entry ->
        mapOf(
          "name" to entry.name,
          "path" to entry.path,
          "size" to entry.size.toDouble(),
          "mime" to mimeOf(entry.name),
          "modified" to entry.modified.toDouble(),
          "sourceApp" to sourceAppOf(entry.path),
        )
      }
      mapOf("files" to page, "total" to all.size)
    }

    /**
     * Size and file count of every folder under `root`, down to `depth` levels (deeper folders are
     * counted into their parent). Emits onScanProgress; stop with cancelScan(). Runs off the main thread.
     */
    AsyncFunction("folderSizes") { root: String, depth: Int ->
      scanCancelled = false
      val results = ArrayList<Map<String, Any>>()
      val progress = ScanProgress()
      measure(File(root), 0, depth, results, progress)
      sendEvent("onScanProgress", mapOf("files" to progress.files, "path" to root, "done" to true))
      mapOf("folders" to results, "cancelled" to scanCancelled)
    }

    Function("cancelScan") {
      scanCancelled = true
    }

    /**
     * Photos, videos and audio go to the system trash in one dialog (the dialog only accepts those).
     * Other indexed files (APK, PDF, ZIP...) are marked trashed directly, which All files access allows;
     * if Android refuses, and for files it does not index, they are deleted. The app confirms first.
     * Nothing happens if the dialog is cancelled.
     */
    AsyncFunction("trashFiles") { paths: List<String>, promise: Promise ->
      val ids = mediaStoreIds(paths)
      val types = mediaTypes(paths.filter { ids.containsKey(it) })
      val media = paths.filter { ids.containsKey(it) && (types[it] ?: 0) in 1..3 }
      val others = paths.filter { it !in media }

      val finish = { allowed: Boolean ->
        if (!allowed) {
          promise.resolve(
            mapOf("cancelled" to true, "trashed" to emptyList<String>(), "deleted" to emptyList<String>(), "failed" to emptyList<String>()),
          )
        } else {
          val trashed = ArrayList<String>(media)
          val deleted = ArrayList<String>()
          val failed = ArrayList<String>()
          for (path in others) {
            val id = ids[path]
            if (id != null && trashDirectly(id)) {
              trashed.add(path)
            } else if (File(path).delete()) {
              deleted.add(path)
            } else {
              failed.add(path)
            }
          }
          promise.resolve(mapOf("cancelled" to false, "trashed" to trashed, "deleted" to deleted, "failed" to failed))
        }
      }

      if (media.isEmpty()) {
        finish(true)
      } else {
        val uris = media.map { ContentUris.withAppendedId(MediaStore.Files.getContentUri("external"), ids.getValue(it)) }
        requestTrash(uris, promise, finish)
      }
    }

    // ---- Media sorted by size (Big videos) ----

    /** Photos or videos straight from MediaStore, biggest first, with their size. */
    AsyncFunction("listMediaBySize") { kind: String, offset: Int, limit: Int ->
      val isVideo = kind == "video"
      val collection = if (isVideo) MediaStore.Video.Media.EXTERNAL_CONTENT_URI else MediaStore.Images.Media.EXTERNAL_CONTENT_URI
      val projection = mutableListOf(
        MediaStore.MediaColumns._ID,
        MediaStore.MediaColumns.DATA,
        MediaStore.MediaColumns.SIZE,
        MediaStore.MediaColumns.WIDTH,
        MediaStore.MediaColumns.HEIGHT,
        MediaStore.MediaColumns.DATE_TAKEN,
        MediaStore.MediaColumns.DATE_ADDED,
      )
      if (isVideo) projection.add(MediaStore.Video.VideoColumns.DURATION)
      val items = ArrayList<Map<String, Any?>>()
      var total = 0
      context.contentResolver
        .query(collection, projection.toTypedArray(), null, null, "${MediaStore.MediaColumns.SIZE} DESC")
        ?.use { cursor ->
          total = cursor.count
          val end = minOf(offset + limit, total)
          var position = offset
          while (position < end && cursor.moveToPosition(position)) {
            val taken = cursor.getLong(5)
            val created = if (taken > 0) taken else cursor.getLong(6) * 1000
            items.add(
              mapOf(
                "id" to cursor.getLong(0).toString(),
                "uri" to "file://" + cursor.getString(1),
                "size" to cursor.getLong(2).toDouble(),
                "width" to cursor.getInt(3),
                "height" to cursor.getInt(4),
                "createdAt" to created.toDouble(),
                "durationS" to (if (isVideo) cursor.getLong(7) / 1000.0 else null),
              ),
            )
            position += 1
          }
        }
      mapOf("items" to items, "total" to total)
    }

    // ---- Smart decks (tasks 6.5 / 6.6) ----

    /**
     * Every photo in MediaStore with what the duplicates and blurry decks need. One query, no decoding.
     * `modified` is ms; `screenshot` is true for files in a Screenshots folder.
     */
    AsyncFunction("imageIndex") {
      val projection = arrayOf(
        MediaStore.MediaColumns._ID,
        MediaStore.MediaColumns.DATE_MODIFIED,
        MediaStore.MediaColumns.DATE_TAKEN,
        MediaStore.MediaColumns.DATE_ADDED,
        MediaStore.MediaColumns.SIZE,
        MediaStore.MediaColumns.WIDTH,
        MediaStore.MediaColumns.HEIGHT,
        MediaStore.MediaColumns.DATA,
      )
      val items = ArrayList<Map<String, Any>>()
      context.contentResolver
        .query(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, projection, null, null, "${MediaStore.MediaColumns.DATE_ADDED} DESC")
        ?.use { c ->
          while (c.moveToNext()) {
            val taken = c.getLong(2)
            val path = c.getString(7) ?: ""
            items.add(
              mapOf(
                "id" to c.getLong(0).toString(),
                "modified" to (c.getLong(1) * 1000).toDouble(),
                "createdAt" to (if (taken > 0) taken else c.getLong(3) * 1000).toDouble(),
                "size" to c.getLong(4).toDouble(),
                "width" to c.getInt(5),
                "height" to c.getInt(6),
                "screenshot" to path.lowercase().contains("screenshot"),
              ),
            )
          }
        }
      items
    }

    /**
     * Decodes each photo once as a small thumbnail and returns a 64-bit difference hash (16 hex chars,
     * near-identical photos differ by a few bits) and a sharpness score (variance of the Laplacian on a
     * 128x128 grey copy; low = blurry). Photos that can't be read are left out. Runs off the main thread.
     */
    AsyncFunction("imageSignatures") { ids: List<String> ->
      val out = ArrayList<Map<String, Any>>()
      for (id in ids) {
        val uri = ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id.toLongOrNull() ?: continue)
        val bitmap = try { thumbnailOf(uri) } catch (e: Exception) { null } ?: continue
        try {
          out.add(mapOf("id" to id, "hash" to dHash(bitmap), "sharpness" to sharpness(bitmap)))
        } finally {
          bitmap.recycle()
        }
      }
      out
    }

    /**
     * Version 2 (owner test 2026-12-24): 4 photos at a time, and a 16x16 grey copy ("grey", 512 hex chars) so
     * look-alikes can be confirmed shape to shape (plain logos on white fooled the hash alone).
     */
    AsyncFunction("imageSignatures2") { ids: List<String> ->
      val pool = java.util.concurrent.Executors.newFixedThreadPool(4)
      try {
        val jobs = ids.map { id ->
          pool.submit<Map<String, Any>?> {
            val uri = ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, id.toLongOrNull() ?: return@submit null)
            val bitmap = try { thumbnailOf(uri) } catch (e: Exception) { null } ?: return@submit null
            try {
              mapOf("id" to id, "hash" to dHash(bitmap), "sharpness" to sharpness(bitmap), "grey" to grey16(bitmap))
            } catch (e: Exception) {
              null
            } finally {
              bitmap.recycle()
            }
          }
        }
        jobs.mapNotNull { try { it.get() } catch (e: Exception) { null } }
      } finally {
        pool.shutdown()
      }
    }

    // ---- Faster storage map (task 6.3) ----

    /**
     * Same result shape as folderSizes, but from MediaStore's index (no disk walk), so it takes about a
     * second. Files Android doesn't index (hidden folders, .nomedia) are missing: the full walk stays the
     * accurate rescan.
     */
    AsyncFunction("folderSizesFast") { root: String, depth: Int ->
      val base = root.trimEnd('/')
      val totals = HashMap<String, LongArray>() // path -> [bytes, count]
      context.contentResolver
        .query(
          MediaStore.Files.getContentUri("external"),
          arrayOf(MediaStore.MediaColumns.DATA, MediaStore.MediaColumns.SIZE),
          "${MediaStore.MediaColumns.DATA} LIKE ? AND ${MediaStore.MediaColumns.SIZE} > 0",
          arrayOf("$base/%"),
          null,
        )?.use { c ->
          while (c.moveToNext()) {
            val path = c.getString(0) ?: continue
            if (path.contains("/.") || path.contains("/Android/data") || path.contains("/Android/obb")) continue
            val size = c.getLong(1)
            val parts = path.substring(base.length + 1).split('/')
            // Root plus each parent folder down to `depth` levels gets this file.
            var dir = base
            for (level in 0..minOf(depth, parts.size - 1)) {
              if (level > 0) dir = "$dir/${parts[level - 1]}"
              val t = totals.getOrPut(dir) { LongArray(2) }
              t[0] += size
              t[1] += 1
            }
          }
        }
      val folders = totals.map { (path, t) -> mapOf("path" to path, "bytes" to t[0].toDouble(), "fileCount" to t[1].toInt()) }
      mapOf("folders" to folders, "cancelled" to false)
    }

    // ---- File cards (task 3.2) ----

    /** Opens the file in the app the user picks (system viewer). Only files Android has indexed. */
    AsyncFunction("openFile") { path: String, mime: String? ->
      val id = mediaStoreIds(listOf(path))[path] ?: throw IllegalStateException("ERR_NOT_INDEXED")
      val uri = ContentUris.withAppendedId(MediaStore.Files.getContentUri("external"), id)
      val type = mime ?: mimeOf(path) ?: "*/*"
      val view = Intent(Intent.ACTION_VIEW).setDataAndType(uri, type).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      val chooser = Intent.createChooser(view, null).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)
      context.startActivity(chooser)
      true
    }

    /** First page of a PDF as a PNG in the cache (made once per file version), plus the page count. */
    AsyncFunction("pdfThumbnail") { path: String, width: Int ->
      val source = File(path)
      val dir = File(context.cacheDir, "pdf-thumbs").apply { mkdirs() }
      val out = File(dir, "${(path + source.lastModified()).hashCode()}_$width.png")
      ParcelFileDescriptor.open(source, ParcelFileDescriptor.MODE_READ_ONLY).use { fd ->
        PdfRenderer(fd).use { renderer ->
          val pages = renderer.pageCount
          if (!out.exists() && pages > 0) {
            renderer.openPage(0).use { page ->
              val height = (width.toFloat() * page.height / page.width).toInt().coerceAtLeast(1)
              val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
              bitmap.eraseColor(Color.WHITE)
              page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
              out.outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 90, it) }
              bitmap.recycle()
            }
          }
          mapOf("uri" to "file://" + out.absolutePath, "pages" to pages)
        }
      }
    }

    /** APK: the app's name, version and icon (PNG in the cache), read from the file itself. */
    AsyncFunction("apkInfo") { path: String ->
      val pm = context.packageManager
      val info = pm.getPackageArchiveInfo(path, 0) ?: throw IllegalStateException("ERR_NOT_APK")
      val app = info.applicationInfo ?: throw IllegalStateException("ERR_NOT_APK")
      app.sourceDir = path
      app.publicSourceDir = path
      val dir = File(context.cacheDir, "apk-icons").apply { mkdirs() }
      val out = File(dir, "${(path + File(path).lastModified()).hashCode()}.png")
      if (!out.exists()) {
        val drawable = app.loadIcon(pm)
        val size = 192
        val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        drawable.setBounds(0, 0, size, size)
        drawable.draw(canvas)
        out.outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
        bitmap.recycle()
      }
      val installed = try {
        pm.getPackageInfo(info.packageName, 0)
        true
      } catch (e: Exception) {
        false
      }
      mapOf(
        "label" to app.loadLabel(pm).toString(),
        "version" to (info.versionName ?: ""),
        "packageName" to info.packageName,
        "installed" to installed,
        "icon" to "file://" + out.absolutePath,
      )
    }

    /** ZIP (and APK-like zips): number of entries and the first names, without extracting. */
    AsyncFunction("zipPreview") { path: String ->
      val names = ArrayList<String>()
      var count = 0
      java.util.zip.ZipFile(path).use { zip ->
        val entries = zip.entries()
        while (entries.hasMoreElements()) {
          val entry = entries.nextElement()
          if (entry.isDirectory) continue
          count += 1
          if (names.size < 6) names.add(entry.name.substringAfterLast('/'))
        }
      }
      mapOf("count" to count, "names" to names)
    }

    /** Any archive (zip, jar, rar, 7z, tar, tar.gz/tgz, tar.xz): file count and the first names. */
    AsyncFunction("archivePreview") { path: String ->
      val names = ArrayList<String>()
      var count = 0
      val add = { name: String, isDir: Boolean ->
        if (!isDir) {
          count += 1
          if (names.size < 6) names.add(name.replace('\\', '/').substringAfterLast('/'))
        }
      }
      val lower = path.lowercase()
      when {
        lower.endsWith(".rar") ->
          com.github.junrar.Archive(File(path)).use { archive ->
            for (header in archive.fileHeaders) add(header.fileName, header.isDirectory)
          }
        lower.endsWith(".7z") -> {
          if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) throw IllegalStateException("ERR_UNSUPPORTED")
          org.apache.commons.compress.archivers.sevenz.SevenZFile.builder().setFile(File(path)).get().use { archive ->
            for (entry in archive.entries) add(entry.name, entry.isDirectory)
          }
        }
        lower.endsWith(".tar") || lower.endsWith(".tar.gz") || lower.endsWith(".tgz") || lower.endsWith(".tar.xz") || lower.endsWith(".gz") -> {
          val raw = java.io.BufferedInputStream(java.io.FileInputStream(path))
          val stream: java.io.InputStream = when {
            lower.endsWith(".xz") -> org.apache.commons.compress.compressors.xz.XZCompressorInputStream(raw)
            lower.endsWith(".gz") || lower.endsWith(".tgz") -> java.util.zip.GZIPInputStream(raw)
            else -> raw
          }
          if (lower.endsWith(".gz") && !lower.endsWith(".tar.gz")) {
            // A single gzipped file: one entry, its name without .gz.
            stream.close()
            add(File(path).name.removeSuffix(".gz").removeSuffix(".GZ"), false)
          } else {
            org.apache.commons.compress.archivers.tar.TarArchiveInputStream(stream).use { tar ->
              var entry = tar.nextEntry
              while (entry != null) {
                add(entry.name, entry.isDirectory)
                entry = tar.nextEntry
              }
            }
          }
        }
        else ->
          java.util.zip.ZipFile(path).use { zip ->
            val entries = zip.entries()
            while (entries.hasMoreElements()) {
              val entry = entries.nextElement()
              add(entry.name, entry.isDirectory)
            }
          }
      }
      mapOf("count" to count, "names" to names)
    }

    OnActivityResult { _, (requestCode, resultCode, _) ->
      if (requestCode != TRASH_REQUEST_CODE) return@OnActivityResult
      val callback = pendingTrash ?: return@OnActivityResult
      pendingTrash = null
      callback(resultCode == Activity.RESULT_OK)
    }
  }

  private class ScanProgress {
    var files = 0
    var lastEmit = 0L
  }

  /** A small decoded copy of a photo: the system thumbnail on Android 10+, a sampled decode before. */
  private fun thumbnailOf(uri: Uri): Bitmap? {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      return context.contentResolver.loadThumbnail(uri, Size(256, 256), null)
    }
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    context.contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
    var sample = 1
    while (bounds.outWidth / (sample * 2) >= 256 && bounds.outHeight / (sample * 2) >= 256) sample *= 2
    val options = BitmapFactory.Options().apply { inSampleSize = sample }
    return context.contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, options) }
  }

  private fun grey(pixel: Int): Int = (Color.red(pixel) * 299 + Color.green(pixel) * 587 + Color.blue(pixel) * 114) / 1000

  /** Difference hash: 9x8 grey copy, one bit per "left pixel brighter than right". */
  private fun dHash(source: Bitmap): String {
    val small = Bitmap.createScaledBitmap(source, 9, 8, true)
    var bits = 0L
    for (y in 0 until 8) {
      for (x in 0 until 8) {
        bits = bits shl 1
        if (grey(small.getPixel(x, y)) > grey(small.getPixel(x + 1, y))) bits = bits or 1L
      }
    }
    if (small != source) small.recycle()
    return String.format("%016x", bits)
  }

  /** 16x16 grey copy as 512 hex chars (one byte per pixel). */
  private fun grey16(source: Bitmap): String {
    val n = 16
    val small = Bitmap.createScaledBitmap(source, n, n, true)
    val pixels = IntArray(n * n)
    small.getPixels(pixels, 0, n, 0, 0, n, n)
    if (small != source) small.recycle()
    val sb = StringBuilder(n * n * 2)
    for (p in pixels) sb.append(String.format("%02x", grey(p)))
    return sb.toString()
  }

  /** Variance of the 4-neighbour Laplacian on a 128x128 grey copy. */
  private fun sharpness(source: Bitmap): Double {
    val n = 128
    val small = Bitmap.createScaledBitmap(source, n, n, true)
    val pixels = IntArray(n * n)
    small.getPixels(pixels, 0, n, 0, 0, n, n)
    if (small != source) small.recycle()
    val g = IntArray(n * n) { grey(pixels[it]) }
    var sum = 0.0
    var sumSq = 0.0
    var count = 0
    for (y in 1 until n - 1) {
      for (x in 1 until n - 1) {
        val i = y * n + x
        val lap = (g[i - 1] + g[i + 1] + g[i - n] + g[i + n] - 4 * g[i]).toDouble()
        sum += lap
        sumSq += lap * lap
        count++
      }
    }
    val mean = sum / count
    return sumSq / count - mean * mean
  }

  /** Folder size walk for folderSizes. Returns bytes and file count of `dir`. */
  private fun measure(dir: File, level: Int, depth: Int, results: MutableList<Map<String, Any>>, progress: ScanProgress): Pair<Long, Int> {
    var bytes = 0L
    var count = 0
    val children = dir.listFiles() ?: return Pair(0L, 0)
    for (child in children) {
      if (scanCancelled) break
      if (isSkipped(child)) continue
      if (child.isDirectory) {
        val (childBytes, childCount) = measure(child, level + 1, depth, results, progress)
        bytes += childBytes
        count += childCount
      } else {
        bytes += child.length()
        count += 1
        progress.files += 1
        val now = System.currentTimeMillis()
        if (now - progress.lastEmit > 250) {
          progress.lastEmit = now
          sendEvent("onScanProgress", mapOf("files" to progress.files, "path" to dir.absolutePath))
        }
      }
    }
    if (level <= depth) results.add(mapOf("path" to dir.absolutePath, "bytes" to bytes.toDouble(), "fileCount" to count))
    return Pair(bytes, count)
  }

  /** Marks one indexed file trashed without a dialog (restorable 30 days). false if Android refuses. */
  private fun trashDirectly(id: Long): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return false
    return try {
      val uri = ContentUris.withAppendedId(MediaStore.Files.getContentUri("external"), id)
      val values = ContentValues().apply { put(MediaStore.MediaColumns.IS_TRASHED, 1) }
      context.contentResolver.update(uri, values, null, null) > 0
    } catch (e: Exception) {
      false
    }
  }

  /** MediaStore media type (1 image, 2 audio, 3 video, 0 other) for indexed paths. */
  private fun mediaTypes(paths: List<String>): Map<String, Int> {
    val types = HashMap<String, Int>()
    val uri = MediaStore.Files.getContentUri("external")
    for (chunk in paths.chunked(400)) {
      val selection = "${MediaStore.MediaColumns.DATA} IN (${chunk.joinToString(",") { "?" }})"
      context.contentResolver
        .query(uri, arrayOf(MediaStore.MediaColumns.DATA, MediaStore.Files.FileColumns.MEDIA_TYPE), selection, chunk.toTypedArray(), null)
        ?.use { cursor ->
          while (cursor.moveToNext()) types[cursor.getString(0)] = cursor.getInt(1)
        }
    }
    return types
  }

  /** Shows the system "Move to trash?" dialog for these content URIs. */
  private fun requestTrash(uris: List<Uri>, promise: Promise, onResult: (Boolean) -> Unit) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
      promise.reject("ERR_TRASH_UNSUPPORTED", "The system trash needs Android 11 or newer", null)
      return
    }
    val activity = appContext.currentActivity
    if (activity == null) {
      promise.reject("ERR_NO_ACTIVITY", "No foreground activity to show the dialog", null)
      return
    }
    if (pendingTrash != null) {
      promise.reject("ERR_TRASH_BUSY", "A trash dialog is already open", null)
      return
    }
    val request = try {
      MediaStore.createTrashRequest(activity.contentResolver, uris, true)
    } catch (e: Exception) {
      promise.reject("ERR_TRASH_FAILED", e.message ?: "Android refused the trash request", e)
      return
    }
    pendingTrash = onResult
    activity.runOnUiThread {
      try {
        activity.startIntentSenderForResult(request.intentSender, TRASH_REQUEST_CODE, null, 0, 0, 0)
      } catch (e: Exception) {
        pendingTrash = null
        promise.reject("ERR_TRASH_FAILED", e.message ?: "Could not open the trash dialog", e)
      }
    }
  }

  /** MediaStore ids for the given absolute paths (only those it has indexed). */
  private fun mediaStoreIds(paths: List<String>): Map<String, Long> {
    val ids = HashMap<String, Long>()
    val uri = MediaStore.Files.getContentUri("external")
    for (chunk in paths.chunked(400)) {
      val selection = "${MediaStore.MediaColumns.DATA} IN (${chunk.joinToString(",") { "?" }})"
      context.contentResolver
        .query(uri, arrayOf(MediaStore.MediaColumns._ID, MediaStore.MediaColumns.DATA), selection, chunk.toTypedArray(), null)
        ?.use { cursor ->
          while (cursor.moveToNext()) ids[cursor.getString(1)] = cursor.getLong(0)
        }
    }
    return ids
  }

  /** Recursively visits files, skipping hidden folders and Android/data, Android/obb. */
  private fun walk(dir: File, onFile: (File) -> Unit) {
    val children = dir.listFiles() ?: return
    for (child in children) {
      if (isSkipped(child)) continue
      if (child.isDirectory) walk(child, onFile) else onFile(child)
    }
  }

  private fun isSkipped(file: File): Boolean {
    if (file.name.startsWith(".")) return true
    val path = file.absolutePath
    return path.contains("/Android/data") || path.contains("/Android/obb")
  }

  private fun mimeOf(name: String): String? =
    MimeTypeMap.getSingleton().getMimeTypeFromExtension(name.substringAfterLast('.', "").lowercase())

  private fun sourceAppOf(path: String): String {
    val p = path.lowercase()
    return when {
      "whatsapp" in p -> "WhatsApp"
      "telegram" in p -> "Telegram"
      "/download" in p -> "Download"
      "/documents" in p -> "Documents"
      "/dcim" in p -> "Camera"
      else -> File(path).parentFile?.name ?: ""
    }
  }
}
