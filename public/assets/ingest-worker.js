/* Runs the GHED ingest off the main thread so the admin page stays responsive. */
importScripts('fflate.min.js', 'ingest-core.js');
self.onmessage = (e) => {
  try {
    const res = self.GHED.ingestGHED(new Uint8Array(e.data), (stage, frac) => self.postMessage({ type: 'progress', stage, frac }));
    self.postMessage({ type: 'done', res });
  } catch (err) {
    self.postMessage({ type: 'error', message: err && err.message ? err.message : String(err) });
  }
};
