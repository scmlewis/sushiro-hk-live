import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CompactStoreRow } from './CompactStoreRow';
import type { SushiroStore } from '../types';

const mockStore: SushiroStore = {
  id: 1,
  name: '旺角店',
  nameEn: 'Mong Kok',
  area: '旺角',
  address: '旺角彌敦道688號',
  latitude: 22.3193,
  longitude: 114.1694,
  wait: 15,
  waitingGroup: 8,
  storeStatus: 'OPEN',
  netTicketStatus: 'ONLINE',
  localTicketingStatus: 'ON',
  waitTimeCap: 60,
};

const defaultProps = {
  store: mockStore,
  queue: undefined,
  queueLoading: false,
  isBookmarked: false,
  isComparing: false,
  onToggleBookmark: vi.fn(),
  onToggleCompare: vi.fn(),
  onRefreshQueue: vi.fn(),
  onSelectStore: vi.fn(),
};

describe('CompactStoreRow', () => {
  it('renders store name', () => {
    render(<CompactStoreRow {...defaultProps} />);
    expect(screen.getByText('旺角店')).toBeInTheDocument();
  });

  it('renders wait time for open store', () => {
    render(<CompactStoreRow {...defaultProps} />);
    expect(screen.getByText('15分')).toBeInTheDocument();
  });

  it('renders 即時入座 for open store with 0 min wait during business hours', () => {
    vi.useFakeTimers();
    // HK 14:00 Monday — inside business hours
    vi.setSystemTime(new Date('2026-08-03T06:00:00Z'));
    try {
      render(
        <CompactStoreRow
          {...defaultProps}
          store={{ ...mockStore, wait: 0, waitingGroup: 0 }}
        />
      );
      expect(screen.getByText('即時入座')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('renders 非營業中 for closed store', () => {
    render(<CompactStoreRow {...defaultProps} store={{ ...mockStore, storeStatus: 'CLOSED' }} />);
    expect(screen.getByText('非營業中')).toBeInTheDocument();
  });

  it('renders 停籌 when localTicketingStatus is OFF', () => {
    render(<CompactStoreRow {...defaultProps} store={{ ...mockStore, localTicketingStatus: 'OFF' }} />);
    expect(screen.getByText('停籌')).toBeInTheDocument();
  });

  it('renders 非營業中 when store has finished servicing outside hours', () => {
    vi.useFakeTimers();
    // HK 23:00 Monday — outside default business hours (10:30–22:00). businessHours
    // reads (time + 8h) as UTC, so 15:00Z maps to HK 23:00.
    vi.setSystemTime(new Date('2026-08-03T15:00:00Z'));
    try {
      render(
        <CompactStoreRow
          {...defaultProps}
          store={{
            ...mockStore,
            storeStatus: 'OPEN',
            netTicketStatus: 'OFFLINE_MANUAL',
            localTicketingStatus: 'OFF',
            wait: 0,
            waitingGroup: 0,
          }}
        />
      );
      expect(screen.getByText('非營業中')).toBeInTheDocument();
      expect(screen.getByText('--')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('renders group count for open store', () => {
    render(<CompactStoreRow {...defaultProps} />);
    expect(screen.getByText('8組')).toBeInTheDocument();
  });

  it('renders -- for closed store group count', () => {
    render(<CompactStoreRow {...defaultProps} store={{ ...mockStore, storeStatus: 'CLOSED' }} />);
    expect(screen.getByText('--')).toBeInTheDocument();
  });

  it('calls onToggleBookmark without triggering onSelectStore when heart button clicked', async () => {
    const user = userEvent.setup();
    const onToggleBookmark = vi.fn();
    const onSelectStore = vi.fn();
    render(
      <CompactStoreRow
        {...defaultProps}
        onToggleBookmark={onToggleBookmark}
        onSelectStore={onSelectStore}
      />
    );

    await user.click(screen.getByTitle('加入關注'));
    expect(onToggleBookmark).toHaveBeenCalledWith(mockStore);
    expect(onSelectStore).not.toHaveBeenCalled();
  });

  it('shows 取消關注 when bookmarked', () => {
    render(<CompactStoreRow {...defaultProps} isBookmarked={true} />);
    expect(screen.getByTitle('取消關注')).toBeInTheDocument();
  });

  it('calls onToggleCompare without triggering onSelectStore when compare button clicked', async () => {
    const user = userEvent.setup();
    const onToggleCompare = vi.fn();
    const onSelectStore = vi.fn();
    render(
      <CompactStoreRow
        {...defaultProps}
        onToggleCompare={onToggleCompare}
        onSelectStore={onSelectStore}
      />
    );

    await user.click(screen.getByTitle('加入比較'));
    expect(onToggleCompare).toHaveBeenCalledWith(mockStore);
    expect(onSelectStore).not.toHaveBeenCalled();
  });

  it('calls onSelectStore when card or store name is clicked', async () => {
    const user = userEvent.setup();
    const onSelectStore = vi.fn();
    render(<CompactStoreRow {...defaultProps} onSelectStore={onSelectStore} />);

    await user.click(screen.getByText('旺角店'));
    expect(onSelectStore).toHaveBeenCalledWith(mockStore, 'live');
  });

  it('renders distance when distanceKm is provided', () => {
    render(<CompactStoreRow {...defaultProps} store={{ ...mockStore, distanceKm: 1.2 }} />);
    expect(screen.getByText('1.2km')).toBeInTheDocument();
  });

  it('does not render distance when distanceKm is missing', () => {
    render(<CompactStoreRow {...defaultProps} />);
    expect(screen.queryByText(/km$/)).not.toBeInTheDocument();
  });
});
