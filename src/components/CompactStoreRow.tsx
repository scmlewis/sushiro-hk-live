import React from 'react';
import { SushiroStore, GroupQueue } from '../types';
import { formatGoogleMapsUrl, getStoreDisplayStatus } from '../utils/status';
import { getAccentBgClass, getWaitTextColor } from '../utils/colors';
import { Heart, MapPin, RefreshCw, ChevronRight, Plus, Check, Clock, Users, Navigation } from 'lucide-react';

const SITE_URL = 'https://sushiro-hk-live.vercel.app';

interface CompactStoreRowProps {
  store: SushiroStore;
  queue?: GroupQueue;
  queueLoading?: boolean;
  isBookmarked: boolean;
  isComparing: boolean;
  onToggleBookmark: (store: SushiroStore) => void;
  onToggleCompare: (store: SushiroStore) => void;
  onRefreshQueue: (storeId: number, storeName: string) => void;
  onSelectStore: (store: SushiroStore, mode?: 'live' | 'history') => void;
}

export const CompactStoreRow: React.FC<CompactStoreRowProps> = ({
  store,
  queue,
  queueLoading,
  isBookmarked,
  isComparing,
  onToggleBookmark,
  onToggleCompare,
  onRefreshQueue,
  onSelectStore,
}) => {
  const mapsUrl = formatGoogleMapsUrl(store.latitude, store.longitude, store.address, store.name);

  const displayStatus = getStoreDisplayStatus(store);

  const accentColorClass = getAccentBgClass(displayStatus.accentColor);
  const waitColorClass = getWaitTextColor(displayStatus.waitText, displayStatus.accentColor);

  return (
    <div className="group relative bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 hover:shadow-[0_2px_8px_rgba(0,0,0,0.06)] dark:hover:shadow-[0_2px_8px_rgba(0,0,0,0.3)] transition-all duration-200 overflow-hidden">
      {/* Left Accent Bar */}
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${accentColorClass}`} />

      {/* Row 1: Status — name, wait time, group count */}
      <div className="flex items-center gap-2 px-3 py-2.5 ml-1">
        <a
          href={`/store/${store.id}`}
          onClick={(e) => { e.preventDefault(); onSelectStore(store); }}
          className="text-sm font-black text-neutral-900 dark:text-white truncate cursor-pointer hover:text-[#aa151b] transition-colors duration-150 min-w-0 flex-1"
        >
          {store.name}
        </a>

        <div className="flex items-center gap-3 shrink-0">
          {store.distanceKm != null && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-[10px] font-black text-neutral-500 dark:text-neutral-400 tabular-nums">
              <Navigation className="w-3 h-3 text-[#aa151b]" />
              {store.distanceKm}km
            </span>
          )}
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-[#aa151b]" />
            <span className={`text-sm font-black tabular-nums whitespace-nowrap ${waitColorClass}`}>
              {displayStatus.waitText}
            </span>
          </div>

         <div className="flex items-center gap-1">
             <Users className="w-3 h-3 text-sky-500" />
             <span className="text-sm font-black text-neutral-900 dark:text-white tabular-nums whitespace-nowrap">
                {displayStatus.groupText}
              </span>
           </div>
        </div>
      </div>

      {/* Row 2: Actions — maps, refresh, bookmark, compare, details */}
      <div className="flex items-center gap-1 px-2.5 py-1.5 ml-1 border-t border-neutral-100 dark:border-neutral-800">
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="text-neutral-500 dark:text-neutral-300 hover:text-[#aa151b] dark:hover:text-red-400 transition-colors duration-150 p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0"
          title="Google 地圖"
          aria-label={`在 Google 地圖查看 ${store.name}`}
        >
          <MapPin className="w-4 h-4" />
        </a>

        <button
          onClick={() => onRefreshQueue(store.id, store.name)}
          disabled={queueLoading}
          className="p-2 rounded-lg text-neutral-500 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-all duration-150 cursor-pointer disabled:opacity-50"
          title="更新叫號"
          aria-label={`更新 ${store.name} 叫號`}
        >
          <RefreshCw className={`w-4 h-4 ${queueLoading ? 'animate-spin text-[#aa151b] dark:text-red-400' : ''}`} />
        </button>

        <button
          onClick={() => onToggleBookmark(store)}
          className={`p-2 rounded-lg transition-all duration-150 cursor-pointer ${
            isBookmarked
              ? 'text-[#aa151b] dark:text-red-400 bg-red-50 dark:bg-red-950/40'
              : 'text-neutral-500 dark:text-neutral-300 hover:text-[#aa151b] dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40'
          }`}
          title={isBookmarked ? '取消關注' : '加入關注'}
          aria-label={isBookmarked ? `取消關注 ${store.name}` : `加入關注 ${store.name}`}
        >
          <Heart className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
        </button>

        <button
          onClick={() => onToggleCompare(store)}
          className={`p-2 rounded-lg transition-all duration-150 cursor-pointer ${
            isComparing
              ? 'text-[#141414] dark:text-white bg-neutral-100 dark:bg-neutral-800'
              : 'text-neutral-500 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800'
          }`}
          title={isComparing ? '取消比較' : '加入比較'}
          aria-label={isComparing ? `取消比較 ${store.name}` : `加入比較 ${store.name}`}
        >
          {isComparing ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
        </button>

        <div className="flex-1" />

        <a
          href={`/store/${store.id}`}
          onClick={(e) => { e.preventDefault(); onSelectStore(store, 'live'); }}
          className="flex items-center gap-0.5 px-3 py-1.5 bg-[#aa151b] hover:bg-[#8e171d] active:scale-[0.97] text-white text-xs font-black uppercase transition-all duration-150 cursor-pointer rounded-lg"
        >
          <span>詳情</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
};
