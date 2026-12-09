export function registerServiceWorker(scriptUrl = '/sw.js'): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return
  }

  window.addEventListener(
    'load',
    () => {
      void navigator.serviceWorker
        .register(scriptUrl, { scope: '/', updateViaCache: 'none' })
        .catch(() => undefined)
    },
    { once: true },
  )
}
