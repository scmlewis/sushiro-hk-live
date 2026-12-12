import React, { useState, useRef, useEffect } from 'react';
import { SortOption } from '../types';
import { STORAGE_KEYS } from '../config';
import { Search, ArrowUpDown, Filter, Navigation, ChevronDown, Check, Map as MapIcon, X } from 'lucide-react';

interface DistrictFilterBarProps {
  selectedArea: string;
  regionCounts?: { all: number; hkIsland: number; kowloon: number; nt: number };
  searchQuery: string;
  sortBy: SortOption;
  onlyIssuingTickets: boolean;
  userLocation: { latitude: number; longitude: number } | null;
  locationLoading: boolean;
  onSelectArea: (area: string) => void;
  onSearchChange: (query: string) => void;
  onSortChange: (sort: SortOption) => void;
  onToggleOnlyIssuing: () => void;
  onRequestLocation: () => void;
  viewMode: 'list' | 'map';
  onViewModeChange: (mode: 'list' | 'map') => void;
  showDesktopMap?: boolean;
  onToggleDesktopMap?: () => void;
}

const FILTER_EXPANDED_KEY = STORAGE_KEYS.filterBarExpanded;

export const DistrictFilterBar: React.FC<DistrictFilterBarProps> = ({
  selectedArea,
  regionCounts = { all: 0, hkIsland: 0, kowloon: 0, nt: 0 },
  searchQuery,
  sortBy,
  onlyIssuingTickets,
  userLocation,
  locationLoading,
  onSelectArea,
  onSearchChange,
  onSortChange,
  onToggleOnlyIssuing,
  onRequestLocation,
  showDesktopMap = true,
  onToggleDesktopMap,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(FILTER_EXPANDED_KEY);
      return saved !== null ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });

  const searchInputRef = useRef<HTMLInputElement>(null);

  const toggleExpand = () => {
    setIsExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(FILTER_EXPANDED_KEY, JSON.stringify(next));
      } catch (e) {
        console.warn('Failed to save filter expanded preference', e);
      }
      return next;
    });
  };

  // Auto-collapse mobile filter drawer when user starts scrolling down to read stores
  useEffect(() => {
    if (!isExpanded) return;
    let startY = window.scrollY;
    const handleScroll = () => {
      if (window.innerWidth < 768 && window.scrollY - startY > 40) {
        setIsExpanded(false);
      }
      if (window.scrollY < startY) {
        startY = window.scrollY;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isExpanded]);

  const activeFiltersCount =
    (selectedArea !== '' ? 1 : 0) +
    (onlyIssuingTickets ? 1 : 0) +
    (sortBy !== 'wait-asc' ? 1 : 0);

  const handleSelectAreaMobileAware = (area: string) => {
    onSelectArea(area);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsExpanded(false);
    }
  };

  return (
    <div className="relative md:sticky md:top-20 lg:static shrink-0 z-30 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border border-neutral-200 dark:border-neutral-800/80 p-2.5 sm:p-3 mb-3 space-y-2 shadow-[0_2px_8px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.3)] transition-all rounded-2xl">
      {/* Row 1: Search + Desktop Map Toggle + Mobile Filter Toggle */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="search"
            enterKeyHint="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                searchInputRef.current?.blur();
              } else if (e.key === 'Escape' && searchQuery) {
                onSearchChange('');
              }
            }}
            placeholder="搜尋門市（如：旺角、葵芳、銅鑼灣）..."
            aria-label="搜尋門市"
            className="w-full pl-9 pr-9 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800/80 border border-transparent focus:border-[#aa151b] focus:bg-white dark:focus:bg-neutral-800 text-base sm:text-sm font-bold text-neutral-900 dark:text-white placeholder-neutral-400 focus:outline-none transition-all duration-150 [&::-webkit-search-cancel-button]:hidden"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                searchInputRef.current?.focus();
              }}
              aria-label="清除搜尋"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {onToggleDesktopMap && (
          <button
            type="button"
            onClick={onToggleDesktopMap}
            className={`hidden lg:flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black transition-all duration-150 cursor-pointer active:scale-95 whitespace-nowrap border shrink-0 ${
              showDesktopMap
                ? 'bg-[#141414] text-white dark:bg-white dark:text-[#141414] border-transparent'
                : 'bg-neutral-100 dark:bg-neutral-800/80 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700/60 hover:bg-neutral-200 dark:hover:bg-neutral-700'
            }`}
            title={showDesktopMap ? '隱藏右側地圖' : '顯示右側地圖'}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>{showDesktopMap ? '地圖開' : '地圖關'}</span>
          </button>
        )}

        {/* Mobile Filter Toggle Button */}
        <button
          type="button"
          onClick={toggleExpand}
          className={`md:hidden flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black transition-all duration-150 shrink-0 cursor-pointer border ${
            isExpanded || activeFiltersCount > 0
              ? 'bg-[#141414] text-white dark:bg-white dark:text-[#141414] border-transparent shadow-xs'
              : 'bg-neutral-100 dark:bg-neutral-800/80 text-neutral-700 dark:text-neutral-200 border-neutral-200 dark:border-neutral-700/60'
          }`}
          title="切換篩選選項"
          aria-expanded={isExpanded}
        >
          <Filter className="w-3.5 h-3.5 text-[#aa151b] dark:text-red-400" />
          <span>篩選</span>
          {activeFiltersCount > 0 && (
            <span className="w-4 h-4 rounded-full bg-[#aa151b] text-white text-[10px] font-black flex items-center justify-center shrink-0">
              {activeFiltersCount}
            </span>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${
              isExpanded ? 'rotate-180' : ''
            }`}
          />
        </button>
      </div>

      {/* Mobile Active Filter Summary Chips (visible when drawer is collapsed and filters are active) */}
      {!isExpanded && activeFiltersCount > 0 && (
        <div className="flex md:hidden items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
          {selectedArea && (
            <button
              type="button"
              onClick={() => onSelectArea('')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-[11px] font-black whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{selectedArea}</span>
              <X className="w-3 h-3" />
            </button>
          )}
          {onlyIssuingTickets && (
            <button
              type="button"
              onClick={onToggleOnlyIssuing}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#aa151b] text-white text-[11px] font-black whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>僅派籌中</span>
              <X className="w-3 h-3" />
            </button>
          )}
          {sortBy !== 'wait-asc' && (
            <button
              type="button"
              onClick={() => onSortChange('wait-asc')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 text-[11px] font-black whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>
                {sortBy === 'distance-asc'
                  ? '距離排序'
                  : sortBy === 'wait-desc'
                  ? '等候由長至短'
                  : sortBy === 'groups-desc'
                  ? '組數由多至少'
                  : sortBy === 'area-asc'
                  ? '地區排序'
                  : '名稱排序'}
              </span>
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      {/* Collapsible Filter Panel (Always visible on md+) */}
      <div
        className={`overflow-hidden transition-all duration-200 ease-in-out ${
          isExpanded ? 'max-h-72 opacity-100' : 'max-h-0 opacity-0 md:max-h-[300px] md:opacity-100'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2 pt-2 md:pt-0 border-t md:border-none border-neutral-100 dark:border-neutral-800 text-xs">
          {/* Region Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectAreaMobileAware('')}
              className={`inline-flex items-center justify-center px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                selectedArea === ''
                  ? 'bg-[#141414] text-white shadow-xs dark:bg-white dark:text-[#141414]'
                  : 'bg-neutral-100 dark:bg-neutral-800/80 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
              }`}
            >
              全港 ({regionCounts.all})
            </button>

            <button
              type="button"
              onClick={() => handleSelectAreaMobileAware('港島')}
              className={`inline-flex items-center justify-center px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                selectedArea === '港島'
                  ? 'bg-[#141414] text-white shadow-xs dark:bg-white dark:text-[#141414]'
                  : 'bg-neutral-100 dark:bg-neutral-800/80 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
              }`}
            >
              港島 ({regionCounts.hkIsland})
            </button>

            <button
              type="button"
              onClick={() => handleSelectAreaMobileAware('九龍')}
              className={`inline-flex items-center justify-center px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                selectedArea === '九龍'
                  ? 'bg-[#141414] text-white shadow-xs dark:bg-white dark:text-[#141414]'
                  : 'bg-neutral-100 dark:bg-neutral-800/80 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
              }`}
            >
              九龍 ({regionCounts.kowloon})
            </button>

            <button
              type="button"
              onClick={() => handleSelectAreaMobileAware('新界')}
              className={`inline-flex items-center justify-center px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                selectedArea === '新界'
                  ? 'bg-[#141414] text-white shadow-xs dark:bg-white dark:text-[#141414]'
                  : 'bg-neutral-100 dark:bg-neutral-800/80 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
              }`}
            >
              新界 ({regionCounts.nt})
            </button>
          </div>

          {/* Sort, GPS & Issuing Toggle */}
          <div className="flex flex-wrap items-center gap-1.5 md:ml-auto w-full md:w-auto">
            <div className="relative flex-1 sm:flex-initial sm:w-48">
              <ArrowUpDown className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as SortOption)}
                aria-label="排序方式"
                className="w-full pl-8 pr-5 py-1.5 rounded-xl bg-neutral-100 dark:bg-neutral-800/80 border border-transparent focus:border-[#aa151b] text-xs font-extrabold text-neutral-800 dark:text-neutral-200 focus:outline-none cursor-pointer appearance-none transition-all duration-150"
              >
                <option value="wait-asc">等候時間：由短至長</option>
                <option value="wait-desc">等候時間：由長至短</option>
                <option value="groups-desc">輪候組數：由多至少</option>
                {userLocation && <option value="distance-asc">距離：由近至遠（GPS 定位）</option>}
                <option value="area-asc">地區名稱</option>
                <option value="name-asc">門市名稱</option>
              </select>
            </div>

            <button
              type="button"
              onClick={onRequestLocation}
              disabled={locationLoading}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all duration-150 shrink-0 cursor-pointer active:scale-95 whitespace-nowrap ${
                userLocation
                  ? 'bg-sky-500 text-white shadow-xs'
                  : 'bg-neutral-100 dark:bg-neutral-800/80 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-neutral-700'
              }`}
              title="開啟 GPS 尋找附近門市"
            >
              <Navigation className={`w-3.5 h-3.5 ${locationLoading ? 'animate-spin' : ''}`} />
              <span>
                {locationLoading ? 'GPS 定位中...' : userLocation ? 'GPS 已定位' : '以 GPS 測算距離'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleOnlyIssuing}
              className={`inline-flex items-center justify-center px-3 py-1.5 rounded-xl font-extrabold text-xs transition-all duration-150 whitespace-nowrap cursor-pointer gap-1 ${
                onlyIssuingTickets
                  ? 'bg-[#aa151b] text-white shadow-xs'
                  : 'bg-neutral-100 dark:bg-neutral-800/80 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
              }`}
            >
              {onlyIssuingTickets && <Check className="w-3 h-3" />}
              <span>僅顯示派籌中</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
