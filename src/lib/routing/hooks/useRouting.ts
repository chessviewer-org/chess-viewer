import { createContext, useContext } from 'react';

import { changeAddress, type Navigate } from '@/lib/routing/address';

import { useAddressPath } from './useAddress';

interface Routing {
  usePath: () => string;
  navigate: Navigate;
}

const RoutingContext = createContext<Routing>({
  usePath: useAddressPath,
  navigate: changeAddress
});

export const RoutingProvider = RoutingContext.Provider;

export const useNavigate = () => useContext(RoutingContext).navigate;

export const usePath = () => useContext(RoutingContext).usePath();
