# Website + Android APK + Apple iOS (Xcode) Guide

**VEX Robotics Team 654 — Parts Inventory** runs seamlessly from a single codebase as:

1. **A Website** (`npm run dev` / `npm run start` / Docker / GitHub Pages)
2. **An Installable PWA** (Chrome on Android, Safari on iPhone/iPad)
3. **A Downloadable Android App (`.apk` / Google Play)** via Capacitor
4. **A Native Apple iOS / iPadOS App (`Xcode`)** via Capacitor

---

## How Google Sheets Sync Works on Mobile Apps

- **Website**: Calls same-origin `/api/sync` and `/api/action` through Express (`server.ts`).
- **Native Android & iOS Apps**: `capacitor.config.json` enables `CapacitorHttp`, routing `fetch()` calls through native OS networking (`OkHttp` on Android, `URLSession` on iOS) so students can sync directly with Google Apps Script `/exec` URLs with no CORS errors and zero extra server required—or set `VITE_API_BASE_URL` at build time to route through your hosted Express server.

---

## Option A — Apple iPhone / iPad Build (Mac + Xcode)

Because you have a Mac with Xcode installed, you can load the app onto any club iPhone/iPad via USB **for free with a personal Apple ID**, or distribute via TestFlight / App Store ($99/yr Apple Developer account).

```bash
# 1. Install packages and sync the web build into the Xcode project
bun install   # or: npm install --legacy-peer-deps
bun run mobile:ios

# 2. (Only if CocoaPods is used on your Mac) install iOS pods
cd ios/App && pod install && cd ../..

# 3. Open directly in Xcode
npx cap open ios
```

Inside **Xcode**:
1. Select **App** in the left Navigator -> **Signing & Capabilities**.
2. Pick your **Apple ID** under **Team** (and tweak Bundle Identifier if distributing under your personal team, e.g., `org.yourname.vex654`).
3. Plug in an iPhone or pick an iOS Simulator and press **`⌘R` (Run)** to install!

---

## Option B — Downloadable Android `.apk`

### From GitHub Actions (No Android Studio Required)
Every push to `main` (or manual trigger of **Build Android APK & Verify iOS Xcode**) compiles `VEX-654-Inventory-Android-APK` and attaches `app-debug.apk` as a downloadable artifact right on GitHub Actions.

### Build Locally on Mac / Windows / Linux
```bash
bun install   # or: npm install --legacy-peer-deps
bun run mobile:android
cd android && ./gradlew assembleDebug
# APK output: android/app/build/outputs/apk/debug/app-debug.apk
```

To open inside Android Studio or generate a signed Google Play `.aab`:
```bash
npx cap open android
```

---

## Option C — Instant Browser / Home Screen Install (PWA)

Even without installing an `.apk` or Xcode build, anyone opening the website gets full offline support:
- **Android Chrome**: Tap `⋮` -> **Install App**
- **iPhone / iPad Safari**: Tap **Share** -> **Add to Home Screen**
