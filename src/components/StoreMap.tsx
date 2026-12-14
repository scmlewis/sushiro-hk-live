import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import '../leaflet-fix';
import 'leaflet/dist/leaflet.css';
import { MAP_CENTER } from '../config';
import { SushiroStore, StoreQueueMap } from '../types';
import { getStoreDisplayStatus, getMarkerColor } from '../utils/status';
import { StoreMapLegend } from './StoreMapLegend';
import { Maximize2 } from 'lucide-react';

interface StoreMapProps {
  stores: SushiroStore[];
  queues: StoreQueueMap;
  userLocation: { latitude: number; longitude: number } | null;
  onSelectStore: (store: SushiroStore) => void;
  embedded?: boolean;
  highlightedStoreId?: number | null;
}

const HK_BOUNDS = L.latLngBounds(
  [[22.15, 113.85], [22.65, 114.40]] as [[number, number], [number, number]]
);

function createMarkerIcon(store: SushiroStore, isPreview = false): L.DivIcon {
   const status = getStoreDisplayStatus(store);
   const color = getMarkerColor(status.accentColor);
   const label = !status.isClosed ? `${store.waitingGroup}組` : status.waitText;
   const previewRing = isPreview
     ? `box-shadow: 0 0 0 3px rgba(255,255,255,0.9), 0 0 16px rgba(255,255,255,0.45), 0 4px 12px rgba(0,0,0,0.5); transform: scale(1.14); animation: marker-pulse 1s ease-in-out infinite;`
     : `box-shadow: 0 2px 8px rgba(0,0,0,0.4);`;

    return L.divIcon({
      className: 'sushiro-marker',
      html: `<div style="
        background: ${color};
        color: #fff;
        font-size: 12px;
        font-weight: 900;
        padding: 5px 10px;
        border-radius: 9999px;
        white-space: nowrap;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        line-height: 1;
        ${previewRing}
        border: 2px solid rgba(255,255,255,0.9);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        letter-spacing: 0.02em;
        transition: transform 0.15s ease, opacity 0.15s ease;
        will-change: transform, opacity;
      ">${label}</div>`,
      iconSize: [46, 22],
      iconAnchor: [23, 11],
    });
 }

function FitBoundsOnce({ stores }: { stores: SushiroStore[] }) {
  const map = useMap();
  const fitted = useRef(false);

  useEffect(() => {
    if (fitted.current || stores.length === 0) return;
    fitted.current = true;

    const storeBounds = L.latLngBounds(stores.map(s => [s.latitude, s.longitude] as [number, number]));
    const combined = HK_BOUNDS.extend(storeBounds.getCenter());
    map.fitBounds(combined, { padding: [40, 40], maxZoom: 14 });

    if (map.getZoom() < 10) {
      map.setZoom(10);
    }
  }, [stores, map]);

  return null;
}

function MaxBounds() {
  const map = useMap();
  useEffect(() => {
    map.setMaxBounds(HK_BOUNDS);
  }, [map]);
  return null;
}

