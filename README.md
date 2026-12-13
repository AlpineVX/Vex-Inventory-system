<div align="center">

<a href="docs/COMPETITION_RUNBOOK.md">
  <img src="docs/assets/hero-banner.svg" alt="VEX Robotics Team 654 — Pit & Shop Inventory Control" width="100%" />
</a>

<br />
<br />

[![CI Pipeline](https://img.shields.io/badge/CI-Lint_%2B_SSR_%2B_SSRF_Tests-c52329?style=for-the-badge&logo=githubactions&logoColor=white)](.github/workflows/ci.yml)
[![GitHub Pages Demo](https://img.shields.io/badge/Pages-Static_Pit_Preview-111114?style=for-the-badge&logo=githubpages&logoColor=white)](.github/workflows/pages.yml)
[![CodeQL](https://img.shields.io/badge/Security-CodeQL-111114?style=for-the-badge&logo=github&logoColor=white)](.github/workflows/codeql.yml)
[![Version 1.4.0](https://img.shields.io/badge/Release-v1.4.0-c52329?style=for-the-badge)](CHANGELOG.md)
[![Docker Ready](https://img.shields.io/badge/Docker-Self_Host-111114?style=for-the-badge&logo=docker&logoColor=white)](compose.yaml)
[![PWA Ready](https://img.shields.io/badge/PWA-Offline_Ready-111114?style=for-the-badge)](vite.config.ts)
[![License: MIT](https://img.shields.io/badge/License-MIT-f4f4f5?style=for-the-badge)](LICENSE)

<p>
  <a href="#overview">Overview</a> ·
  <a href="#features">Features</a> ·
  <a href="#mobile-first-pit-ux">Mobile UX</a> ·
  <a href="#keyboard-shortcuts">Shortcuts</a> ·
  <a href="docs/COMPETITION_RUNBOOK.md">Pit Runbook</a> ·
  <a href="docs/ARCHITECTURE.md">Architecture</a> ·
  <a href="docs/GOOGLE_SHEETS_SETUP.md">Google Sheets Setup</a> ·
  <a href="#getting-started">Run Locally</a>
</p>

</div>

---

## Overview

Built for daily shop builds and high-pressure tournament pits, this app replaces error-prone manual spreadsheet editing with a fast **crimson, obsidian, and white** inventory tracker for every **Club 654** team (`654K`, `654J`, `654A`, `654B`, `654G`, `654T`, `654V`, `654Y`, `654X`, `654Z`, `654W`, and `RECF`).

Students borrow and return hardware in seconds from any laptop, phone, or installed PWA, while coaches and leads manage **Competition Holds**, **Needs Repair** flags, per-team **Core Kit** coverage, printable **QR bin labels**, **JSON state backups**, and non-destructive **`LOGS`-only Google Sheets syncing**.

| Storage Bay | Hardware Stored | Default Prefix | Capacity |
|:---|:---|:---|:---:|
| **Cabinet 1** | V5 Robot Brains & V5 Radios | `VEXB-*` · `VEXR-*` | Core Compute & RF |
| **Pneumatics Cabinet** | Double-Acting Solenoids (0–100 PSI) | `VEXSOL-*` | Actuation |
| **Sensor Cabinet** | Optical, Distance, Inertial (IMU), Rotational | `VEXS-*` | Smart Port Sensors |

<br />

<div align="center">
  <img src="docs/assets/ui-showcase.svg" alt="Desktop Command Center and Mobile Pit Interface" width="100%" />
</div>

---

## Features

### Quick Check Out, Check In & Batch Queue
- **Two Input Modes**: Assemble parts via **Type + Part #** or search the full catalog directly inside `CheckInOutModal`.
- **Smart ID Resolution**: Entering `sol 1`, `4`, `DIST-4`, `VEX-DIST-004`, `brain #2`, or `opt3` automatically resolves to the canonical ID (`VEXSOL-1`, `VEXS-DIST-4`, `VEXB-2`, `VEXS-O-3`).
- **Multi-Part Batch Queue**: Queue multiple parts across categories and submit them in a single batch.
- **Return-Date Presets**: Optional **Needed until** chips (`End of Practice`, `This Week`, `Competition`) append cleanly inside checkout notes without modifying the Google Sheet schema.
- **Competition Hold Warnings & Repair Flags**: Checking out a part flagged `Needs Repair` or locked under an Admin **Competition Hold (`HOLD`)** triggers an immediate warning before parts go on a robot.
- **1-Tap Undo Toast**: Revert accidental checkouts or returns right from the confirmation toast.

### Five Views + Command Palette
| View | Purpose |
|:---|:---|
| **Overview** | 4-card KPI bar, clickable live sync freshness pill, **Your Pit Session** quick-return bar, 3-bay visual **Cabinet Locator**, quick borrow shortcuts, and 14+ day overdue drilldown. |
| **Parts Inventory** | Search all 179 starter parts with category hardware icons (`CategoryIcon`), step with `←`/`→` inside the Part Inspector, toggle **Competition Hold** or `Needs Repair`, copy TSV rows, or export CSV. |
| **Team Parts** | Interactive **All-Teams Roster Strip** showing active holds, max checkout age, and repair alerts per team, plus Core Kit checks (`Brain`, `Radio`, `Sensors`, `Solenoids`) and batch returns. |
| **Pack List** | Track tournament pit box targets against live available inventory, filter spares, add custom items, and verify 100% readiness. |
| **Activity Log** | Progressive audit ledger of every checkout and return filtered by team, action, or borrower email, with CSV export. |

- **Command Palette (`⌘K` / `Ctrl+K`)**: Jump directly to any view, team, part ID, QR label printer, diagnostics screen, or sync action.

### Pit, Shop & Admin Controls
- **Admin Mode & JSON Backups**: Sign in via PIN or allowlisted coach email for 1-click returns, Competition Hold locks, custom/retired parts management, bulk condition flags, and full **JSON Backup / Restore**.
- **Printable QR Bin Labels (`LabelPrinterModal`)**: Generate 3-column or 4-column sticker sheets with QR codes, part IDs, and cabinet bays.
- **Offline Sync Queue & PWA (`PWAControls`)**: Installable on iOS, Android, and Desktop. Actions taken without venue Wi-Fi queue locally and replay automatically when Wi-Fi returns.
- **Clean Print Sheets (`P` / `Ctrl+P`) & Sound Effects (`M`)**: Black-and-white `@media print` checklists and subtle Web Audio cues respecting `prefers-reduced-motion`.

---

## Mobile-First Pit UX

Designed specifically for one-handed phone use at tournament pit tables:
- **Thumb-Friendly Bottom Sheet Menu**: `MobileTopHeader` opens a slide-up bottom sheet (`48px+` touch rows) for view switching, admin controls, QR labels, and Google Sheet sync.
- **Minimal Sticky Chrome + Collapsible Filter Drawer**: `MobileInventoryList` keeps only a slim search bar sticky and tucks secondary filters (`Status`, `Team`, `Repair`, `Hold`) into a collapsible drawer so part cards fill the screen.
- **Horizontal Snap-Scrolling Rails (`.snap-x-rail`)**: Smooth swipeable category strips and All-Teams Roster cards with zero desktop horizontal overflow.
- **Color-Coded Age Badges & Tactile Press Feedback**: Instantly spot `7d+` (amber) and `14d+` (crimson) holds on cards, with enlarged `44px+` touch buttons across Team Lookup, Pack List, and Check Out presets.

---

## Keyboard Shortcuts & Pit Cheatsheet

<div align="center">
  <img src="docs/assets/pit-cheatsheet.svg" alt="Club 654 Quick Reference — Shortcuts, Smart ID Shorthands, and Hardware Status Tags" width="100%" />
</div>

<details>
<summary><strong>Full Keyboard Shortcut Reference</strong></summary>

| Key | Action | What It Opens |
|:---:|:---|:---|
| `1` – `5` | **Switch Views** | Overview (`1`), Inventory (`2`), Team Parts (`3`), Pack List (`4`), Activity Log (`5`) |
| `/` or `⌘K` | **Search / Palette** | Focus search bar or open Command Palette (`⌘K`) |
| `←` / `→` | **Step Parts** | Previous / Next part inside the Part Details drawer |
| `C` | **Check Out / In** | Open the Check Out / Check In sheet |
| `D` | **App Status** | Server `/api/health` ping, cache footprint, and offline queue status |
| `M` | **Sound** | Toggle click and confirmation audio cues |
| `P` | **Print** | Print current view or checklist (`Ctrl+P`) |
| `?` | **Shortcuts** | Open shortcuts help modal |
| `Esc` | **Close** | Close open modals, drawers, or clear search focus |

</details>

---

## Architecture & Google Sheets Sync

<div align="center">
  <img src="docs/assets/sync-architecture.svg" alt="3-Stage PWA, Express SSRF Proxy, and Google Sheets LOGS Pipeline" width="100%" />
</div>

<details>
<summary><strong>View Mermaid Flowchart & Endpoint Details</strong></summary>

```mermaid
flowchart LR
    subgraph Client["React 19 + TypeScript + Tailwind v4 + PWA"]
        Views["Overview · Inventory · Teams · Pack List · Log"]
        Modals["Check Out/In · ⌘K Palette · QR Labels · Admin · Settings"]
        Services["sheetApi.ts · soundFx.ts · normalizeItemId()"]
        Cache[("Browser Storage + Offline Queue + Holds")]
        Views --> Modals --> Services
        Services <--> Cache
    end

    subgraph Server["Express Server (server.ts · Port 3000)"]
        Health["GET /api/health"]
        Sync["GET /api/sync"]
        Action["POST /api/action"]
    end

    subgraph Google["Google Sheets + Apps Script"]
        GAS["Web App (/exec)"]
        Tabs["Part Tabs + LOGS Tab"]
        GAS <--> Tabs
    end

    Services -->|"Same-origin proxy"| Server
    Sync -->|"doGet()"| GAS
    Action -->|"doPost()"| GAS
```

</details>

### Documentation Index
| Guide | Description |
|:---|:---|
| [`docs/README.md`](docs/README.md) | Central Documentation Hub indexing guides for coaches, pit crew, and developers |
| [`docs/MOBILE_APPS_GUIDE.md`](docs/MOBILE_APPS_GUIDE.md) | Android `.apk` download builds, Apple iOS Xcode setup, and dual website/app sync guide |
| [`docs/COMPETITION_RUNBOOK.md`](docs/COMPETITION_RUNBOOK.md) | Pre-event checklist, Competition Holds, venue offline pit workflow, and Monday reconciliation |
| [`docs/ENGINEERING_NOTEBOOK_BRIEF.md`](docs/ENGINEERING_NOTEBOOK_BRIEF.md) | Architecture & iterative design writeup ready for VEX Competition Engineering Notebooks |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Client/server data flow, canonical ID parser, storage keys, and SSRF security guardrails |
| [`docs/GOOGLE_SHEETS_SETUP.md`](docs/GOOGLE_SHEETS_SETUP.md) | Step-by-step Apps Script `/exec` deployment and `LOGS`-only sync troubleshooting |
| [`docs/apps-script/Code.gs`](docs/apps-script/Code.gs) | Copy-ready Google Apps Script source kept in sync with `src/services/sheetApi.ts` |
| [`SUPPORT.md`](SUPPORT.md) | Self-checks, Admin PIN help, and bug/feature reporting links |
| [`CITATION.cff`](CITATION.cff) | Machine-readable BibTeX/APA citation file (also in GitHub sidebar) |

---

## Supported VEX V5 Parts

<div align="center">
  <img src="docs/assets/hardware-matrix.svg" alt="Supported VEX V5 Hardware Catalog Matrix — 179 Parts Across 7 Categories" width="100%" />
</div>

<br />

| Category | ID Prefix | VEX Part # | Interface | Operating Spec | Manual Rule | Storage |
|:---|:---:|:---:|:---|:---|:---:|:---|
| **V5 Brain** | `VEXB-*` | `276-4810` | Dual Cortex-A9 / VEXos / 21 Smart Ports | 7.2V – 12.8V Smart Battery | `<R11>` Max 1 per robot | Cabinet 1 |
| **V5 Radio** | `VEXR-*` | `276-4831` | 2.4 GHz DSSS / VEXnet 3.0 / BLE 4.2 | 16 RF channels | `<R11>` Clear line of sight | Cabinet 1 |
| **Optical Sensor** | `VEXS-O-*` | `276-4833` | V5 Smart Port (RS-485) | 10 mm – 100 mm, 100 Hz | `<R13>` Legal Smart sensor | Sensor Cabinet |
| **Distance Sensor** | `VEXS-DIST-*` | `276-4834` | V5 Smart Port (Class 1 Laser) | 20 mm – 2,000 mm | `<R13>` Class 1 IEC 60825-1 | Sensor Cabinet |
| **Inertial Sensor** | `VEXS-INER-*` | `276-4840` | V5 Smart Port (6-DOF IMU) | +/-2,000 deg/s, +/-8G | `<R13>` Flat rigid mount | Sensor Cabinet |
| **Rotational Sensor** | `VEXS-ROT-*` | `276-6010` | V5 Smart Port (Magnetic) | 360 deg, 4,096 ticks/rev | `<R13>` Tracking pods | Sensor Cabinet |
| **Pneumatic Solenoid** | `VEXSOL-*` | `276-8140` | V5 3-Wire / PCM (5V DC) | 0 – 100 PSI, 12ms shift | `<R12>` Max 100 PSI | Pneumatics Cabinet |

---

## Getting Started

### Requirements
- [Bun](https://bun.sh/) *(recommended, `bun.lock` included)* or **Node.js 22+** (`.nvmrc` included)
- Or launch zero-setup inside **GitHub Codespaces** via [`.devcontainer/devcontainer.json`](.devcontainer/devcontainer.json)

### Run Locally

```bash
# 1. Clone your repository
git clone https://github.com/yln2k20trishanth/vex-robotics-inventory.git
cd vex-robotics-inventory

# 2. Install dependencies
bun install
# or: npm install

# 3. Start Express + Vite on http://localhost:3000
bun run dev
# or: npm run dev
```

### Docker / Self-Host (Raspberry Pi or Club Server)

```bash
# Recommended: Docker Compose with automatic restart & /api/health monitoring
docker compose up -d --build

# Or build & run directly:
docker build -t vex-654-inventory .
docker run -d -p 3000:3000 --name vex-654-pit vex-654-inventory
```

The container serves the built Vite + PWA bundle through Express (`server.ts`) and monitors `/api/health`. Quick `Makefile` shortcuts (`make dev`, `make check`, `make docker-up`) are also included.

### Scripts

| Command | What It Runs |
|:---|:---|
| `bun run dev` | Full-stack Express + Vite server on port `3000` |
| `bun run lint` | TypeScript check (`tsc --noEmit`) |
| `bun run test` | Unit, SSR, catalog invariants, `Code.gs` drift, doc links & SSRF guardrails (`scripts/verify.ts`) |
| `bun run build` | Production Vite + PWA bundle into `dist/` |
| `bun run start` | Production Express server on port `3000` |
| `bun run mobile:android` | Build web assets and sync into native `android/` Gradle project |
| `bun run mobile:ios` | Build web assets and sync into native `ios/` Xcode workspace |
| `bun run create:qr-badges` | Regenerates QR badge PNGs in `public/qr_badges/` |

---

## Project Structure

<details>
<summary><strong>Click to expand repository layout</strong></summary>

```text
.
├── .devcontainer/
│   └── devcontainer.json             # GitHub Codespaces / VS Code container (Node 22 + Bun)
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.yml            # Structured bug report form
│   │   ├── feature_request.yml       # Feature proposal form
│   │   ├── part_catalog_update.yml   # Part catalog / team roster change request
│   │   ├── tournament_feedback.yml   # Post-tournament pit workflow debrief form
│   │   └── config.yml                # Issue chooser docs & troubleshooting links
│   ├── workflows/
│   │   ├── ci.yml                    # Type-check, SSR/HTTP/SSRF checks, PWA build & weekly cron
│   │   ├── codeql.yml                # Scheduled & PR TypeScript/JavaScript security scan
│   │   ├── dependency-review.yml     # PR vulnerability & license gate
│   │   ├── mobile-builds.yml         # Android APK build artifact & iOS Xcode build verification
│   │   ├── pages.yml                 # Publishes static offline-ready pit preview to GitHub Pages
│   │   ├── pr-labeler.yml            # Auto-labels PRs by changed directory
│   │   ├── pr-quality.yml            # Conventional Commit PR titles, secret & conflict checks
│   │   ├── release.yml               # Builds, packages, and publishes GitHub Releases on v* tags
│   │   └── stale.yml                 # Clean weekly issue/PR hygiene automation
│   ├── CODEOWNERS                    # Area ownership for workflows, proxy, sync, and docs
│   ├── PULL_REQUEST_TEMPLATE.md      # Pre-merge Desktop/Mobile screenshot & QA checklist
│   ├── dependabot.yml                # Grouped weekly npm & GitHub Actions updates
│   ├── labeler.yml                   # Path matching rules for PR labels
│   └── release.yml                   # Categorized release notes configuration
├── .vscode/
│   ├── extensions.json               # Recommended Tailwind, ESLint, Prettier & Mermaid extensions
│   └── settings.json                 # Shared TypeScript SDK & Tailwind IntelliSense workspace rules
├── docs/
│   ├── apps-script/Code.gs           # Auditable Google Apps Script Web App source
│   ├── assets/
│   │   ├── hardware-matrix.svg       # 7-category V5 hardware & VEX rule visual matrix
│   │   ├── hero-banner.svg           # Obsidian/crimson GitHub README banner
│   │   ├── pit-cheatsheet.svg        # Shortcuts, ID shorthands & status tags reference card
│   │   ├── ui-showcase.svg           # Desktop Command Center + Mobile Pit UI preview
│   │   └── sync-architecture.svg     # 3-stage PWA, Express proxy & Google Sheets diagram
│   ├── README.md                     # Documentation Hub index
│   ├── ARCHITECTURE.md               # Client/server data flow, ID parsing & storage keys
│   ├── COMPETITION_RUNBOOK.md        # Pre-event, pit table & post-tournament checklist
│   ├── ENGINEERING_NOTEBOOK_BRIEF.md # Software design summary for VEX Engineering Notebooks
│   ├── GOOGLE_SHEETS_SETUP.md        # Step-by-step Apps Script & LOGS sync guide
│   └── MOBILE_APPS_GUIDE.md          # Website + Android APK + Apple Xcode native guide
├── android/                          # Native Capacitor Android project (Gradle / APK)
├── ios/                              # Native Capacitor Apple Xcode project (iPhone / iPad)
├── capacitor.config.json             # Unified native Android/iOS wrapper + CapacitorHttp config
├── CITATION.cff                      # GitHub sidebar citation metadata for VEX notebooks
├── Dockerfile                        # Multi-stage Bun production container with healthcheck
├── compose.yaml                      # One-command self-host orchestration on port 3000
├── Makefile                          # Quick dev, test, build, Docker, and QR badge shortcuts
├── .prettierrc.json                  # Unified code formatting config
├── .dockerignore                     # Lean Docker build context exclusions
├── public/
│   ├── brand/                        # Club logos (transparent, solid white & original)
│   ├── qr_badges/                    # Generated QR sticker emblems & ready-to-use QR codes
│   ├── assets/aistudio/              # Base emblem vector/cutout source files
│   └── *.png / favicon.ico           # Root PWA manifest icons & browser favicon
├── scripts/
│   ├── create-qr-badges.mjs          # QR badge & crest image generator script
│   └── verify.ts                     # Unit, SSR, HTTP API, catalog, link-check & SSRF suite
├── src/
│   ├── components/                   # 21 modular React UI views, CategoryIcon, drawers & modals
│   ├── data/                         # 179-part baseline catalog & VEX V5 hardware specs
│   ├── hooks/                        # useOnlineStatus & usePWAInstall hooks
│   ├── services/                     # sheetApi proxy client & Web Audio soundFx
│   ├── App.tsx                       # Root state, holds, backups, shortcuts & responsive shell
│   ├── index.css                     # Tailwind v4 theme, snap rails, animations & print styles
│   ├── main.tsx                      # React 19 entry point
│   └── types.ts                      # Shared types, ID normalizer, sync/age helpers & classifiers
├── .editorconfig                     # Unified UTF-8, LF & 2-space indent rules
├── .gitattributes                    # Cross-platform line-ending & binary asset protection
├── .nvmrc                            # Node.js 22 runtime pin
├── CHANGELOG.md                      # Version release notes (through v1.4.0)
├── CODE_OF_CONDUCT.md                # Club 654 collaboration standards
├── CONTRIBUTING.md                   # Development & style guidelines
├── SECURITY.md                       # Proxy SSRF rules & vulnerability reporting policy
├── SUPPORT.md                        # Pit diagnostics & troubleshooting reference
├── LICENSE                           # MIT License
├── server.ts                         # Express proxy + Vite/static server (port 3000)
└── vite.config.ts                    # Vite 8 + Tailwind v4 + PWA configuration
```

</details>

---

## Frequently Asked Questions

<details>
<summary><strong>Does it work without connecting a Google Sheet?</strong></summary>

Yes. Out of the box, the app loads the complete 179-part starter catalog into local browser storage so teams can test checkouts, print QR bin labels, inspect hardware specs, and track pack lists completely offline—even on the static GitHub Pages preview.

</details>

<details>
<summary><strong>Will syncing overwrite our existing Google Sheet formulas?</strong></summary>

No. All checkouts and returns (`POST /api/action`) append strictly to the `LOGS` sheet via `doPost()`. Formula-driven category tabs (`BRAIN`, `RADIO`, `OPTICAL`, `DISTANCE`, `INERTIAL`, `ROTATIONAL`, `SOLENOIDS`) are read-only (`doGet()`).

</details>

<details>
<summary><strong>How do Competition Holds & Needs Repair flags behave across syncs?</strong></summary>

Admin **Competition Hold (`HOLD`)** locks and **`Needs Repair`** flags are persisted locally alongside live sheet syncs so tournament reserves and broken sensor warnings never disappear when refreshing from the spreadsheet, and both export cleanly inside Admin JSON backups.

</details>

---

## Contributing, Support & Security

- **Support & Troubleshooting**: [`SUPPORT.md`](SUPPORT.md)
- **Contributing**: [`CONTRIBUTING.md`](CONTRIBUTING.md)
- **Code of Conduct**: [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md)
- **Changelog**: [`CHANGELOG.md`](CHANGELOG.md)
- **Security Policy**: [`SECURITY.md`](SECURITY.md)

---

## Credits & License

Built by **Trishanth Yakkala** for **VEX Robotics Team 654**.  
Released under the [MIT License](LICENSE).
