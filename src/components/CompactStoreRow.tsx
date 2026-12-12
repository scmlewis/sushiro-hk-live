import React from 'react';
import { SushiroStore, GroupQueue } from '../types';
import { getStoreDisplayStatus } from '../utils/status';
import { getAccentBgClass, getWaitTextColor } from '../utils/colors';
import { Heart, ChevronRight, Plus, Check } from 'lucide-react';

interface CompactStoreRowProps {
  store: SushiroStore;
  queue?: GroupQueue;
  queueLoading?: boolean;
  isBookmarked: boolean;
  isComparing: boolean;
  onToggleBookmark: (store: SushiroStore) => void;
  onToggleCompare: (store: SushiroStore) => void;
  onRefreshQueue?: (storeId: number, storeName: string) => void;
  onSelectStore: (store: SushiroStore, mode?: 'live' | 'history') => void;
  onHoverStore?: (storeId: number | null) => void;
}

export const CompactStoreRow: React.FC<CompactStoreRowProps> = ({
  store,
  isBookmarked,
  isComparing,
  onToggleBookmark,
  onToggleCompare,
  onSelectStore,
  onHoverStore,
}) => {
  const displayStatus = getStoreDisplayStatus(store);
  const accentColorClass = getAccentBgClass(displayStatus.accentColor);
  const waitColorClass = getWaitTextColor(displayStatus.waitText, displayStatus.accentColor);
  const primaryWaitLabel =
    !displayStatus.isClosed && store.wait <= 0 ? '即時入座' : displayStatus.waitText;

  return (
    <div
      onClick={() => onSelectStore(store, 'live')}
      onMouseEnter={() => onHoverStore?.(store.id)}
      onMouseLeave={() => onHoverStore?.(null)}
      className="group relative flex items-center gap-3 pl-4 pr-2.5 py-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 hover:bg-neutral-50/70 dark:hover:bg-neutral-800/70 hover:shadow-[0_2px_10px_rgba(0,0,0,0.06)] dark:hover:shadow-[0_2px_10px_rgba(0,0,0,0.3)] transition-all duration-150 overflow-hidden cursor-pointer"
    >
      {/* Left Accent Bar */}
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${accentColorClass}`} />

      {/* Left: Store Name & Optional Distance */}
      <div className="min-w-0 flex-1">
        <a
          href={`/store/${store.id}`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onSelectStore(store, 'live');
          }}
          className="block text-sm sm:text-[15px] font-black text-neutral-900 dark:text-white truncate group-hover:text-[#aa151b] dark:group-hover:text-red-400 transition-colors duration-150"
        >
          {store.name}
        </a>
        {store.distanceKm != null && (
          <div className="text-[11px] font-bold text-neutral-500 dark:text-neutral-400 tabular-nums mt-0.5">
            {store.distanceKm}km
          </div>
        )}
      </div>

      {/* Right: Primary Wait Metric + Group Count */}
      <div className="text-right shrink-0">
        <div className={`text-sm sm:text-base font-black tabular-nums leading-tight whitespace-nowrap ${waitColorClass}`}>
          {primaryWaitLabel}
        </div>
        <div className="text-[11px] font-bold text-neutral-500 dark:text-neutral-400 tabular-nums mt-0.5 whitespace-nowrap">
          {displayStatus.groupText}
        </div>
      </div>

      {/* Far Right: Bookmark + Compare + Subtle Chevron */}
      <div
        className="flex items-center gap-0.5 shrink-0 pl-2 border-l border-neutral-100 dark:border-neutral-800"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => onToggleBookmark(store)}
          className={`p-2 rounded-lg transition-all duration-150 cursor-pointer ${
            isBookmarked
              ? 'text-[#aa151b] dark:text-red-400 bg-red-50 dark:bg-red-950/40'
              : 'text-neutral-400 dark:text-neutral-400 hover:text-[#aa151b] dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40'
          }`}
          title={isBookmarked ? '取消關注' : '加入關注'}
          aria-label={isBookmarked ? `取消關注 ${store.name}` : `加入關注 ${store.name}`}
        >
          <Heart className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
        </button>

        <button
          type="button"
          onClick={() => onToggleCompare(store)}
          className={`p-2 rounded-lg transition-all duration-150 cursor-pointer ${
            isComparing
              ? 'text-[#141414] dark:text-white bg-neutral-100 dark:bg-neutral-800'
              : 'text-neutral-400 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800'
          }`}
          title={isComparing ? '取消比較' : '加入比較'}
          aria-label={isComparing ? `取消比較 ${store.name}` : `加入比較 ${store.name}`}
        >
          {isComparing ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
        </button>

        <ChevronRight
          className="w-4 h-4 text-neutral-300 dark:text-neutral-600 group-hover:text-neutral-500 dark:group-hover:text-neutral-300 group-hover:translate-x-0.5 transition-all duration-150 shrink-0 pointer-events-none"
          aria-hidden="true"
        />
      </div>
    </div>
  );
};
