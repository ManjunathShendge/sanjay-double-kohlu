import { QueryClient } from '@tanstack/react-query';

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 60_000, gcTime: 5 * 60_000, retry: 1 },
      // Never automatically retry commerce writes.
      mutations: { retry: false },
    },
  });
}