function UserLocationMarker({ location }: { location: { latitude: number; longitude: number } }) {
  const icon = useMemo(() => L.divIcon({
    className: 'user-location-marker',
    html: `<div style="
      width: 18px;
      height: 18px;
      background: #3b82f6;
      border: 3px solid #fff;
      border-radius: 50%;
      box-shadow: 0 0 0 3px rgba(59,130,246,0.3), 0 2px 8px rgba(0,0,0,0.3);
    "/>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  }), []);

  return <Marker position={[location.latitude, location.longitude]} icon={icon} />;
}

function ScrollLock() {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);
  return null;
}



function MapReinit({ stores }: { stores: SushiroStore[] }) {
  const map = useMap();
  const prevCount = useRef(stores.length);

  useEffect(() => {
    if (prevCount.current !== stores.length) {
      prevCount.current = stores.length;
      map.invalidateSize();
    }
  }, [stores, map]);

  return null;
}

function MapFocusController({
  stores,
  highlightedStoreId,
  embedded,
}: {
  stores: SushiroStore[];
  highlightedStoreId: number | null;
  embedded: boolean;
}) {
  const map = useMap();
  const lastFocusedId = useRef<number | null>(null);

  useEffect(() => {
    if (!embedded || highlightedStoreId === null) return;
    const store = stores.find((s) => s.id === highlightedStoreId);
    if (!store || !store.latitude || !store.longitude) return;

    const timer = setTimeout(() => {
      if (lastFocusedId.current === store.id) return;
      lastFocusedId.current = store.id;
      const targetZoom = Math.max(map.getZoom(), 14);
      map.flyTo([store.latitude, store.longitude], targetZoom, {
        animate: true,
        duration: 0.55,
        easeLinearity: 0.25,
      });
    }, 180);

    return () => clearTimeout(timer);
  }, [embedded, highlightedStoreId, stores, map]);

  useEffect(() => {
    if (highlightedStoreId === null) {
      lastFocusedId.current = null;
    }
  }, [highlightedStoreId]);

  return null;
}

function MapZoomControls({ embedded, stores }: { embedded: boolean; stores: SushiroStore[] }) {
  const map = useMap();

  const handleResetView = () => {
    if (stores.length > 0) {
      const storeBounds = L.latLngBounds(stores.map((s) => [s.latitude, s.longitude] as [number, number]));
      const combined = HK_BOUNDS.extend(storeBounds.getCenter());
      map.flyToBounds(combined, { padding: [40, 40], maxZoom: 12, duration: 0.5 });
    } else {
      map.flyTo(MAP_CENTER, 11, { duration: 0.5 });
    }
  };

  return ReactDOM.createPortal(
    <div className={`absolute ${embedded ? 'bottom-4' : 'bottom-20 sm:bottom-4'} left-4 z-[1000] flex flex-col gap-1.5`}>
      <button
        type="button"
        onClick={handleResetView}
        aria-label="重置全港視角"
        title="重置全港視角"
        className="w-10 h-10 rounded-xl bg-neutral-900/90 hover:bg-neutral-800 text-white border border-neutral-700 shadow-lg flex items-center justify-center cursor-pointer active:scale-95 transition-all"
      >
        <Maximize2 className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => map.zoomIn()}
        aria-label="放大地圖"
        className="w-10 h-10 rounded-xl bg-neutral-900/90 hover:bg-neutral-800 text-white border border-neutral-700 shadow-lg flex items-center justify-center text-lg font-black cursor-pointer active:scale-95 transition-all"
      >
        +
      </button>
      <button
        type="button"
        onClick={() => map.zoomOut()}
        aria-label="縮小地圖"
        className="w-10 h-10 rounded-xl bg-neutral-900/90 hover:bg-neutral-800 text-white border border-neutral-700 shadow-lg flex items-center justify-center text-lg font-black cursor-pointer active:scale-95 transition-all"
      >
        −
      </button>
    </div>,
    map.getContainer(),
  );
}

function PreviewTooltip({ store, onOpen }: { store: SushiroStore; onOpen: () => void }) {
  const map = useMap();
  const status = getStoreDisplayStatus(store);
  const pos = useMemo(() => L.latLng(store.latitude, store.longitude), [store.latitude, store.longitude]);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const update = () => {
      const pt = map.latLngToContainerPoint(pos);
      setOffset({ x: pt.x, y: pt.y });
    };
    update();
    map.on('move zoom resize', update);
    return () => { map.off('move zoom resize', update); };
  }, [map, pos]);

  return ReactDOM.createPortal(
    <div
      className="absolute z-[1000]"
      style={{
        left: offset.x,
        top: offset.y - 36,
        transform: 'translate(-50%, -100%)',
      }}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpen();
        }}
        className="text-left bg-neutral-900/95 hover:bg-neutral-800 backdrop-blur-sm border border-neutral-700 rounded-xl px-3 py-2 shadow-xl cursor-pointer transition-colors"
      >
        <div className="text-xs font-black text-white leading-tight whitespace-nowrap">{store.name}</div>
        <div className="flex items-center justify-between gap-2 mt-0.5">
          <span className="text-[11px] font-bold text-neutral-300">{status.waitText}</span>
          <span className="text-[10px] font-black text-red-400">查看詳情 →</span>
        </div>
      </button>
      <div className="flex justify-center pointer-events-none">
        <div className="w-2 h-2 bg-neutral-900/95 rotate-45 -mt-1 border-r border-b border-neutral-700" />
      </div>
    </div>,
    map.getContainer(),
  );
}

export const StoreMap: React.FC<StoreMapProps> = ({
  stores,
  userLocation,
  onSelectStore,
  embedded = false,
  highlightedStoreId = null,
}) => {
  const center = useMemo<[number, number]>(() => {
    if (userLocation) return [userLocation.latitude, userLocation.longitude];
    return MAP_CENTER;
  }, [userLocation]);

  const [previewId, setPreviewId] = useState<number | null>(null);
  const previewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (previewTimer.current) clearTimeout(previewTimer.current);
    };
  }, []);

  const previewStore = useMemo(
    () => (previewId !== null ? stores.find((s) => s.id === previewId) ?? null : null),
    [stores, previewId],
  );

  const highlightedStore = useMemo(
    () => (highlightedStoreId !== null ? stores.find((s) => s.id === highlightedStoreId) ?? null : null),
    [stores, highlightedStoreId],
  );

  const activeTooltipStore = previewStore ?? (embedded ? highlightedStore : null);

  const markerIcons = useMemo(() => {
    const m = new Map<number, L.DivIcon>();
    stores.forEach((s) =>
      m.set(s.id, createMarkerIcon(s, previewId === s.id || highlightedStoreId === s.id)),
    );
    return m;
  }, [stores, previewId, highlightedStoreId]);

  const handleMarkerClick = (store: SushiroStore) => {
    if (previewId === store.id) {
      if (previewTimer.current) clearTimeout(previewTimer.current);
      setPreviewId(null);
      onSelectStore(store);
    } else {
      if (previewTimer.current) clearTimeout(previewTimer.current);
      setPreviewId(store.id);
      previewTimer.current = setTimeout(() => {
        setPreviewId(null);
        previewTimer.current = null;
      }, 3500);
    }
  };

  return (
    <div
      className={
        embedded
          ? 'relative isolate z-0 w-full h-full rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800 shadow-lg'
          : 'fixed inset-0 z-20 isolate'
      }
      style={
        embedded
          ? { backgroundColor: '#0e1117' }
          : { minHeight: '100dvh', minWidth: '100vw', backgroundColor: '#0e1117' }
      }
    >
      {!embedded && <ScrollLock />}
      <MapContainer
        center={center}
        zoom={11}
        className="w-full h-full"
        zoomControl={false}
        attributionControl={false}
        maxBounds={HK_BOUNDS}
        maxBoundsViscosity={1.0}
        minZoom={10}
        maxZoom={18}
        dragging={true}
        touchZoom={true}
        scrollWheelZoom={true}
        doubleClickZoom={true}
      >
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
          attribution="Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors"
          maxZoom={18}
          maxNativeZoom={16}
        />
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
          maxZoom={18}
          maxNativeZoom={16}
        />
        <MaxBounds />
        <FitBoundsOnce stores={stores} />
        <MapReinit stores={stores} />
        <MapFocusController stores={stores} highlightedStoreId={highlightedStoreId} embedded={embedded} />
        {stores.map((store) => {
          const isFocused = previewId === store.id || highlightedStoreId === store.id;
          return (
            <Marker
              key={store.id}
              position={[store.latitude, store.longitude]}
              icon={markerIcons.get(store.id)}
              zIndexOffset={isFocused ? 1000 : 0}
              eventHandlers={{
                click: () => handleMarkerClick(store),
              }}
            />
          );
        })}
        {userLocation && <UserLocationMarker location={userLocation} />}
        {activeTooltipStore && (
          <PreviewTooltip
            store={activeTooltipStore}
            onOpen={() => {
              if (previewTimer.current) clearTimeout(previewTimer.current);
              setPreviewId(null);
              onSelectStore(activeTooltipStore);
            }}
          />
        )}
        <MapZoomControls embedded={embedded} stores={stores} />
      </MapContainer>
      <StoreMapLegend />
    </div>
  );
};