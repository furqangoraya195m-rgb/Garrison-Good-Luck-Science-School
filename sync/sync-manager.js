/* Manual Google Sheets sync. No background/automatic sync is performed. */
(function () {
  'use strict';
  const ENDPOINT = 'https://script.google.com/macros/s/AKfycbzKyDvE8Ih9q0KRZQyFVaic4EXbBPPC6sug2pUQNgsCQzpNXF8sjDrmLojcZlV7a_DZhw/exec';
  // Must exactly match CONFIG.API_KEY in Code.gs. Rotate the key before production use.
  const API_KEY = 'Farhangoraya@195m';
  const BATCH_SIZE = 300;

  function jsonp(params) {
    return new Promise((resolve, reject) => {
      const callback = 'smsSyncCallback_' + Date.now() + '_' + Math.floor(Math.random() * 1000000);
      const script = document.createElement('script');
      const url = new URL(ENDPOINT);
      Object.entries({...params, key: API_KEY, callback, _ts: Date.now()}).forEach(([k, v]) => url.searchParams.set(k, String(v)));
      let timer;
      let settled = false;
      function cleanup() {
        if (timer) clearTimeout(timer);
        delete window[callback];
        script.onload = null;
        script.onerror = null;
        script.remove();
      }
      function finish(err, data) {
        if (settled) return;
        settled = true;
        cleanup();
        if (err) reject(err); else resolve(data);
      }
      window[callback] = data => finish(null, data);
      script.onerror = () => finish(new Error('Google Apps Script se download response nahi mila. Web App deployment access aur /exec URL check karein.'));
      timer = setTimeout(() => finish(new Error('Google Sheets download timeout. Apps Script mein Code.gs save karke Web App ko New version ke sath redeploy karein.')), 45000);
      script.src = url.toString();
      document.head.appendChild(script);
    });
  }

  function postBatch(store, records) {
    return new Promise((resolve, reject) => {
      const frame = document.createElement('iframe');
      const form = document.createElement('form');
      const data = JSON.stringify({action:'push', key:API_KEY, store, records});
      const frameName = 'smsSyncFrame_' + Date.now() + '_' + Math.floor(Math.random() * 100000);
      frame.name = frameName;
      frame.style.display = 'none';
      form.method = 'POST'; form.action = ENDPOINT; form.target = frameName; form.style.display = 'none';
      const field = document.createElement('input'); field.type = 'hidden'; field.name = 'data'; field.value = data;
      form.appendChild(field); document.body.appendChild(frame); document.body.appendChild(form);
      let finished = false;
      const timer = setTimeout(() => finish(new Error('Upload response timeout. Apps Script Executions aur Sheet check karein.')), 45000);
      function finish(err) {
        if (finished) return; finished = true; clearTimeout(timer);
        form.remove(); frame.remove();
        if (err) reject(err); else resolve(records.length);
      }
      frame.addEventListener('load', () => { if (form.dataset.submitted === 'yes') finish(); });
      try { form.dataset.submitted = 'yes'; form.submit(); }
      catch (err) { finish(err); }
    });
  }

  async function uploadAll() {
    await SchoolDB.ready();
    let total = 0;
    for (const store of SchoolDB.stores) {
      const local = await SchoolDB.all(store);
      for (let i = 0; i < local.length; i += BATCH_SIZE) {
        const batch = local.slice(i, i + BATCH_SIZE).map(record => ({
          id: String(record.id), createdAt: record.createdAt || new Date().toISOString(),
          updatedAt: record.updatedAt || record.createdAt || new Date().toISOString(),
          deleted: false, payload: record
        }));
        if (batch.length) total += await postBatch(store, batch);
      }
    }
    return total;
  }

  async function downloadAll() {
    await SchoolDB.ready();
    let total = 0;
    for (const store of SchoolDB.stores) {
      let offset = 0;
      let pages = 0;
      while (true) {
        const result = await jsonp({action: 'pull', store, limit: BATCH_SIZE, offset});
        if (!result || result.ok !== true) {
          const detail = result && result.error ? result.error : 'Google Apps Script ne valid download response nahi diya.';
          throw new Error(store + ': ' + detail + ' Agar Code.gs abhi update ki hai to Apps Script ko Deploy > Manage deployments > Edit > New version > Deploy karein.');
        }
        if (!Array.isArray(result.records)) throw new Error(store + ': Download response mein records list maujood nahi. Apps Script ki latest deployment check karein.');
        const records = result.records;
        const active = [], deleted = [];
        records.forEach(rec => {
          if (!rec || rec.id == null) return;
          if (rec.deleted === true || String(rec.deleted).toLowerCase() === 'true') deleted.push(String(rec.id));
          else if (rec.payload && typeof rec.payload === 'object' && !Array.isArray(rec.payload)) {
            active.push({...rec.payload, id: String(rec.id), createdAt: rec.createdAt || rec.payload.createdAt, updatedAt: rec.updatedAt || rec.payload.updatedAt, _syncStatus: 'synced'});
          }
        });
        if (active.length) { await SchoolDB.bulkPut(store, active); total += active.length; }
        for (const id of deleted) await SchoolDB.remove(store, id);
        if (!result.hasMore || records.length === 0) break;
        const next = Number(result.nextOffset);
        if (!Number.isFinite(next) || next <= offset) throw new Error(store + ': Download pagination response invalid. Apps Script Code.gs ki latest version deploy karein.');
        offset = next;
        pages++;
        if (pages > 10000) throw new Error(store + ': Download stopped because the server pagination did not finish.');
      }
    }
    return total;
  }

  window.SchoolCloudSync = { uploadAll, downloadAll };
})();
