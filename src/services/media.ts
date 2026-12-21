// Photo/video library access. Screens call this, never expo-media-library directly.
import { getPermissionsAsync, requestPermissionsAsync, type PermissionResponse } from 'expo-media-library';
import { Linking } from 'react-native';

export type MediaAccess = 'all' | 'limited' | 'denied' | 'undetermined';

function toAccess(response: PermissionResponse): MediaAccess {
  if (response.granted) return response.accessPrivileges === 'limited' ? 'limited' : 'all';
  return response.canAskAgain && response.status === 'undetermined' ? 'undetermined' : 'denied';
}

export async function getMediaAccess(): Promise<MediaAccess> {
  return toAccess(await getPermissionsAsync(false, ['photo', 'video']));
}

/**
 * Shows the system permission dialog.
 * photosOnly: ask for photos without videos ("Choose photos only" in the design).
 * On Android 14+ and iOS the dialog itself also offers "select photos" (limited access).
 */
export async function requestMediaAccess(photosOnly = false): Promise<MediaAccess> {
  return toAccess(await requestPermissionsAsync(false, photosOnly ? ['photo'] : ['photo', 'video']));
}

/** Opens this app's page in the phone's Settings, to turn access back on. */
export function openAppSettings(): Promise<void> {
  return Linking.openSettings();
}
