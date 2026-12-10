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

export function unregisterServiceWorkers(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return
  }

  void navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => Promise.all(registrations.map((reg) => reg.unregister())))
    .catch(() => undefined)

  if ('caches' in window) {
    void caches
      .keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .catch(() => undefined)
  }
}
