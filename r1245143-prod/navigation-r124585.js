/* SIGMA R12.45.85 TEST — navigation dans le document courant uniquement. */
window.SigmaNavigation = (() => {
  let base = null;
  let pending;
  function locationFor(ref, id) {
    try {
      const url = new URL(ref);
      if (url.protocol !== 'https:' &&
          !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) return null;
      const org = url.pathname.match(/^\/o\/[a-z0-9_-]+(?=\/|$)/i)?.[0] || '';
      const existing = url.pathname.slice(org.length).match(/^\/doc\/([a-z0-9_-]+)(?:\/|$)/i);
      const doc = existing?.[1] || id;
      if (typeof doc !== 'string' || !/^[a-z0-9_-]+$/i.test(doc)) return null;
      return url.origin + org + '/doc/' + doc;
    } catch { return null; }
  }
  async function init() {
    if (base) return;
    if (!pending) pending = (async () => {
      base = locationFor(document.referrer);
      if (!base && document.referrer) {
        try { base = locationFor(document.referrer, await grist.docApi.getDocName()); }
        catch { /* Navigation manuelle depuis le menu Grist. */ }
      }
    })();
    await pending;
    pending = null;
  }
  function page(number) {
    return base && [29, 64, 82, 88].includes(number) ? base + '/p/' + number : null;
  }
  return Object.freeze({init, page});
})();
