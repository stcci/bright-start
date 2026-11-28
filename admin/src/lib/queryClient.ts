import { QueryClient } from '@tanstack/react-query'

export const adminQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2 * 60 * 1000, // treat admin snapshots as fresh for 2 minutes
      gcTime: 15 * 60 * 1000, // keep cached responses in memory for 15 minutes
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})
