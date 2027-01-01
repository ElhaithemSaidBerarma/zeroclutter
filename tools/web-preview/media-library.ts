// expo-media-library (new and legacy API) over the sample library.
import { assetById, assets, removed, uriOf } from './library';

const granted = { granted: true, status: 'granted', canAskAgain: true, expires: 'never', accessPrivileges: 'all' };
export const getPermissionsAsync = async () => granted;
export const requestPermissionsAsync = async () => granted;
export const MediaType = { photo: 'photo', video: 'video', audio: 'audio', unknown: 'unknown' };
export const SortBy = { creationTime: 'creationTime' };

type Options = {
  first?: number;
  after?: string;
  album?: string;
  mediaType?: string | string[];
  createdAfter?: number;
  createdBefore?: number;
};

export async function getAssetsAsync(o: Options = {}) {
  const kinds = o.mediaType ? [o.mediaType].flat() : ['photo'];
  const all = assets.filter(
    (a) =>
      !removed.has(a.id) &&
      kinds.includes(a.kind) &&
      (!o.album || a.album === o.album) &&
      (!o.createdAfter || a.createdAt >= o.createdAfter) &&
      (!o.createdBefore || a.createdAt < o.createdBefore),
  );
  const start = o.after ? Number(o.after) : 0;
  const end = Math.min(start + (o.first ?? 20), all.length);
  return {
    assets: all.slice(start, end).map((a) => ({
      id: a.id,
      uri: uriOf(a),
      mediaType: a.kind,
      creationTime: a.createdAt,
      width: a.width,
      height: a.height,
      duration: a.durationS,
    })),
    endCursor: String(end),
    hasNextPage: end < all.length,
    totalCount: all.length,
  };
}

export const getAlbumsAsync = async () => [
  { id: 'camera', title: 'Camera' },
  { id: 'screenshots', title: 'Screenshots' },
  { id: 'whatsapp', title: 'WhatsApp Images' },
];
export const getAssetInfoAsync = async (id: string) => ({ localUri: uriOf(assetById(id)!) });
export const deleteAssetsAsync = async (ids: string[]) => {
  ids.forEach((id) => removed.add(id));
  return true;
};
