// Runs synchronously before first paint to avoid a flash of the wrong theme.
// Kept as a classic (non-module) same-origin script so it needs no CSP script-src exception.
;(function () {
  var resolved = 'carbon'
  try {
    var pref = localStorage.getItem('nook-theme')
    if (pref === 'field' || pref === 'light') {
      resolved = 'field'
    } else if (pref === 'system') {
      resolved =
        window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches
          ? 'field'
          : 'carbon'
    } else if (pref === 'carbon' || pref === 'dark' || pref === 'cyber') {
      resolved = 'carbon'
    }
  } catch (e) {
    /* localStorage unavailable (private mode, blocked storage) — fall back to Carbon */
  }
  document.documentElement.setAttribute('data-theme', resolved)
  var meta = document.querySelector('meta[name="color-scheme"]')
  if (meta) {
    meta.setAttribute('content', resolved === 'field' ? 'light' : 'dark')
  }
  // The one visual theme (SKIN in src/lib/theme.ts).
  document.documentElement.setAttribute('data-theme-skin', 'oatis')
})()
