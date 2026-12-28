import { useSyncExternalStore } from 'react';

import { subscribeToAddress } from '@/lib/routing/address';

const readPath = () => window.location.pathname;
const readSearch = () => window.location.search;
const readState = (): unknown => window.history.state;

export const useAddressPath = () =>
  useSyncExternalStore(subscribeToAddress, readPath);

export const useSearch = () =>
  useSyncExternalStore(subscribeToAddress, readSearch);

export const useHistoryState = () =>
  useSyncExternalStore(subscribeToAddress, readState);
