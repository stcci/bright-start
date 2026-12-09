import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { registerServiceWorker } from '@brightstart/ui'
import App from '@/App'
import { portalQueryClient } from '@/lib/queryClient'
import '@/index.css'

if (import.meta.env.PROD) {
  registerServiceWorker()
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={portalQueryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)
