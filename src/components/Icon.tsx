import { SymbolView } from 'expo-symbols';
import { I18nManager } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import type { ColorToken } from '@/theme/tokens';

// Material Symbols (the design's icon set) on Android, SF Symbols on iPhone.
// Add icons here as screens need them: name from the Stitch HTML → iPhone equivalent.
const ICONS = {
  home: { android: 'home', ios: 'house' },
  layers: { android: 'layers', ios: 'square.stack.3d.up' },
  grid_view: { android: 'grid_view', ios: 'square.grid.2x2' },
  grass: { android: 'grass', ios: 'leaf' },
  spa: { android: 'spa', ios: 'leaf.fill' },
  eco: { android: 'eco', ios: 'leaf.circle' },
  local_florist: { android: 'local_florist', ios: 'camera.macro' },
  nutrition: { android: 'nutrition', ios: 'circle.hexagongrid.fill' },
  forest: { android: 'forest', ios: 'tree.fill' },
  deceased: { android: 'deceased', ios: 'leaf.arrow.triangle.circlepath' },
  ac_unit: { android: 'ac_unit', ios: 'snowflake' },
  water_drop: { android: 'water_drop', ios: 'drop.fill' },
  warning: { android: 'warning', ios: 'exclamationmark.triangle' },
  check: { android: 'check', ios: 'checkmark' },
  park: { android: 'park', ios: 'tree' },
  delete: { android: 'delete', ios: 'trash' },
  bar_chart: { android: 'bar_chart', ios: 'chart.bar' },
  photo_library: { android: 'photo_library', ios: 'photo.on.rectangle' },
  videocam: { android: 'videocam', ios: 'video' },
  description: { android: 'description', ios: 'doc.text' },
  lock: { android: 'lock', ios: 'lock.fill' },
  arrow_forward: { android: 'arrow_forward', ios: 'arrow.right' },
  folder_zip: { android: 'folder_zip', ios: 'doc.zipper' },
  verified_user: { android: 'verified_user', ios: 'checkmark.shield' },
  check_circle: { android: 'check_circle', ios: 'checkmark.circle' },
  no_photography: { android: 'no_photography', ios: 'camera.badge.ellipsis' },
  settings: { android: 'settings', ios: 'gearshape' },
  close: { android: 'close', ios: 'xmark' },
  question_mark: { android: 'question_mark', ios: 'questionmark' },
  shuffle: { android: 'shuffle', ios: 'shuffle' },
  history: { android: 'history', ios: 'clock.arrow.circlepath' },
  favorite: { android: 'favorite', ios: 'heart.fill' },
  undo: { android: 'undo', ios: 'arrow.uturn.backward' },
  delete_forever: { android: 'delete_forever', ios: 'trash.fill' },
  celebration: { android: 'celebration', ios: 'party.popper' },
  photo: { android: 'photo', ios: 'photo' },
  play_arrow: { android: 'play_arrow', ios: 'play.fill' },
  play_circle: { android: 'play_circle', ios: 'play.circle' },
  pause: { android: 'pause', ios: 'pause.fill' },
  volume_off: { android: 'volume_off', ios: 'speaker.slash.fill' },
  volume_up: { android: 'volume_up', ios: 'speaker.wave.2.fill' },
  auto_awesome: { android: 'auto_awesome', ios: 'sparkles' },
  swipe: { android: 'swipe', ios: 'hand.draw' },
  screenshot_monitor: { android: 'screenshot_monitor', ios: 'camera.viewfinder' },
  chat: { android: 'chat', ios: 'bubble.left' },
  folder: { android: 'folder', ios: 'folder' },
  content_copy: { android: 'content_copy', ios: 'doc.on.doc' },
  blur_on: { android: 'blur_on', ios: 'aqi.medium' },
  document_scanner: { android: 'document_scanner', ios: 'doc.viewfinder' },
  workspace_premium: { android: 'workspace_premium', ios: 'crown' },
  calendar_month: { android: 'calendar_month', ios: 'calendar' },
  picture_as_pdf: { android: 'picture_as_pdf', ios: 'doc.richtext' },
  android: { android: 'android', ios: 'app.badge' },
  insert_drive_file: { android: 'insert_drive_file', ios: 'doc' },
  visibility: { android: 'visibility', ios: 'eye' },
  download: { android: 'download', ios: 'arrow.down.circle' },
  send: { android: 'send', ios: 'paperplane' },
  music_note: { android: 'music_note', ios: 'music.note' },
  mic: { android: 'mic', ios: 'mic' },
  chevron_right: { android: 'chevron_right', ios: 'chevron.right' },
  refresh: { android: 'refresh', ios: 'arrow.clockwise' },
  arrow_back: { android: 'arrow_back', ios: 'arrow.left' },
  translate: { android: 'translate', ios: 'character.bubble' },
  palette: { android: 'palette', ios: 'paintpalette' },
  contrast: { android: 'contrast', ios: 'circle.lefthalf.filled' },
  pan_tool: { android: 'pan_tool', ios: 'hand.raised' },
  vibration: { android: 'vibration', ios: 'iphone.radiowaves.left.and.right' },
  tune: { android: 'tune', ios: 'slider.horizontal.3' },
  notifications: { android: 'notifications', ios: 'bell' },
  schedule: { android: 'schedule', ios: 'clock' },
  mood: { android: 'mood', ios: 'face.smiling' },
  share: { android: 'share', ios: 'square.and.arrow.up' },
  shield: { android: 'shield', ios: 'shield' },
  star: { android: 'star', ios: 'star' },
  info: { android: 'info', ios: 'info.circle' },
  folder_open: { android: 'folder_open', ios: 'folder' },
  bolt: { android: 'bolt', ios: 'bolt.fill' },
  verified: { android: 'verified', ios: 'checkmark.seal' },
  bedtime: { android: 'bedtime', ios: 'moon.zzz' },
  local_fire_department: { android: 'local_fire_department', ios: 'flame' },
} as const;

export type IconName = keyof typeof ICONS;

type Props = {
  name: IconName;
  /** Theme color token, e.g. 'primary' or 'on-surface-variant'. */
  color?: ColorToken;
  size?: number;
  /** Flip horizontally in Arabic (arrows). */
  mirrorInRTL?: boolean;
};

export function Icon({ name, color = 'on-surface', size = 24, mirrorInRTL = false }: Props) {
  const { colors } = useTheme();
  return (
    <SymbolView
      name={ICONS[name]}
      tintColor={colors[color]}
      size={size}
      style={mirrorInRTL && I18nManager.isRTL ? { transform: [{ scaleX: -1 }] } : undefined}
    />
  );
}
