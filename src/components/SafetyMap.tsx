import { useEffect, useRef } from 'react';
import L from 'leaflet';

export interface MapMarkerItem {
  id: string;
  lat: number;
  lng: number;
  label: string;
  color: string;
  selected?: boolean;
  kind?: 'aed' | 'incident' | 'user' | 'pick';
}

interface SafetyMapProps {
  center?: [number, number];
  zoom?: number;
  markers: MapMarkerItem[];
  selectedId?: string | null;
  onSelectMarker?: (id: string) => void;
  onPickLocation?: (lat: number, lng: number) => void;
  className?: string;
}

const SG_CENTER: [number, number] = [1.3521, 103.8198];

function createPinIcon(color: string, selected: boolean, kind: MapMarkerItem['kind']): L.DivIcon {
  const size = selected ? 34 : kind === 'user' || kind === 'pick' ? 30 : 24;
  const ring = selected ? 'box-shadow:0 0 0 5px rgba(34,199,219,0.34);' : 'box-shadow:0 3px 8px rgba(15,23,42,0.24);';
  const symbol =
    kind === 'user'
      ? '<circle cx="12" cy="12" r="4.5" fill="#ffffff"/>'
      : kind === 'incident'
        ? '<path d="M12 7v6m0 3.5h.01" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>'
        : '<path d="M13 5L7.5 13h4l-1 6L16.5 11h-4l.5-6Z" fill="#ffffff"/>';

  return L.divIcon({
    className: 'sg-marker-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:2.5px solid #ffffff;display:flex;align-items:center;justify-content:center;${ring}transition:transform 160ms ease;"><svg width="${Math.round(
      size * 0.58
    )}" height="${Math.round(size * 0.58)}" viewBox="0 0 24 24" fill="none">${symbol}</svg></div>`,
  });
}

export function SafetyMap({
  center = SG_CENTER,
  zoom = 12,
  markers,
  selectedId,
  onSelectMarker,
  onPickLocation,
  className = 'h-[480px] w-full rounded-2xl',
}: SafetyMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const pickHandlerRef = useRef(onPickLocation);
  const selectHandlerRef = useRef(onSelectMarker);

  pickHandlerRef.current = onPickLocation;
  selectHandlerRef.current = onSelectMarker;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);

    map.on('click', (evt: L.LeafletMouseEvent) => {
      pickHandlerRef.current?.(
        Number(evt.latlng.lat.toFixed(5)),
        Number(evt.latlng.lng.toFixed(5))
      );
    });

    mapRef.current = map;
    layerRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView(center, zoom, { animate: true });
  }, [center[0], center[1], zoom]);

  useEffect(() => {
    const group = layerRef.current;
    if (!group) return;
    group.clearLayers();

    for (const item of markers) {
      if (!Number.isFinite(item.lat) || !Number.isFinite(item.lng)) continue;
      const isSelected = Boolean(item.selected || (selectedId && item.id === selectedId));
      const marker = L.marker([item.lat, item.lng], {
        icon: createPinIcon(item.color, isSelected, item.kind),
        zIndexOffset: isSelected ? 600 : item.kind === 'user' ? 500 : 100,
      });

      // 使用纯文本 tooltip，绝不拼接原始 HTML 字符串
      marker.bindTooltip(item.label, {
        direction: 'top',
        offset: [0, -14],
        opacity: 0.96,
      });

      marker.on('click', () => {
        selectHandlerRef.current?.(item.id);
      });

      marker.addTo(group);
    }
  }, [markers, selectedId]);

  return (
    <div
      ref={containerRef}
      className={`overflow-hidden border border-slate-200 bg-slate-100 ${className}`}
      aria-label="Interactive Singapore safety map"
    />
  );
}
