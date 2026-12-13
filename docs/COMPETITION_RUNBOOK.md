# Tournament & Pit Runbook — Club 654

A practical checklist for Lake Travis VEX Robotics students, drivers, and coaches using **Team 654 — Parts Inventory** before, during, and after competitions.

---

## 1. Pre-Tournament Prep (Thursday / Friday)

1. **Sync Fresh Stock**: Tap **Sync Now** (or check the Overview sync badge) and confirm mode shows **Live**.
2. **Audit Core Robot Kits (`Team Parts`)**:
   - Select each competing team (`654K`–`654W`) and confirm the Core Kit checklist (`Brain`, `Radio`, `Sensors`, `Solenoids`) is covered.
   - Check the **All-Teams Roster** strip at the top to spot overdue holds or flagged repair parts early.
3. **Lock Critical Spares (`Competition Hold`)**:
   - Sign into **Admin Mode** (`Admin Sign In`).
   - Open **Parts Inventory -> Part Details** (or expand a card on Mobile) and click **Reserve for Competition** on tournament spare Brains, Radios, or Inertial sensors.
   - Reserved parts display a crimson **`HOLD`** tag and show a warning banner if a student tries to check one out casually.
4. **Verify Tournament Pack List (`Pack List`)**:
   - Confirm pack readiness reaches `100%` against live available stock and add any custom spare sensors or fittings.
5. **Save a Pit Backup**:
   - In **Admin Settings**, click **Export JSON Backup** so a full snapshot of local repair flags, holds, and catalog overrides stays backed up.

---

## 2. At the Venue (Pit Table Workflow)

1. **Install as PWA**: Use **Add to Home Screen** (iOS Safari) or **Install App** (Android / Desktop Chrome) so the catalog opens instantly even when venue Wi-Fi drops.
2. **One-Handed Mobile Checkouts**:
   - Use **Check Out** from the bottom bar, pick **Type + Part #** or **Search Catalog**, choose a team, and pick an optional **Needed until** preset (`End of Practice`, `This Week`, `Competition`).
   - Offline actions queue automatically in `vex_offline_sync_queue` and upload once connectivity returns.
3. **Quick Return from Pit Session**:
   - After your first checkout on a phone or pit laptop, the **Your Pit Session** banner lists parts associated with your school email for fast 1-tap return between matches.
4. **Immediate Damage Triage**:
   - If a sensor drifts or a solenoid leaks during a match, select **Needs Repair** when checking it back in so the next team sees a repair warning before putting it on a robot.

---

## 3. Post-Event Reconciliation (Monday Practice)

1. Wait for any pending offline queue actions to flush (`Sync Now`).
2. Check **Overview -> Held 14d+** and clear overdue practice holds.
3. Release temporary **Competition Hold** locks for shop week use.
4. Review **Needs Repair** hardware in **Parts Inventory** with build leads before clearing flags.
