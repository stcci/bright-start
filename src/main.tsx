import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { unregisterServiceWorkers } from '@brightstart/ui'
import './index.css'
import App from './App.tsx'
import { queryClient } from '@/lib/queryClient'

unregisterServiceWorkers()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)
