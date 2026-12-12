import React, { useMemo } from 'react';
import { SushiroStore } from '../types';
import { isStoreIssuingTickets } from '../utils/status';
import { Zap, Navigation, CheckCircle2, ChevronRight } from 'lucide-react';

interface BestRightNowStripProps {
  stores: SushiroStore[];
  hasUserLocation: boolean;
  onSelectStore: (store: SushiroStore) => void;
  onHoverStore?: (storeId: number | null) => void;
}

export const BestRightNowStrip: React.FC<BestRightNowStripProps> = ({
  stores,
  hasUserLocation,
  onSelectStore,
  onHoverStore,
}) => {
  const { fastestStore, bestNearbyStore, walkInStores } = useMemo(() => {
    const issuing = stores.filter((s) => isStoreIssuingTickets(s));
    if (issuing.length === 0) {
      return { fastestStore: null, bestNearbyStore: null, walkInStores: [] as SushiroStore[] };
    }

    const walkIns = issuing
      .filter((s) => s.wait <= 0)
      .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity) || a.waitingGroup - b.waitingGroup);

    const fastest = [...issuing].sort(
      (a, b) =>
        a.wait - b.wait ||
        a.waitingGroup - b.waitingGroup ||
        (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity),
    )[0];

    let bestNearby: SushiroStore | null = null;
    if (hasUserLocation) {
      const withDist = issuing.filter((s) => s.distanceKm != null);
      if (withDist.length > 0) {
        // Rough combined score: ~4 min/km transit + queue wait
        bestNearby = [...withDist].sort(
          (a, b) =>
            a.wait + (a.distanceKm ?? 0) * 4 - (b.wait + (b.distanceKm ?? 0) * 4),
        )[0];
      }
    }

    return { fastestStore: fastest, bestNearbyStore: bestNearby, walkInStores: walkIns };
  }, [stores, hasUserLocation]);

  if (!fastestStore) return null;

  const showSeparateNearby = Boolean(bestNearbyStore && bestNearbyStore.id !== fastestStore.id);

  return (
    <div className="mb-3 rounded-2xl bg-white dark:bg-neutral-900/90 border border-neutral-200 dark:border-neutral-800 p-3 space-y-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] dark:shadow-[0_2px_10px_rgba(0,0,0,0.25)]">
      {/* Smart Pick Cards */}
      <div className={`grid gap-2 ${showSeparateNearby ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
        <button
          type="button"
          onClick={() => onSelectStore(fastestStore)}
          onMouseEnter={() => onHoverStore?.(fastestStore.id)}
          onMouseLeave={() => onHoverStore?.(null)}
          className="group flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/50 hover:border-emerald-400 dark:hover:border-emerald-600 transition-all text-left cursor-pointer"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <Zap className="w-3 h-3 shrink-0" />
              <span>最快入座</span>
              {fastestStore.distanceKm != null && (
                <span className="text-neutral-500 dark:text-neutral-400 font-bold normal-case">
                  · {fastestStore.distanceKm}km
                </span>
              )}
            </div>
            <div className="text-sm font-black text-neutral-900 dark:text-white truncate mt-0.5">
              {fastestStore.name}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="text-right">
              <div className="text-sm font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                {fastestStore.wait <= 0 ? '即時入座' : `${fastestStore.wait}分`}
              </div>
              <div className="text-[10px] font-bold text-neutral-500 dark:text-neutral-400 tabular-nums">
                {fastestStore.waitingGroup}組
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-emerald-600/60 dark:text-emerald-400/60 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>

        {showSeparateNearby && bestNearbyStore && (
          <button
            type="button"
            onClick={() => onSelectStore(bestNearbyStore)}
            onMouseEnter={() => onHoverStore?.(bestNearbyStore.id)}
            onMouseLeave={() => onHoverStore?.(null)}
            className="group flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800/50 hover:border-sky-400 dark:hover:border-sky-600 transition-all text-left cursor-pointer"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-sky-700 dark:text-sky-400">
                <Navigation className="w-3 h-3 shrink-0" />
                <span>最近最快</span>
                <span className="text-neutral-500 dark:text-neutral-400 font-bold normal-case">
                  · {bestNearbyStore.distanceKm}km
                </span>
              </div>
              <div className="text-sm font-black text-neutral-900 dark:text-white truncate mt-0.5">
                {bestNearbyStore.name}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="text-right">
                <div className="text-sm font-black text-sky-700 dark:text-sky-400 tabular-nums">
                  {bestNearbyStore.wait <= 0 ? '即時入座' : `${bestNearbyStore.wait}分`}
                </div>
                <div className="text-[10px] font-bold text-neutral-500 dark:text-neutral-400 tabular-nums">
                  {bestNearbyStore.waitingGroup}組
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-sky-600/60 dark:text-sky-400/60 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>
        )}
      </div>

      {/* Instant Seating Quick Chips */}
      {walkInStores.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-black text-blue-600 dark:text-blue-400 shrink-0 mr-0.5">
            <CheckCircle2 className="w-3 h-3" />
            即時入座 ({walkInStores.length})
          </span>
          {walkInStores.slice(0, 8).map((store) => (
            <button
              key={`walkin-${store.id}`}
              type="button"
              onClick={() => onSelectStore(store)}
              onMouseEnter={() => onHoverStore?.(store.id)}
              onMouseLeave={() => onHoverStore?.(null)}
              className="px-2.5 py-1 rounded-full bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-[11px] font-black text-blue-700 dark:text-blue-300 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {store.name}
              {store.distanceKm != null ? ` · ${store.distanceKm}km` : ''}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
