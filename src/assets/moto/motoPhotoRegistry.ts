export type MotoPhotoAngle = 'side' | 'three_quarter' | 'front' | 'rear' | 'detail';

export const MOTO_LOCAL_PHOTO_IDS: ReadonlySet<string> = new Set([
  'barton_gt_125',
  'bashan_200',
  'benelli_trk_502',
  'bmw_f_900_r',
  'bse_j1_250',
  'canam_outlander_1000r',
  'canam_outlander_700',
  'cfmoto_450mt',
  'cfmoto_650mt',
  'cfmoto_cforce_450',
  'cfmoto_cforce_520',
  'cfmoto_cforce_625',
  'dualtron_thunder_3',
  'dualtron_victor',
  'ducati_panigale_v2',
  'eride_pro_ss',
  'honda_cb125r',
  'honda_crf250r',
  'husqvarna_fc_250',
  'junak_rx_one_125',
  'kawasaki_kx250',
  'kawasaki_z900',
  'kayo_au180',
  'kayo_k2_250',
  'kayo_t2_230',
  'kove_450_rally',
  'ktm_250_sxf',
  'ktm_450_sxf',
  'ktm_690_smc_r',
  'ktm_duke_390',
  'kukirin_g2',
  'kukirin_g2_max',
  'kukirin_g3_pro',
  'kukirin_g4',
  'mrf_140_rc',
  'polaris_sportsman_850',
  'romet_adv_125',
  'segway_e2_plus',
  'segway_f2',
  'stark_varg',
  'surron_light_bee_x',
  'surron_ultra_bee',
  'suzuki_gsx_8r',
  'suzuki_kingquad_750',
  'talaria_dragon',
  'talaria_sting_r',
  'xiaomi_4',
  'xiaomi_4_lite',
  'xiaomi_4_pro',
  'yamaha_grizzly_700',
  'yamaha_mt_07',
  'yamaha_mt_125',
  'yamaha_r7',
  'yamaha_yz250f',
  'ycf_bigy_150',
  'zontes_zt125_u',
]);

const WIKIMEDIA_QUERIES_FOR_REMAINING_7: Record<string, string> = {
  honda_cb650r: 'Honda CB650R motorcycle',
  kawasaki_ninja_400: 'Kawasaki Ninja 400 motorcycle',
  gasgas_mc_250f: 'GasGas MC 250F motocross',
  ktm_300_exc: 'KTM 300 EXC enduro',
  ktm_350_excf: 'KTM 350 EXC-F enduro',
  honda_crf300l: 'Honda CRF300L dual sport',
  yamaha_wr250f: 'Yamaha WR250F enduro',
};

const CACHE_STORAGE_KEY = 'moto_wiki_photo_cache_v1';

function readWikiCache(): Record<string, string> {
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

function writeWikiCache(cache: Record<string, string>): void {
  try {
    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // ignore storage errors
  }
}

const memoryWikiCache: Record<string, string | null> = {};
const inflightRequests: Record<string, Promise<string | null> | undefined> = {};

export function getImmediateMotoPhotoUrl(modelId: string): string | null {
  if (MOTO_LOCAL_PHOTO_IDS.has(modelId)) {
    return `/assets/moto/${modelId}.jpg`;
  }
  if (memoryWikiCache[modelId]) {
    return memoryWikiCache[modelId] || null;
  }
  const disk = readWikiCache();
  if (disk[modelId]) {
    memoryWikiCache[modelId] = disk[modelId];
    return disk[modelId];
  }
  return null;
}

export async function resolveMotoPhotoUrl(modelId: string): Promise<string | null> {
  const immediate = getImmediateMotoPhotoUrl(modelId);
  if (immediate) return immediate;

  const query = WIKIMEDIA_QUERIES_FOR_REMAINING_7[modelId];
  if (!query) return null;
  if (memoryWikiCache[modelId] === null) return null;

  const existing = inflightRequests[modelId];
  if (existing) return existing;

  const promise = (async () => {
    try {
      const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
        query
      )}&gsrnamespace=6&gsrlimit=4&prop=imageinfo&iiprop=url|mime&iiurlwidth=640&format=json&origin=*`;
      const res = await fetch(url);
      if (!res.ok) {
        memoryWikiCache[modelId] = null;
        return null;
      }
      const data = await res.json();
      const pages = Object.values((data?.query?.pages || {}) as Record<string, any>);
      for (const page of pages) {
        const info = page?.imageinfo?.[0];
        const mime = String(info?.mime || '').toLowerCase();
        const thumbUrl = info?.thumburl || info?.url;
        if (thumbUrl && (mime.includes('jpeg') || mime.includes('png') || mime.includes('webp'))) {
          memoryWikiCache[modelId] = thumbUrl;
          const disk = readWikiCache();
          disk[modelId] = thumbUrl;
          writeWikiCache(disk);
          return thumbUrl;
        }
      }
      memoryWikiCache[modelId] = null;
      return null;
    } catch {
      memoryWikiCache[modelId] = null;
      return null;
    } finally {
      delete inflightRequests[modelId];
    }
  })();

  inflightRequests[modelId] = promise;
  return promise;
}
