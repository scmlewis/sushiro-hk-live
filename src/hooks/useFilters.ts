import { useState, useCallback } from 'react';
import { SortOption, ViewMode } from '../types';
import { TextSize } from '../config';
import { STORAGE_KEYS } from '../config';

const VALID_TEXT_SIZES: readonly TextSize[] = ['S', 'M', 'L', 'XL'];
const VALID_VIEW_MODES: readonly ViewMode[] = ['list', 'map'];

function readStorage<T>(key: string, fallback: T, validValues?: readonly T[]): T {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return fallback;
    const parsed = JSON.parse(saved) as T;
    if (validValues && !validValues.includes(parsed)) return fallback;
    return parsed;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or unavailable
  }
}

export function useTextSize() {
  const [textSize, setTextSize] = useState<TextSize>(() =>
    readStorage<TextSize>(STORAGE_KEYS.textSize, 'M', VALID_TEXT_SIZES),
  );

  const handleTextSizeChange = useCallback((size: TextSize) => {
    setTextSize(size);
    writeStorage(STORAGE_KEYS.textSize, size);
  }, []);

  return { textSize, setTextSize: handleTextSizeChange };
}

export function useViewMode() {
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    readStorage<ViewMode>(STORAGE_KEYS.viewMode, 'list', VALID_VIEW_MODES),
  );

  const handleViewModeChange = useCallback((mode: ViewMode) => {
    setViewMode(mode);
    writeStorage(STORAGE_KEYS.viewMode, mode);
  }, []);

  return { viewMode, setViewMode: handleViewModeChange };
}

export function useFilters() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArea, setSelectedArea] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('wait-asc');
  const [onlyIssuingTickets, setOnlyIssuingTickets] = useState(false);

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedArea('');
    setOnlyIssuingTickets(false);
  }, []);

  return {
    searchQuery, setSearchQuery,
    selectedArea, setSelectedArea,
    sortBy, setSortBy,
    onlyIssuingTickets, setOnlyIssuingTickets,
    resetFilters,
  };
}
