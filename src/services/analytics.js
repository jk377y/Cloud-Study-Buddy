const PAGE_PATHS = new Set(['/', '/study', '/test', '/progress'])

async function sendPageview(path) {
  try {
    const counter = window.goatcounter
    if (counter.filter()) return

    // drop extras like the query string and screen width that GoatCounter adds
    const url = new URL(counter.url({ path, title: '', referrer: '' }))
    for (const key of [...url.searchParams.keys()]) {
      if (key !== 'p' && key !== 'rnd') url.searchParams.delete(key)
    }

    await window.fetch(url, {
      mode: 'no-cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
    })
  } catch {
    // skip this visit if the browser blocks tracking or the request fails
  }
}

export function startAnalytics(router) {
  if (window.location.origin !== 'https://cloudstudybuddy.com' || window.navigator.webdriver) return

  let unsubscribe
  try {
    if (window.goatcounter) return
    window.goatcounter = { no_onload: true, no_events: true }

    const script = window.document.createElement('script')
    script.async = true
    script.src = 'https://gc.zgo.at/count.js'
    script.dataset.goatcounter = 'https://cloudstudybuddy.goatcounter.com/count'
    script.referrerPolicy = 'no-referrer'

    // save visits until the script loads
    let pending = []
    let lastPath

    function trackPage({ matches }) {
      // use the route name to keep private details out of pageviews
      const route = matches.at(-1)?.route
      const path = route?.index ? '/' : `/${route?.path}`
      if (!PAGE_PATHS.has(path) || path === lastPath) return
      lastPath = path
      if (pending) pending.push(path)
      else sendPageview(path)
    }

    trackPage(router.state)
    unsubscribe = router.subscribe(trackPage)
    script.onload = () => {
      for (const path of pending) sendPageview(path)
      pending = null
    }
    script.onerror = () => {
      unsubscribe()
      pending = null
    }
    window.document.head.appendChild(script)
  } catch {
    unsubscribe?.()
  }
}
