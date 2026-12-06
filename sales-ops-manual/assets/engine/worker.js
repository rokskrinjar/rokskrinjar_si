/* Sales Ops Manual · Web Worker wrapper: generates demo data off the main thread and transfers the typed arrays. */
importScripts('names.js', 'geo.js', 'data.js');
self.onmessage = function (e) {
  try {
    const D = self.SODataEngine.generate(e.data || {});
    self.postMessage({ ok: true, D }, self.SODataEngine.transferables(D));
  } catch (err) {
    self.postMessage({ ok: false, error: String(err && err.stack || err) });
  }
};
