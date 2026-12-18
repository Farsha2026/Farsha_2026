type TrackEvent = 'pageview' | 'product' | 'whatsapp'

function send(event: TrackEvent, payload: { path: string; productId?: string; ref?: string; lang?: string }) {
  try {
    void fetch('/api/trpc/analytics.track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ json: { event, ...payload } }),
      keepalive: true,
      credentials: 'omit',
    }).catch(() => {})
  } catch { /* analytics must never break the page */ }
}

const isAdminPath = (path: string) => path.includes('admin')

export function trackPageview(path: string, lang: string) {
  if (isAdminPath(path)) return
  send('pageview', { path, lang, ref: document.referrer })
}

export function trackProductView(path: string, productId: string) {
  if (isAdminPath(path)) return
  send('product', { path, productId })
}

export function trackWhatsappClick(path: string, productId?: string) {
  if (isAdminPath(path)) return
  send('whatsapp', { path, productId })
}

export function initWhatsappTracking() {
  document.addEventListener('click', (event) => {
    const anchor = (event.target as HTMLElement | null)?.closest?.('a[href*="wa.me"], a[href*="whatsapp"]') as HTMLAnchorElement | null
    if (!anchor) return
    const productMatch = window.location.pathname.match(/\/product\/([\w-]+)/)
    trackWhatsappClick(window.location.pathname, productMatch?.[1])
  }, { capture: true })
}
