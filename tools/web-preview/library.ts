// The sample phone: about 2,400 photos, 90 videos, some files and folders. All invented.
const DAY = 86_400_000;
const MB = 1024 * 1024;
const GB = 1024 * MB;
export const ROOT = '/storage/emulated/0';
export const DISK = { total: 128 * GB, available: 19.4 * GB };

const SCENES = [
  'cove', 'cat', 'couscous', 'town', 'desert', 'puppy', 'coffee', 'trail', 'oranges', 'street', 'plant', 'car', 'cake',
] as const; // prettier-ignore

/** Same number every time for the same seed, so screenshots can be repeated. */
const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export type Asset = {
  id: string;
  kind: 'photo' | 'video';
  album: 'camera' | 'screenshots' | 'whatsapp';
  picture: string;
  createdAt: number;
  size: number;
  width: number;
  height: number;
  durationS: number;
  /** Look-alike group, 0 = none. */
  group: number;
  blurry: boolean;
};

const PHOTOS = 2418;
const VIDEOS = 92;
/** Today at 9:41, so the library stays the same between reloads. */
const now = new Date().setHours(9, 41, 0, 0);

/** Groups of look-alikes at these positions in the list (newest first). */
const GROUPS = [
  { at: 20, pictures: ['flower1', 'flower2', 'flower3', 'flower4'] },
  { at: 31, pictures: ['pier1', 'pier2', 'pier3'] },
  { at: 47, pictures: ['cat', 'cat'] },
  { at: 58, pictures: ['town', 'town', 'town'] },
];
const BLURRY = ['flower4', 'pier3', 'pavement'];

function makePhotos(): Asset[] {
  const list: Asset[] = [];
  for (let i = 0; i < PHOTOS; i++) {
    const g = GROUPS.findIndex((x) => i >= x.at && i < x.at + x.pictures.length);
    const picture =
      g >= 0 ? GROUPS[g].pictures[i - GROUPS[g].at] : i % 97 === 14 ? 'pavement' : SCENES[i % SCENES.length];
    const album = g < 0 && i % 9 === 4 ? 'screenshots' : g < 0 && i % 7 === 3 ? 'whatsapp' : 'camera';
    const base = g >= 0 ? GROUPS[g].at : i;
    list.push({
      id: String(50_000 - i),
      kind: 'photo',
      album,
      picture,
      // About nine photos a day.
      createdAt: Math.round(now - base * (DAY / 9) - (g >= 0 ? (i - base) * 4000 : rand(i) * 3_600_000) - 40 * 60_000),
      size: Math.round((album === 'camera' ? 2.4 + rand(i + 7) * 3.4 : 0.3 + rand(i + 3) * 1.1) * MB),
      width: 3072,
      height: 4096,
      durationS: 0,
      group: g + 1,
      blurry: BLURRY.includes(picture),
    });
  }
  return list;
}

const makeVideos = (): Asset[] =>
  Array.from({ length: VIDEOS }, (_, i) => ({
    id: String(90_000 - i),
    kind: 'video' as const,
    album: i % 5 === 2 ? ('whatsapp' as const) : ('camera' as const),
    picture: SCENES[(i * 5 + 3) % SCENES.length],
    createdAt: now - i * 5 * DAY - 2 * DAY,
    size: Math.round((i % 5 === 2 ? 14 + rand(i) * 40 : 90 + rand(i) * 520) * MB),
    width: 1080,
    height: 1920,
    durationS: Math.round(12 + rand(i + 1) * 180),
    group: 0,
    blurry: false,
  }));

export const photos = makePhotos();
export const videos = makeVideos();
export const assets = [...photos, ...videos].sort((a, b) => b.createdAt - a.createdAt);
const byId = new Map(assets.map((a) => [a.id, a]));
export const assetById = (id: string) => byId.get(id);

/** Number at the end of a media uri, e.g. content://media/external/images/media/49987 or .../IMG_49987.jpg */
export const assetOfUri = (uri: string) => byId.get(/(\d+)(?:\.\w+)?$/.exec(uri)?.[1] ?? '');
export const uriOf = (a: Asset) => `file://${ROOT}/DCIM/Camera/IMG_${a.id}.${a.kind === 'photo' ? 'jpg' : 'mp4'}`;

export const removed = new Set<string>();

export const files = [
  ['Movies_backup_2024.zip', 'Download', 1840, 'zip'],
  ['Design_course_part3.zip', 'Download', 962, 'zip'],
  ['OldGame_v2.1.apk', 'Download', 418, 'apk'],
  ['Scan_contract_final_v7.pdf', 'Documents', 86, 'pdf'],
  ['Phone_manual_EN.pdf', 'Download', 42, 'pdf'],
  ['Recipe_book.pdf', 'WhatsApp', 31, 'pdf'],
  ['Weather_app.apk', 'Download', 24, 'apk'],
  ['Budget_2025.xlsx', 'Documents', 3, 'xlsx'],
].map(([name, app, mb, ext], i) => ({
  name: String(name),
  path: `${ROOT}/${app}/${name}`,
  size: Number(mb) * MB,
  mime: ext === 'pdf' ? 'application/pdf' : null,
  modified: now - (30 + i * 21) * DAY,
  sourceApp: String(app),
}));

const FOLDERS: [string, number, number][] = [
  ['DCIM', 31.2, 1840],
  ['DCIM/Camera', 29.6, 1712],
  ['DCIM/Screenshots', 1.6, 128],
  ['Android', 22.8, 5210],
  ['Android/media', 22.1, 5140],
  ['Android/media/com.whatsapp', 21.4, 5010],
  ['Movies', 9.7, 46],
  ['Movies/Series', 7.9, 12],
  ['Movies/Edits', 1.8, 34],
  ['Download', 6.9, 312],
  ['Download/Old', 2.2, 140],
  ['Music', 4.1, 612],
  ['Pictures', 2.6, 730],
  ['Documents', 1.3, 184],
  ['Recordings', 0.8, 65],
  ['Telegram', 3.4, 420],
];
export const folders = [
  { path: ROOT, bytes: 82.8 * GB, fileCount: 9419 },
  ...FOLDERS.map(([p, gb, fileCount]) => ({ path: `${ROOT}/${p}`, bytes: gb * GB, fileCount })),
];
