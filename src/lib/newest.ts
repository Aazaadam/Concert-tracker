const file = (html: string) => html.match(/assets\/index-[\w-]+\.js/)?.[0]

/** Browsers may keep an older copy of the app for 10 minutes. Reloads once when the website has a newer one. */
export async function loadNewest() {
  if (import.meta.env.DEV || self !== top) return
  try {
    const page = await fetch(location.pathname, { cache: 'reload' })
    const latest = page.ok && file(await page.text())
    if (!latest || latest === file(document.documentElement.innerHTML) || sessionStorage.getItem('ct:reloaded') === latest) return
    sessionStorage.setItem('ct:reloaded', latest)
    location.reload()
  } catch {
    // Offline: keep using the copy at hand.
  }
}
