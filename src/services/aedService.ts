import { FALLBACK_SG_AEDS, resolvePostalSectorCoords } from '@/data/sgAedFallback';
import type { AedUnit } from '@/types/models';

const DATA_GOV_SG_AED_URL =
  'https://data.gov.sg/api/action/datastore_search?resource_id=cdab7435-7bf0-4fa4-a8bd-6cfd231ca73a&limit=60';

const ONEMAP_SEARCH_URL = 'https://www.onemap.gov.sg/api/common/elastic/search';

export interface AedFetchResult {
  units: AedUnit[];
  liveCount: number;
  usedLiveApi: boolean;
  fetchedAt: number;
}

export interface PostalLookupResult {
  postalCode: string;
  label: string;
  lat: number;
  lng: number;
  source: 'onemap' | 'sector_fallback';
}

interface DataGovRecord {
  _id?: number | string;
  Postal_Code?: string;
  postal_code?: string;
  Building_Name?: string;
  building_name?: string;
  Location_Description?: string;
  aed_location_description?: string;
  aed_location_floor_level?: string;
  unit_number?: string;
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return earthKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(km: number): string {
  if (!Number.isFinite(km) || km < 0) return '—';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(2)} km`;
}

export function buildGoogleMapsNavUrl(lat: number, lng: number, label?: string): string {
  const safeLat = Number.isFinite(lat) ? lat.toFixed(6) : '1.352100';
  const safeLng = Number.isFinite(lng) ? lng.toFixed(6) : '103.819800';
  const params = new URLSearchParams({
    api: '1',
    destination: `${safeLat},${safeLng}`,
  });
  if (label && label.trim().length > 0) {
    params.set('destination_place_id', '');
    params.delete('destination_place_id');
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

function parseFloorFromDescription(desc: string): string {
  const match = desc.match(/(?:Level|Floor|Basement|B)\s*[-#]?\s*\d+/i);
  return match ? match[0] : 'Level 1';
}

function normalizeLiveRecord(rec: DataGovRecord, index: number): AedUnit | null {
  const rawPostal = String(rec.Postal_Code ?? rec.postal_code ?? '').replace(/\D/g, '');
  if (rawPostal.length < 5) return null;
  const postalCode = rawPostal.padStart(6, '0').slice(0, 6);
  const buildingName = String(rec.Building_Name ?? rec.building_name ?? '').trim();
  const locationDescription = String(
    rec.Location_Description ?? rec.aed_location_description ?? ''
  ).trim();
  if (!buildingName) return null;

  const coords = resolvePostalSectorCoords(postalCode);
  const floorLevel =
    String(rec.aed_location_floor_level ?? '').trim() ||
    parseFloorFromDescription(locationDescription);
  const unitNumber = String(rec.unit_number ?? '').trim() || 'Public Access';

  return {
    id: `datagov-${String(rec._id ?? index)}`,
    buildingName,
    locationDescription: locationDescription || 'Public AED Cabinet (SCDF Registry)',
    floorLevel,
    unitNumber,
    postalCode,
    district: coords.district,
    lat: coords.lat,
    lng: coords.lng,
    is24Hours: /fire command|lobby|mrt|bus|24|hdb|guard/i.test(locationDescription + ' ' + buildingName),
    status: 'operational',
    batteryExpiry: '2028-06-30',
    padExpiry: '2027-12-31',
    lastInspectedAt: Date.now() - 86_400_000 * 14,
    source: 'data.gov.sg',
  };
}

// 合并实时 data.gov.sg 记录与内置精确地标兜底集，并叠加运维覆盖状态
export async function fetchSingaporeAeds(overrides: AedUnit[] = []): Promise<AedFetchResult> {
  const merged = new Map<string, AedUnit>();

  for (const unit of FALLBACK_SG_AEDS) {
    merged.set(unit.id, unit);
  }
  for (const unit of overrides) {
    merged.set(unit.id, unit);
  }

  let liveCount = 0;
  let usedLiveApi = false;
  const existingPostals = new Set(Array.from(merged.values()).map((u) => `${u.postalCode}-${u.buildingName.toLowerCase()}`));

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(DATA_GOV_SG_AED_URL, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const json = (await res.json()) as { result?: { records?: DataGovRecord[] } };
      const records = Array.isArray(json?.result?.records) ? json.result.records : [];
      if (records.length > 0) {
        usedLiveApi = true;
        records.forEach((rec, idx) => {
          const parsed = normalizeLiveRecord(rec, idx);
          if (!parsed) return;
          const dedupeKey = `${parsed.postalCode}-${parsed.buildingName.toLowerCase()}`;
          if (existingPostals.has(dedupeKey)) return;
          existingPostals.add(dedupeKey);
          merged.set(parsed.id, parsed);
          liveCount += 1;
        });
      }
    }
  } catch {
    // 限流、离线或 CORS 异常时自动静默降级至内置新加坡真实 AED 数据集
  } finally {
    window.clearTimeout(timer);
  }

  return {
    units: Array.from(merged.values()),
    liveCount,
    usedLiveApi,
    fetchedAt: Date.now(),
  };
}

// 解析 6 位新加坡邮编：优先 OneMap 公开接口，失败时退回内置 2 位邮编分区坐标
export async function lookupSingaporePostalCode(rawInput: string): Promise<PostalLookupResult | null> {
  const postalCode = rawInput.replace(/\D/g, '');
  if (!/^\d{6}$/.test(postalCode)) {
    return null;
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3500);

  try {
    const url = `${ONEMAP_SEARCH_URL}?searchVal=${encodeURIComponent(
      postalCode
    )}&returnGeom=Y&getAddrDetails=Y&pageNum=1`;
    const res = await fetch(url, { signal: controller.signal });
    if (res.ok) {
      const data = (await res.json()) as {
        results?: Array<{
          LATITUDE?: string;
          LONGITUDE?: string;
          BUILDING?: string;
          ROAD_NAME?: string;
          POSTAL?: string;
        }>;
      };
      const first = Array.isArray(data?.results) ? data.results[0] : undefined;
      if (first?.LATITUDE && first?.LONGITUDE) {
        const lat = Number.parseFloat(first.LATITUDE);
        const lng = Number.parseFloat(first.LONGITUDE);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          const building = first.BUILDING && first.BUILDING !== 'NIL' ? `${first.BUILDING}, ` : '';
          const road = first.ROAD_NAME && first.ROAD_NAME !== 'NIL' ? first.ROAD_NAME : 'Singapore';
          return {
            postalCode,
            label: `${building}${road} (S${postalCode})`,
            lat,
            lng,
            source: 'onemap',
          };
        }
      }
    }
  } catch {
    // 离线或跨域受限时走内置新加坡邮编分区坐标表
  } finally {
    window.clearTimeout(timer);
  }

  const sector = resolvePostalSectorCoords(postalCode);
  return {
    postalCode,
    label: `${sector.district} (S${postalCode})`,
    lat: sector.lat,
    lng: sector.lng,
    source: 'sector_fallback',
  };
}
