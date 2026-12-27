import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Crosshair,
  ExternalLink,
  HeartPulse,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { SafetyMap, type MapMarkerItem } from '@/components/SafetyMap';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { AED_STATUS_STYLES, formatRelativeTime } from '@/lib/labels';
import {
  buildGoogleMapsNavUrl,
  fetchSingaporeAeds,
  formatDistance,
  haversineKm,
  lookupSingaporePostalCode,
} from '@/services/aedService';
import { getDataProvider } from '@/services/dataProvider';
import type { AedUnit } from '@/types/models';

const DEFAULT_REF = {
  label: 'Bishan Central (Default Reference)',
  lat: 1.3508,
  lng: 103.8485,
};

export function AedMapPage() {
  const { demoVersion } = useAuth();
  const { pushToast } = useToast();
  const [searchParams] = useSearchParams();

  const [aeds, setAeds] = useState<AedUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [usedLiveApi, setUsedLiveApi] = useState(false);
  const [liveCount, setLiveCount] = useState(0);

  const [refPoint, setRefPoint] = useState(DEFAULT_REF);
  const [mapCenter, setMapCenter] = useState<[number, number]>([DEFAULT_REF.lat, DEFAULT_REF.lng]);
  const [mapZoom, setMapZoom] = useState(13);

  const [postalInput, setPostalInput] = useState(() => searchParams.get('postal') ?? '');
  const [searchingPostal, setSearchingPostal] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);

  const [queryText, setQueryText] = useState('');
  const [only24h, setOnly24h] = useState(false);
  const [onlyOperational, setOnlyOperational] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const loadAeds = async () => {
    setLoading(true);
    try {
      const provider = await getDataProvider();
      const overrides = await provider.listAedOverrides();
      const res = await fetchSingaporeAeds(overrides);
      setAeds(res.units);
      setUsedLiveApi(res.usedLiveApi);
      setLiveCount(res.liveCount);
      if (res.units.length > 0) {
        setSelectedId((prev) => prev ?? res.units[0]?.id ?? null);
      }
    } catch (err) {
      console.error('[AedMapPage] failed to load AEDs', err);
      pushToast('Could not refresh AED feed', {
        description: 'Showing cached verified Singapore registry.',
        tone: 'warning',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAeds();
  }, [demoVersion]);

  useEffect(() => {
    const initialPostal = (searchParams.get('postal') ?? '').replace(/\D/g, '');
    if (!/^\d{6}$/.test(initialPostal)) return;
    let active = true;
    (async () => {
      const result = await lookupSingaporePostalCode(initialPostal);
      if (!active || !result) return;
      setPostalInput(initialPostal);
      setRefPoint({ label: result.label, lat: result.lat, lng: result.lng });
      setMapCenter([result.lat, result.lng]);
      setMapZoom(15);
    })();
    return () => {
      active = false;
    };
  }, [searchParams]);

  const rankedAeds = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return aeds
      .filter((unit) => {
        if (only24h && !unit.is24Hours) return false;
        if (onlyOperational && unit.status !== 'operational') return false;
        if (!q) return true;
        return (
          unit.buildingName.toLowerCase().includes(q) ||
          unit.locationDescription.toLowerCase().includes(q) ||
          unit.postalCode.includes(q) ||
          unit.district.toLowerCase().includes(q)
        );
      })
      .map((unit) => ({
        unit,
        distanceKm: haversineKm(refPoint.lat, refPoint.lng, unit.lat, unit.lng),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [aeds, queryText, only24h, onlyOperational, refPoint]);

  const selectedEntry = useMemo(() => {
    if (!selectedId) return rankedAeds[0] ?? null;
    return rankedAeds.find((item) => item.unit.id === selectedId) ?? rankedAeds[0] ?? null;
  }, [rankedAeds, selectedId]);

  const markers = useMemo<MapMarkerItem[]>(() => {
    const items: MapMarkerItem[] = rankedAeds.slice(0, 75).map(({ unit }) => ({
      id: unit.id,
      lat: unit.lat,
      lng: unit.lng,
      label: `${unit.buildingName} (S${unit.postalCode})`,
      color: AED_STATUS_STYLES[unit.status].dot,
      selected: selectedEntry?.unit.id === unit.id,
      kind: 'aed',
    }));

    items.push({
      id: '__reference__',
      lat: refPoint.lat,
      lng: refPoint.lng,
      label: refPoint.label,
      color: '#0eb2c9',
      kind: 'user',
    });

    return items;
  }, [rankedAeds, selectedEntry, refPoint]);

  const handlePostalSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = postalInput.replace(/\D/g, '');
    if (!/^\d{6}$/.test(cleaned)) {
      pushToast('Enter a valid 6-digit Singapore postal code', {
        description: 'Example: 579837 (Bishan), 238801 (Orchard), 639798 (NTU).',
        tone: 'warning',
      });
      return;
    }

    setSearchingPostal(true);
    try {
      const result = await lookupSingaporePostalCode(cleaned);
      if (!result) {
        pushToast('Postal code could not be resolved', { tone: 'error' });
        return;
      }
      setRefPoint({ label: result.label, lat: result.lat, lng: result.lng });
      setMapCenter([result.lat, result.lng]);
      setMapZoom(15);
      pushToast(`Ranked AEDs near S${result.postalCode}`, {
        description: result.label,
        tone: 'success',
      });
    } catch {
      pushToast('Postal search encountered an error', { tone: 'error' });
    } finally {
      setSearchingPostal(false);
    }
  };

  const handleUseGps = () => {
    if (!('geolocation' in navigator)) {
      pushToast('Geolocation not supported in this browser', { tone: 'warning' });
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        setRefPoint({ label: 'Your Current GPS Location', lat, lng });
        setMapCenter([lat, lng]);
        setMapZoom(15);
        setLocatingGps(false);
        pushToast('GPS location locked', {
          description: 'Sorted nearest operational AEDs around your position.',
          tone: 'success',
        });
      },
      () => {
        setLocatingGps(false);
        pushToast('GPS permission unavailable', {
          description: 'Use 6-digit Singapore postal code search instead.',
          tone: 'warning',
        });
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  const handleSelectAed = (id: string) => {
    if (id === '__reference__') return;
    const found = rankedAeds.find((r) => r.unit.id === id);
    if (!found) return;
    setSelectedId(id);
    setMapCenter([found.unit.lat, found.unit.lng]);
    setMapZoom(16);
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 px-5 py-8 sm:px-8 lg:px-12">
      {/* 顶部标题与数据源状态 */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-harbor-50 px-3 py-1 text-xs font-semibold text-harbor-700 ring-1 ring-harbor-200">
            <HeartPulse className="h-3.5 w-3.5 text-rose-600" />
            Interactive Singapore AED Locator
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-harbor-950 sm:text-3xl">
            Find the closest 24-hour AED near you
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Active reference: <strong className="text-slate-900">{refPoint.label}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold ${
              usedLiveApi
                ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                : 'bg-sky-50 text-sky-800 ring-1 ring-sky-200'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {usedLiveApi
              ? `Live data.gov.sg (+${liveCount}) + Verified Registry (${aeds.length} total)`
              : `Verified SG Registry Fallback (${aeds.length} units)`}
          </span>
          <button
            type="button"
            onClick={() => void loadAeds()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* 检索与筛选栏 */}
      <div className="card-surface p-4 sm:p-5">
        <div className="grid gap-3 lg:grid-cols-12">
          <form onSubmit={handlePostalSearch} className="flex gap-2 lg:col-span-4">
            <div className="relative flex-1">
              <MapPin className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={postalInput}
                onChange={(e) => setPostalInput(e.target.value.replace(/\D/g, ''))}
                placeholder="6-digit SG postal (e.g. 238801)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-harbor-500 focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={searchingPostal}
              className="btn-miku px-4 py-2.5 text-sm disabled:opacity-60"
            >
              {searchingPostal ? 'Locating…' : 'Search'}
            </button>
          </form>

          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Filter by building, MRT, district, or description…"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-harbor-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:col-span-4 lg:justify-end">
            <button
              type="button"
              onClick={handleUseGps}
              disabled={locatingGps}
              className="inline-flex items-center gap-1.5 rounded-xl border border-harbor-300 bg-harbor-50 px-3.5 py-2.5 text-sm font-semibold text-harbor-800 hover:bg-harbor-100"
            >
              <Crosshair className="h-4 w-4" />
              {locatingGps ? 'Locating…' : 'Use GPS'}
            </button>

            <button
              type="button"
              onClick={() => setOnly24h((v) => !v)}
              aria-pressed={only24h}
              className={`rounded-xl border px-3 py-2.5 text-sm font-semibold ${
                only24h
                  ? 'border-miku-500 bg-miku-500 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-miku-50'
              }`}
            >
              24h Only
            </button>

            <button
              type="button"
              onClick={() => setOnlyOperational((v) => !v)}
              aria-pressed={onlyOperational}
              className={`rounded-xl border px-3 py-2.5 text-sm font-medium ${
                onlyOperational
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Operational
            </button>
          </div>
        </div>
      </div>

      {/* 地图 + 最近 AED 列表双栏 */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7 xl:col-span-8">
          <div className="card-surface p-3">
            <SafetyMap
              center={mapCenter}
              zoom={mapZoom}
              markers={markers}
              selectedId={selectedEntry?.unit.id}
              onSelectMarker={handleSelectAed}
              className="h-[460px] w-full rounded-xl lg:h-[540px]"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-2 text-xs text-slate-600">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Operational
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> Needs Check
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-600" /> Out of Service
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-harbor-500" /> Search Origin
                </span>
              </div>
              <span>Showing {Math.min(rankedAeds.length, 75)} pins on map</span>
            </div>
          </div>

          {/* 选中 AED 详细卡片 */}
          {selectedEntry ? (
            <div className="card-surface animate-msg-in p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        AED_STATUS_STYLES[selectedEntry.unit.status].badge
                      }`}
                    >
                      {AED_STATUS_STYLES[selectedEntry.unit.status].label}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {selectedEntry.unit.is24Hours ? '24-Hour Public Access' : 'Building Hours'}
                    </span>
                    <span className="rounded-full bg-harbor-50 px-2.5 py-0.5 text-xs font-semibold text-harbor-700">
                      {formatDistance(selectedEntry.distanceKm)} away
                    </span>
                  </div>
                  <h2 className="mt-2.5 text-xl font-bold text-slate-900">
                    {selectedEntry.unit.buildingName}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {selectedEntry.unit.locationDescription}
                  </p>
                </div>

                <a
                  href={buildGoogleMapsNavUrl(
                    selectedEntry.unit.lat,
                    selectedEntry.unit.lng,
                    selectedEntry.unit.buildingName
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-miku px-4 py-2.5 text-sm"
                >
                  Navigate via Google Maps
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">Postal & Floor</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    S{selectedEntry.unit.postalCode} · {selectedEntry.unit.floorLevel}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">Unit / Zone</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {selectedEntry.unit.unitNumber} · {selectedEntry.unit.district}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">
                    Battery / Pads Expiry
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {selectedEntry.unit.batteryExpiry} / {selectedEntry.unit.padExpiry}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">Last Checked</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {formatRelativeTime(selectedEntry.unit.lastInspectedAt)}
                  </p>
                </div>
              </div>

              {selectedEntry.unit.notes ? (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>{selectedEntry.unit.notes}</span>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* 右侧按距离排序列表 */}
        <div className="card-surface flex max-h-[760px] flex-col overflow-hidden lg:col-span-5 xl:col-span-4">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-slate-900">
              Nearest AED Units ({rankedAeds.length})
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Sorted by straight-line distance from search origin
            </p>
          </div>

          <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Loading Singapore AED locations…
              </div>
            ) : rankedAeds.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No AED units match the current filters.
              </div>
            ) : (
              rankedAeds.slice(0, 40).map(({ unit, distanceKm }) => {
                const isSelected = selectedEntry?.unit.id === unit.id;
                const badge = AED_STATUS_STYLES[unit.status];
                return (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => handleSelectAed(unit.id)}
                    className={`w-full px-5 py-4 text-left transition-colors ${
                      isSelected ? 'bg-harbor-50/90' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900">{unit.buildingName}</p>
                      <span className="shrink-0 rounded-lg bg-white px-2 py-0.5 text-xs font-bold text-harbor-700 ring-1 ring-slate-200">
                        {formatDistance(distanceKm)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                      {unit.locationDescription}
                    </p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className={`rounded-full px-2 py-0.5 font-semibold ${badge.badge}`}>
                        {badge.label}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Clock className="h-3 w-3" />
                        {unit.is24Hours ? '24h' : 'Daytime'}
                      </span>
                      <span className="text-slate-500">
                        {unit.floorLevel} · S{unit.postalCode}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
