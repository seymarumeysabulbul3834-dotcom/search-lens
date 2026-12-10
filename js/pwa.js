/* =========================================================================
   pwa.js — installable app: registers the service worker (sw.js)
   -------------------------------------------------------------------------
   - Only on http(s): opened as a file (file://) nothing is registered and
     nothing is reported as an error.
   - When a new version of sw.js is waiting, onUpdate(apply) is called; the
     page shows "New version ready · Reload" and apply() switches to it and
     reloads the page once.
   - Checks for a new version when the page is shown again (and every hour).
   - offlineBlocked(): "no internet and not every source is in the cache" →
     the search is not started; the page shows "No internet connection".
   ========================================================================= */
(function (global) {
  'use strict';

  /** Can a service worker be registered here? (http / https and a browser that has it) */
  function canRegister(loc, nav) {
    const p = loc && loc.protocol;
    return (p === 'https:' || p === 'http:') && !!nav && 'serviceWorker' in nav;
  }

  /** No internet (the browser says so) and at least one source would need the network */
  function offlineBlocked(onLine, allCached) {
    return onLine === false && !allCached;
  }

  /**
   * register({ onUpdate }) → Promise<registration | null>
   * Never throws: a failed registration only means the app is not installable.
   */
  function register(opts = {}) {
    const nav = global.navigator;
    if (!canRegister(global.location, nav)) return Promise.resolve(null);
    const sw = nav.serviceWorker;
    let reloading = false;
    const notify = (reg) => {
      // A waiting version, while a page is already controlled = an update (not the first install)
      if (reg.waiting && sw.controller && typeof opts.onUpdate === 'function') {
        opts.onUpdate(() => {
          sw.addEventListener('controllerchange', () => {
            if (reloading) return;
            reloading = true;
            global.location.reload();
          });
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        });
      }
    };
    return sw.register('sw.js', { scope: './' }).then((reg) => {
      notify(reg);
      reg.addEventListener('updatefound', () => {
        const next = reg.installing;
        if (next) next.addEventListener('statechange', () => { if (next.state === 'installed') notify(reg); });
      });
      const check = () => { reg.update().catch(() => {}); };
      global.document.addEventListener('visibilitychange', () => { if (global.document.visibilityState === 'visible') check(); });
      setInterval(check, 60 * 60 * 1000);
      return reg;
    }).catch(() => null);
  }

  const api = { canRegister, offlineBlocked, register };
  global.PWA = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
