# Support & Troubleshooting — VEX Robotics Team 654 Inventory

Need help setting up the tracker for your team, fixing a Google Sheets sync snag, or recovering an offline tournament queue? Start here.

---

## Quick Self-Checks (In-App)

1. **Press `D`** (or open **Command Palette** -> *App Status & Cache*) to view:
   - Live Express server `/api/health` ping
   - Google Sheets connection mode (`Live` vs. `Local Cache`)
   - Queued offline actions waiting to sync
   - Browser storage footprint
2. **Press `?`** on desktop to see every keyboard shortcut (`1–5`, `C`, `/`, `←/→`, `P`, `M`, `Esc`).
3. **Check Phone vs. Desktop View**: On narrow screens or inside the mobile bottom sheet menu, verify whether **Phone View** or **Desktop View** is toggled cleanly.

---

## Common Questions

### Google Sheets won't sync or returns an authentication error
- Make sure your Apps Script deployment uses **Who has access: Anyone** and you pasted the **`/exec`** Web App URL (not the `docs.google.com/spreadsheets/...` URL).
- See the step-by-step guide in [`docs/GOOGLE_SHEETS_SETUP.md`](docs/GOOGLE_SHEETS_SETUP.md).

### A part is marked "Competition Hold" or "Needs Repair"
- **Competition Hold (`HOLD`)**: Locked by a lead/coach for an upcoming tournament pit kit. Students still see a warning in Check Out; an Admin can release the hold from **Parts Inventory -> Part Details** or directly on the mobile card.
- **Needs Repair**: Local pit repair flags persist across Google Sheet refreshes so broken hardware isn't accidentally cleared on sync. Unlock **Admin Mode** to clear the flag once repaired.

### Offline venue pit actions aren't appearing in Google Sheets yet
- Actions logged without Wi-Fi stay safely queued in browser storage (`vex_offline_sync_queue`) and replay automatically once Wi-Fi returns or when you tap **Sync Now**.

### Locked out of Admin Mode?
- Coaches and leads can unlock Admin Mode using an allowlisted email or the club Admin PIN in **Admin Sign In** (`Settings -> Admin Security`).
- Need a full state transfer between pit laptops? Use **Export JSON Backup** / **Restore JSON Backup** in Admin Settings.

---

## Reporting a Bug or Requesting Parts

- **App Bugs**: Open a [Bug Report](https://github.com/yln2k20trishanth/vex-robotics-inventory/issues/new?template=bug_report.yml)
- **Feature Ideas**: Open a [Feature Request](https://github.com/yln2k20trishanth/vex-robotics-inventory/issues/new?template=feature_request.yml)
- **New Hardware / Roster Changes**: Open a [Part Catalog or Team Roster Update](https://github.com/yln2k20trishanth/vex-robotics-inventory/issues/new?template=part_catalog_update.yml)
- **Tournament Pit Debrief**: Open a [Tournament Pit Feedback](https://github.com/yln2k20trishanth/vex-robotics-inventory/issues/new?template=tournament_feedback.yml) issue
- **Security Issues**: Follow [`SECURITY.md`](SECURITY.md) — never post private deployment URLs or emails in public issues.
