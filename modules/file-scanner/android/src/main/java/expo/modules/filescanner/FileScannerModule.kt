package expo.modules.filescanner

import android.app.Activity
import android.content.ContentUris
import android.os.Build
import android.provider.MediaStore
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val TRASH_REQUEST_CODE = 0x2E1E

/**
 * Android helpers for ZeroClutter. Task 1.5: move media to the system trash (restorable for 30 days)
 * in ONE system dialog. expo-media-library only offers permanent delete. File scanning comes in task 3.1.
 */
class FileScannerModule : Module() {
  private var pendingTrash: Promise? = null

  override fun definition() = ModuleDefinition {
    Name("FileScanner")

    /** Resolves true if the user allowed the move to trash, false if they cancelled the dialog. */
    AsyncFunction("trashMedia") { imageIds: List<String>, videoIds: List<String>, promise: Promise ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
        promise.reject("ERR_TRASH_UNSUPPORTED", "The system trash needs Android 11 or newer", null)
        return@AsyncFunction
      }
      val activity = appContext.currentActivity
      if (activity == null) {
        promise.reject("ERR_NO_ACTIVITY", "No foreground activity to show the dialog", null)
        return@AsyncFunction
      }
      if (pendingTrash != null) {
        promise.reject("ERR_TRASH_BUSY", "A trash dialog is already open", null)
        return@AsyncFunction
      }
      val uris = imageIds.map { ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, it.toLong()) } +
        videoIds.map { ContentUris.withAppendedId(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, it.toLong()) }
      if (uris.isEmpty()) {
        promise.resolve(true)
        return@AsyncFunction
      }
      val request = MediaStore.createTrashRequest(activity.contentResolver, uris, true)
      pendingTrash = promise
      activity.runOnUiThread {
        try {
          activity.startIntentSenderForResult(request.intentSender, TRASH_REQUEST_CODE, null, 0, 0, 0)
        } catch (e: Exception) {
          pendingTrash = null
          promise.reject("ERR_TRASH_FAILED", e.message ?: "Could not open the trash dialog", e)
        }
      }
    }

    OnActivityResult { _, (requestCode, resultCode, _) ->
      if (requestCode != TRASH_REQUEST_CODE) return@OnActivityResult
      val promise = pendingTrash ?: return@OnActivityResult
      pendingTrash = null
      promise.resolve(resultCode == Activity.RESULT_OK)
    }
  }
}
