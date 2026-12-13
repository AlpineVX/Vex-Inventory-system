# VEX Engineering Notebook — Software System Brief

A technical design summary formatted for **Lake Travis VEX Robotics (Club 654)** teams documenting club infrastructure and pit logistics in competition engineering notebooks.

---

## 1. Problem Definition

Across twelve active VEX sub-teams (`654K`–`654W` + `RECF`), 179+ shared electronics (V5 Brains, Radios, Smart Port Sensors, and Solenoids) are frequently swapped during shop builds and between tournament qualification matches. Direct spreadsheet editing on phones introduced three recurring failures:

1. **Formula Breakage**: Manual edits to spreadsheet cells accidentally overwrote `XLOOKUP` / `ARRAYFORMULA` tracking formulas.
2. **Venue Connectivity Loss**: Competition gyms frequently drop cellular and Wi-Fi signals right when pit crews swap damaged parts.
3. **Inconsistent Part Naming**: Students typed casual labels (`sol 1`, `dist4`, `brain #2`) rather than exact part IDs (`VEXSOL-1`, `VEXS-DIST-4`, `VEXB-2`).

---

## 2. Design Criteria & Architecture

| Engineering Requirement | Solution Implemented | Verification Method |
|:---|:---|:---|
| **Protect Google Sheet Formulas** | Append-only `POST /api/action` writes strictly to the `LOGS` sheet via Apps Script `doPost()` | Automated drift lock (`Code.gs` vs `sheetApi.ts`) |
| **Offline Tournament Operation** | Progressive Web App (`VitePWA`) precaching + `vex_offline_sync_queue` automatic replay | Workbox `NetworkOnly /api/*` + storage tests |
| **Prevent Server Proxy Abuse** | Express SSRF validator enforcing `https://`, blocking private LAN/loopback IPs, allowing only `script.google.com` | Automated unit & live HTTP integration tests |
| **Zero Part ID Ambiguity** | Canonical `normalizeItemId()` parser handling shorthand inputs across 7 hardware prefixes | Unit assertions on shorthand permutations |
| **Protect Tournament Spares** | Admin **Competition Hold (`HOLD`)** lock & local **Needs Repair** overlays with checkout warnings | SSR component assertions & JSON backup persistence |

---

## 3. Iterative Improvements (v1.0 -> v1.4)

- **v1.0**: Established `LOGS`-only Google Sheets bridge, core ID normalization, and crimson/obsidian dashboard.
- **v1.1 – v1.2**: Added dedicated phone layout, offline sync queue, multi-part batch checkout, Command Palette (`⌘K`), `Needs Repair` persistence, and printable 3/4-column QR bin sticker sheets.
- **v1.3**: Added Core Kit team checks, Live Stock Health ratio bar, and drawer keyboard stepping (`←` / `→`).
- **v1.4**: Added Competition Hold locks, "Your Pit Session" quick returns, 3-bay visual Cabinet Locator, category hardware icons (`CategoryIcon`), return-date presets, and thumb-friendly mobile bottom sheets with snap-scrolling rails.

---

## 4. Citation

Use GitHub's **"Cite this repository"** button (powered by [`CITATION.cff`](../CITATION.cff)) to export BibTeX or APA citations directly into your team's Engineering Notebook appendix.
