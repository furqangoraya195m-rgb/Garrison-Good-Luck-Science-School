# Future Google Sheets Sync

The sync implementation is not active in this initial offline package. Add these three files in the later integration:
- `sync-manager.js`
- `cloud-sync.js`
- `google-apps-script/Code.gs`

The integration should use stable record IDs, updatedAt timestamps, tombstones for deletions, and a per-device last-sync cursor. It must not re-download unchanged records. Do not expose a private Apps Script secret in browser code; validate requests on the Apps Script side and use an appropriate authentication strategy.
