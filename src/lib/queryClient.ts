import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // treat API lists & metadata as fresh for 5 minutes
      gcTime: 30 * 60 * 1000, // retain cached queries in memory for 30 minutes
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})
