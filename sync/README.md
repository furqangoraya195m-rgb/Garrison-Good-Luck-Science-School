# Google Sheets manual sync setup

This project now includes **Upload to Sheets** and **Download from Sheets** buttons. Sync is manual only; it does not run in the background.

## Files added/updated
- `Code.gs` — Apps Script API for the spreadsheet.
- `sync/sync-manager.js` — browser-side manual sync client.
- `index.html` — loads sync manager and displays the two buttons.
- `app.js` — connects the buttons to upload/download actions.
- `sw.js` — caches the sync manager and updates the cache version.

## Google Apps Script setup
1. Open the Apps Script project connected to the spreadsheet ID in `Code.gs`.
2. Replace the current script with this repository's `Code.gs`.
3. **Change `CONFIG.API_KEY` to a new long random secret.** The key previously shared in chat should be considered exposed.
4. Put the exact same new key in `sync/sync-manager.js` as `API_KEY`.
5. Run `setupSheets()` once and approve the requested permissions.
6. Deploy > Manage deployments > Edit > select **New version** > Deploy. The web app must be accessible to the intended school users.
7. If Apps Script gives you a new `/exec` URL, update `ENDPOINT` in `sync/sync-manager.js`.

## Use
- Open the PWA while online.
- **Upload to Sheets** sends local records in batches of up to 300.
- **Download from Sheets** merges cloud records by ID. Existing local records with matching IDs are updated.
- Confirm uploads in the Google Sheet or Apps Script **Executions** page. Browser form-posts cannot reliably read the cross-origin Apps Script response body.

## Important limitations and safety
- Take a backup using **Export Backup** before the first sync.
- The API key is embedded in browser JavaScript and can be viewed by anyone with access to the app. This is suitable only for a trusted/private deployment; do not use it as strong authentication for sensitive student records. For production student data, add proper user authentication and server-side authorization.
- The current IndexedDB `remove()` function hard-deletes records. Therefore deleting a record locally does not create a cloud tombstone and cannot delete the corresponding Google Sheets row.
- Download applies cloud tombstones if any exist, but the current app does not create tombstones itself.
- Upload is manual and does not run automatically.
- Test with a backup/copy of the spreadsheet first.
