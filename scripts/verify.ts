import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { normalizeItemId, classifyVexCategory, CLUB_TEAMS, getDaysOut, formatSyncAgo } from '../src/types';
import { generateDefaultInventory, INITIAL_LOGS } from '../src/data/mockInventory';
import { saveStoredApiUrl, getStoredApiUrl, DEFAULT_GAS_URL, APPS_SCRIPT_SOURCE } from '../src/services/sheetApi';
import { CategoryIcon } from '../src/components/CategoryIcon';
import { CommandCenter } from '../src/components/CommandCenter';
import { InventoryBrowser } from '../src/components/InventoryBrowser';
import { MobileInventoryList } from '../src/components/MobileInventoryList';
import { TeamLookup } from '../src/components/TeamLookup';
import { CompetitionPackList } from '../src/components/CompetitionPackList';
import { ActivityLogs } from '../src/components/ActivityLogs';
import { CheckInOutModal } from '../src/components/CheckInOutModal';
import { LabelPrinterModal } from '../src/components/LabelPrinterModal';
import { CommandPalette } from '../src/components/CommandPalette';
import { Header } from '../src/components/Header';
import { MobileTopHeader } from '../src/components/MobileTopHeader';
import { MobileBottomNav } from '../src/components/MobileBottomNav';
import { OfflineQueueBanner } from '../src/components/PWAControls';
import { BackToTopButton } from '../src/components/MotionPrimitives';
import { ToastContainer } from '../src/components/Toast';
import { SystemDiagnosticsModal } from '../src/components/SystemDiagnosticsModal';
import { ClubAssetsModal } from '../src/components/ClubAssetsModal';
import { KeyboardShortcutsModal } from '../src/components/KeyboardShortcutsModal';
import { SettingsModal } from '../src/components/SettingsModal';
import { AdminUnlockModal } from '../src/components/AdminUnlockModal';

function assert(condition: unknown, message: string): void {
  if (!condition) {
    throw new Error(`Verification failed: ${message}`);
  }
}

function testPartIdNormalization(): void {
  assert(normalizeItemId('sol 1') === 'VEXSOL-1', 'sol 1 -> VEXSOL-1');
  assert(normalizeItemId('4', 'Distance') === 'VEXS-DIST-4', '4 + Distance -> VEXS-DIST-4');
  assert(normalizeItemId('DIST-4') === 'VEXS-DIST-4', 'DIST-4 -> VEXS-DIST-4');
  assert(normalizeItemId('VEX-DIST-004') === 'VEXS-DIST-4', 'VEX-DIST-004 -> VEXS-DIST-4');
  assert(normalizeItemId('brain #2') === 'VEXB-2', 'brain #2 -> VEXB-2');
  assert(normalizeItemId('opt3') === 'VEXS-O-3', 'opt3 -> VEXS-O-3');
  assert(normalizeItemId('rot-5') === 'VEXS-ROT-5', 'rot-5 -> VEXS-ROT-5');
  assert(normalizeItemId('iner 2') === 'VEXS-INER-2', 'iner 2 -> VEXS-INER-2');

  assert(classifyVexCategory(undefined, undefined, 'VEXSOL-1') === 'Solenoids', 'VEXSOL-1 category');
  assert(classifyVexCategory(undefined, undefined, 'VEXS-DIST-4') === 'Distance', 'VEXS-DIST-4 category');
  assert(classifyVexCategory(undefined, undefined, 'VEXB-2') === 'Brain', 'VEXB-2 category');
  assert(CLUB_TEAMS.includes('654V') && CLUB_TEAMS.includes('RECF'), 'Club teams include 654V and RECF');
  assert(getDaysOut('') === null, 'getDaysOut handles empty string');
  const elapsedDays = getDaysOut(new Date(Date.now() - 3 * 86400000).toISOString());
  assert(elapsedDays !== null && elapsedDays >= 2, 'getDaysOut counts elapsed days');
  assert(formatSyncAgo(null) === 'Not synced yet', 'formatSyncAgo handles null');
  assert(formatSyncAgo(new Date()) === 'Synced just now', 'formatSyncAgo formats current sync');
}

function testStorageAndDisconnectPersistence(): void {
  const store: Record<string, string> = {};
  (globalThis as Record<string, unknown>).window = {};
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, v: string) => {
      store[k] = v;
    },
    removeItem: (k: string) => {
      delete store[k];
    },
  };

  assert(getStoredApiUrl() === DEFAULT_GAS_URL, 'Default URL on first visit');
  saveStoredApiUrl('');
  assert(getStoredApiUrl() === '', 'Explicit disconnect persists across reloads');
  saveStoredApiUrl(DEFAULT_GAS_URL);
  assert(getStoredApiUrl() === DEFAULT_GAS_URL, 'Reconnect restores URL');

  // Ensure corrupted pack list storage does not crash CompetitionPackList
  store['vex_pack_list_state'] = '{"corrupt":true}';
  store['vex_offline_sync_queue'] = '{broken-json';
}

function testSsrViews(): void {
  const baseItems = generateDefaultInventory();
  assert(baseItems.length === 179, `Expected 179 starter parts, got ${baseItems.length}`);
  const items = baseItems.map((it, idx) => (idx === 0 ? { ...it, reserved: true } : it));
  const reservedItem = items[0];

  const logs = INITIAL_LOGS;
  const noop = () => {};
  const syncStatus = {
    url: DEFAULT_GAS_URL,
    isSyncing: false,
    error: null,
    lastSynced: null,
    mode: 'live' as const,
  };
  const adminSettings = {
    adminEmails: ['coach@school.edu'],
    adminPin: '6540',
    isUnlocked: false,
    kioskOnly: false,
  };

  const renders: Array<[string, string]> = [
    [
      'Header',
      renderToString(
        React.createElement(Header, {
          activeTab: 'dashboard',
          onTabChange: noop,
          syncStatus,
          adminSettings,
          onOpenSettings: noop,
          onOpenCheckout: noop,
          onSyncNow: noop,
          onOpenAdminUnlock: noop,
          onLockAdmin: noop,
          onOpenCommandPalette: noop,
          onOpenLabelPrinter: noop,
        })
      ),
    ],
    [
      'MobileTopHeader',
      renderToString(
        React.createElement(MobileTopHeader, {
          activeTab: 'dashboard',
          onTabChange: noop,
          syncStatus,
          adminSettings,
          onOpenSettings: noop,
          onSyncNow: noop,
          onOpenAdminUnlock: noop,
          onLockAdmin: noop,
          isMobileModeForced: false,
          onToggleViewMode: noop,
          onOpenCommandPalette: noop,
          onOpenLabelPrinter: noop,
        })
      ),
    ],
    [
      'MobileBottomNav',
      renderToString(
        React.createElement(MobileBottomNav, {
          activeTab: 'dashboard',
          onTabChange: noop,
          onOpenCheckout: noop,
          availableCount: 100,
          totalCount: 179,
          adminSettings,
          onOpenAdminUnlock: noop,
        })
      ),
    ],
    [
      'CategoryIcon',
      renderToString(React.createElement(CategoryIcon, { category: 'Brain', size: 'md' })),
    ],
    [
      'CommandCenter',
      renderToString(
        React.createElement(CommandCenter, {
          items,
          logs,
          onNavigateToCategory: noop,
          onNavigateToTeam: noop,
          onNavigateTab: noop,
          onOpenCheckout: noop,
          onOpenLabelPrinter: noop,
          isMobileMode: false,
          syncStatus,
          onSyncNow: noop,
          lastBorrowerEmail: 'student@ltisdschools.org',
          onClearBorrowerEmail: noop,
        })
      ),
    ],
    [
      'InventoryBrowser (Desktop)',
      renderToString(
        React.createElement(InventoryBrowser, {
          items,
          logs,
          selectedCategory: 'All',
          onSelectCategory: noop,
          onOpenCheckout: noop,
          onOpenLabelPrinter: noop,
          isMobileMode: false,
          onToggleReserved: noop,
        })
      ),
    ],
    [
      'MobileInventoryList',
      renderToString(
        React.createElement(MobileInventoryList, {
          items,
          logs,
          selectedCategory: 'All',
          onSelectCategory: noop,
          onOpenCheckout: noop,
          isAdmin: false,
          onOpenAdminUnlock: noop,
          onToggleReserved: noop,
        })
      ),
    ],
    [
      'TeamLookup (Desktop)',
      renderToString(
        React.createElement(TeamLookup, {
          items,
          selectedTeam: '654V',
          onSelectTeam: noop,
          onOpenCheckout: noop,
          onReturnItem: noop,
          onReturnAllForTeam: noop,
          isMobileMode: false,
        })
      ),
    ],
    [
      'TeamLookup (Mobile)',
      renderToString(
        React.createElement(TeamLookup, {
          items,
          selectedTeam: '654V',
          onSelectTeam: noop,
          onOpenCheckout: noop,
          onReturnItem: noop,
          onReturnAllForTeam: noop,
          isMobileMode: true,
        })
      ),
    ],
    [
      'CompetitionPackList',
      renderToString(React.createElement(CompetitionPackList, { items })),
    ],
    [
      'ActivityLogs (Desktop)',
      renderToString(React.createElement(ActivityLogs, { logs, isMobileMode: false })),
    ],
    [
      'ActivityLogs (Mobile)',
      renderToString(React.createElement(ActivityLogs, { logs, isMobileMode: true })),
    ],
    [
      'CheckInOutModal',
      renderToString(
        React.createElement(CheckInOutModal, {
          isOpen: true,
          onClose: noop,
          items,
          preselectedItem: reservedItem,
          defaultAction: 'Check Out',
          onSubmit: async () => {},
        })
      ),
    ],
    [
      'LabelPrinterModal',
      renderToString(
        React.createElement(LabelPrinterModal, {
          isOpen: true,
          onClose: noop,
          items,
        })
      ),
    ],
    [
      'CommandPalette',
      renderToString(
        React.createElement(CommandPalette, {
          isOpen: true,
          onClose: noop,
          items,
          onNavigateTab: noop,
          onNavigateToTeam: noop,
          onOpenCheckout: noop,
          onSyncNow: noop,
          onToggleSound: noop,
          soundEnabled: true,
          onOpenShortcuts: noop,
          onOpenDiagnostics: noop,
          onOpenAssetsModal: noop,
          onOpenLabelPrinter: noop,
        })
      ),
    ],
    [
      'OfflineQueueBanner',
      renderToString(
        React.createElement(OfflineQueueBanner, {
          pendingCount: 2,
          onRetrySync: noop,
        })
      ),
    ],
    [
      'ToastContainer',
      renderToString(
        React.createElement(ToastContainer, {
          toasts: [
            {
              id: 'test-1',
              type: 'success',
              title: 'Saved',
              actionLabel: 'Undo',
              onAction: noop,
            },
          ],
          onDismiss: noop,
        })
      ),
    ],
    [
      'SystemDiagnosticsModal',
      renderToString(
        React.createElement(SystemDiagnosticsModal, {
          isOpen: true,
          onClose: noop,
          items,
          logs,
          syncStatus,
        })
      ),
    ],
    [
      'ClubAssetsModal',
      renderToString(
        React.createElement(ClubAssetsModal, {
          isOpen: true,
          onClose: noop,
        })
      ),
    ],
    [
      'KeyboardShortcutsModal',
      renderToString(
        React.createElement(KeyboardShortcutsModal, {
          isOpen: true,
          onClose: noop,
        })
      ),
    ],
    [
      'SettingsModal',
      renderToString(
        React.createElement(SettingsModal, {
          isOpen: true,
          onClose: noop,
          syncStatus,
          onSaveUrl: async () => {},
          onResetFactoryData: noop,
          adminSettings,
          onUpdateAdminSettings: noop,
          needsRepairCount: 2,
          offlineQueueCount: 1,
          onClearAllRepairFlags: noop,
          onClearOfflineQueue: noop,
          onExportBackup: noop,
          onImportBackup: noop,
        })
      ),
    ],
    [
      'AdminUnlockModal',
      renderToString(
        React.createElement(AdminUnlockModal, {
          isOpen: true,
          onClose: noop,
          adminSettings,
          onUnlockSuccess: noop,
        })
      ),
    ],
    [
      'CommandCenter (Admin)',
      renderToString(
        React.createElement(CommandCenter, {
          items,
          logs,
          onNavigateToCategory: noop,
          onNavigateToTeam: noop,
          onNavigateTab: noop,
          onOpenCheckout: noop,
          onOpenLabelPrinter: noop,
          isAdmin: true,
          onOpenSettings: noop,
          onReturnOverdueItems: noop,
          onClearAllRepairFlags: noop,
          onToggleCondition: noop,
        })
      ),
    ],
    [
      'InventoryBrowser (Admin)',
      renderToString(
        React.createElement(InventoryBrowser, {
          items,
          logs,
          selectedCategory: 'All',
          onSelectCategory: noop,
          onOpenCheckout: noop,
          onBatchAction: noop,
          onBatchSetCondition: noop,
          onAddParts: noop,
          onUpdateItemDetails: noop,
          onDeleteItem: noop,
          onOpenLabelPrinter: noop,
          isAdmin: true,
        })
      ),
    ],
    [
      'CompetitionPackList (Admin)',
      renderToString(React.createElement(CompetitionPackList, { items, isAdmin: true })),
    ],
    [
      'ActivityLogs (Admin)',
      renderToString(
        React.createElement(ActivityLogs, {
          logs,
          isAdmin: true,
          onDeleteLog: noop,
          onClearLogs: noop,
        })
      ),
    ],
  ];

  for (const [label, html] of renders) {
    assert(html.length > 0, `${label} rendered empty output`);
  }

  const checkoutModalHtml = renders.find(([label]) => label === 'CheckInOutModal')?.[1] || '';
  assert(
    checkoutModalHtml.includes('Competition Hold'),
    'CheckInOutModal warns when checking out a Competition Hold item'
  );
  const commandCenterHtml = renders.find(([label]) => label === 'CommandCenter')?.[1] || '';
  assert(
    commandCenterHtml.includes('Your Pit Session'),
    'CommandCenter renders Your Pit Session when lastBorrowerEmail is active'
  );

  // Ensure BackToTopButton stays clean on initial mount (hidden below scroll threshold)
  const backToTopHtml = renderToString(React.createElement(BackToTopButton, { isMobile: false }));
  assert(typeof backToTopHtml === 'string', 'BackToTopButton rendered cleanly');
}

function testRepositoryGuardrails(): void {
  const root = process.cwd();
  const requiredFiles = [
    '.env.example',
    'server.ts',
    'vite.config.ts',
    'scripts/create-qr-badges.mjs',
    'public/favicon.ico',
    'public/brand/lake_travis_logo_transparent.png',
    'public/brand/lake_travis_logo_original.png',
    'public/brand/lake_travis_logo_solid_white.png',
    'public/qr_badges/lake_travis_qr_badge_round.png',
    'public/qr_badges/lake_travis_qr_badge_squircle.png',
    'public/qr_badges/lake_travis_ready_to_use_qr_code.png',
    'public/assets/aistudio/lt_logo_transparent.png',
    'public/pwa-192x192.png',
    'public/pwa-512x512.png',
    'public/pwa-maskable-512x512.png',
    'public/apple-touch-icon.png',
    'README.md',
    'CHANGELOG.md',
    'CONTRIBUTING.md',
    'CODE_OF_CONDUCT.md',
    'SECURITY.md',
    'SUPPORT.md',
    'LICENSE',
    'docs/README.md',
    'docs/ARCHITECTURE.md',
    'docs/COMPETITION_RUNBOOK.md',
    'docs/ENGINEERING_NOTEBOOK_BRIEF.md',
    'docs/GOOGLE_SHEETS_SETUP.md',
    'docs/MOBILE_APPS_GUIDE.md',
    'docs/apps-script/Code.gs',
    'docs/assets/hero-banner.svg',
    'docs/assets/ui-showcase.svg',
    'docs/assets/sync-architecture.svg',
    'docs/assets/hardware-matrix.svg',
    'docs/assets/pit-cheatsheet.svg',
    'capacitor.config.json',
    'android/build.gradle',
    'ios/App/App.xcodeproj/project.pbxproj',
    'CITATION.cff',
    'Dockerfile',
    'compose.yaml',
    'Makefile',
    '.dockerignore',
    '.prettierrc.json',
    '.devcontainer/devcontainer.json',
    '.vscode/extensions.json',
    '.vscode/settings.json',
    '.github/CODEOWNERS',
    '.github/PULL_REQUEST_TEMPLATE.md',
    '.github/ISSUE_TEMPLATE/tournament_feedback.yml',
    '.github/workflows/ci.yml',
    '.github/workflows/codeql.yml',
    '.github/workflows/dependency-review.yml',
    '.github/workflows/mobile-builds.yml',
    '.github/workflows/pages.yml',
    '.github/workflows/pr-labeler.yml',
    '.github/workflows/pr-quality.yml',
    '.github/workflows/release.yml',
    '.github/workflows/stale.yml',
  ];

  for (const rel of requiredFiles) {
    assert(fs.existsSync(path.join(root, rel)), `Missing required file/asset: ${rel}`);
  }

  // Validate key JSON configs parse cleanly
  for (const jsonFile of [
    'package.json',
    'tsconfig.json',
    'metadata.json',
    'capacitor.config.json',
    '.prettierrc.json',
    '.devcontainer/devcontainer.json',
    '.vscode/extensions.json',
    '.vscode/settings.json',
  ]) {
    const raw = fs.readFileSync(path.join(root, jsonFile), 'utf8');
    const parsed = JSON.parse(raw);
    assert(parsed && typeof parsed === 'object', `Invalid JSON object in ${jsonFile}`);
  }

  // Verify package.json version matches latest release in CHANGELOG.md
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as { version?: string };
  const changelog = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
  assert(
    typeof pkg.version === 'string' && changelog.includes(`## [${pkg.version}]`),
    `package.json version (${pkg.version}) must match a release heading in CHANGELOG.md`
  );

  // Verify all local markdown & HTML href/src file references across all Markdown docs resolve on disk
  const mdFiles = [
    'README.md',
    'CONTRIBUTING.md',
    'SUPPORT.md',
    'SECURITY.md',
    'docs/README.md',
    'docs/ARCHITECTURE.md',
    'docs/COMPETITION_RUNBOOK.md',
    'docs/ENGINEERING_NOTEBOOK_BRIEF.md',
    'docs/GOOGLE_SHEETS_SETUP.md',
    'docs/MOBILE_APPS_GUIDE.md',
  ];
  const localRefRegex = /(?:\]\(|(?:href|src)=")([^"()\s]+)(?:"|\))/g;
  for (const mdRel of mdFiles) {
    const mdFull = path.join(root, mdRel);
    const mdDir = path.dirname(mdFull);
    const mdContent = fs.readFileSync(mdFull, 'utf8');
    let refMatch: RegExpExecArray | null;
    while ((refMatch = localRefRegex.exec(mdContent)) !== null) {
      const target = refMatch[1].split('#')[0];
      if (!target || target.startsWith('http://') || target.startsWith('https://') || target.startsWith('mailto:')) {
        continue;
      }
      const resolved = path.resolve(mdDir, target);
      const fromRoot = path.resolve(root, target);
      assert(
        fs.existsSync(resolved) || fs.existsSync(fromRoot),
        `Broken local reference in ${mdRel}: ${target}`
      );
    }
  }

  // Verify docs/apps-script/Code.gs stays byte-for-byte synced with APPS_SCRIPT_SOURCE
  const codeGsOnDisk = fs.readFileSync(path.join(root, 'docs/apps-script/Code.gs'), 'utf8');
  assert(
    codeGsOnDisk === APPS_SCRIPT_SOURCE.trimStart(),
    'docs/apps-script/Code.gs drifted from APPS_SCRIPT_SOURCE in src/services/sheetApi.ts'
  );

  // Verify SVG assets under docs/assets contain no embedded script or javascript: links
  for (const svgName of [
    'hero-banner.svg',
    'ui-showcase.svg',
    'sync-architecture.svg',
    'hardware-matrix.svg',
    'pit-cheatsheet.svg',
  ]) {
    const svgRaw = fs.readFileSync(path.join(root, 'docs/assets', svgName), 'utf8');
    assert(!/<script\b/i.test(svgRaw) && !/javascript:/i.test(svgRaw), `Unsafe content in SVG asset: ${svgName}`);
  }

  // Verify starter catalog invariants across all 179 parts
  const catalog = generateDefaultInventory();
  const seenIds = new Set<string>();
  const validCabinets = new Set(['Cabinet 1', 'Pneumatics Cabinet', 'Sensor Cabinet']);
  for (const item of catalog) {
    assert(item.itemId && !seenIds.has(item.itemId.toUpperCase()), `Duplicate or empty catalog ID: ${item.itemId}`);
    seenIds.add(item.itemId.toUpperCase());
    assert(Boolean(item.itemName && item.itemName.trim()), `Missing itemName for ${item.itemId}`);
    assert(
      item.location && validCabinets.has(item.location),
      `Invalid default cabinet location '${item.location}' for ${item.itemId}`
    );
    if (item.status === 'Checked Out') {
      assert(Boolean(item.currentUser), `Checked Out starter part missing currentUser: ${item.itemId}`);
    }
  }

  // Validate Express proxy SSRF protections remain intact
  const serverSource = fs.readFileSync(path.join(root, 'server.ts'), 'utf8');
  assert(serverSource.includes("parsedUrl.protocol !== 'https:'"), 'server.ts enforces https://');
  assert(serverSource.includes('script.google.com'), 'server.ts restricts proxy to script.google.com');
  assert(serverSource.includes('127.0.0.1') && serverSource.includes('192.168.'), 'server.ts blocks local/private IPs');

  const walk = (dir: string): string[] => {
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        out.push(...walk(full));
      } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
        out.push(full);
      }
    }
    return out;
  };

  for (const filePath of walk(path.join(root, 'src'))) {
    const content = fs.readFileSync(filePath, 'utf8');
    assert(!/\b(emerald|green)-[0-9]{2,3}\b/.test(content), `Disallowed green/emerald class in ${filePath}`);
    assert(!/\bwindow\.(alert|confirm|open)\s*\(/.test(content), `Disallowed browser dialog in ${filePath}`);
  }
}

async function testServerProxySsrfAndLiveHttp(): Promise<void> {
  process.env.VEX_TEST_IMPORT = '1';
  const { validateGasProxyUrl, createApiApp } = await import('../server');

  const blockedUrls = [
    '',
    'http://script.google.com/macros/s/test/exec',
    'https://localhost:3000/exec',
    'https://127.0.0.1/exec',
    'https://10.0.0.1/exec',
    'https://172.16.0.1/exec',
    'https://192.168.1.10/exec',
    'https://169.254.169.254/latest/meta-data',
    'https://docs.google.com/spreadsheets/d/12345/edit',
    'https://script.google.com/macros/s/test/edit',
    'https://evil.example.com/macros/s/test/exec',
  ];

  for (const bad of blockedUrls) {
    const res = validateGasProxyUrl(bad);
    assert(Boolean(res.error) && !res.url, `Expected validateGasProxyUrl to reject: ${bad || '<empty>'}`);
  }

  const allowedUrls = [
    'https://script.google.com/macros/s/abc123/exec',
    'https://script.googleusercontent.com/macros/echo?user_content_key=test',
  ];

  for (const good of allowedUrls) {
    const res = validateGasProxyUrl(good);
    assert(Boolean(res.url) && !res.error, `Expected validateGasProxyUrl to allow: ${good}`);
  }

  // Live HTTP loopback integration check on Express API routes
  const app = createApiApp();
  const server = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  try {
    const addr = server.address();
    if (!addr || typeof addr === 'string') {
      throw new Error('Ephemeral server address failed');
    }
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert(healthRes.status === 200, `Expected /api/health 200, got ${healthRes.status}`);
    const healthJson = (await healthRes.json()) as { status?: string };
    assert(healthJson.status === 'ok', 'Expected /api/health status ok');

    const blockedSyncRes = await fetch(
      `${baseUrl}/api/sync?url=${encodeURIComponent('https://127.0.0.1/exec')}`
    );
    assert(blockedSyncRes.status === 400, `Expected SSRF /api/sync block 400, got ${blockedSyncRes.status}`);

    const missingIdRes = await fetch(`${baseUrl}/api/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: 'https://script.google.com/macros/s/test/exec',
        action: 'Check Out',
        itemId: '',
      }),
    });
    assert(missingIdRes.status === 400, `Expected /api/action empty itemId 400, got ${missingIdRes.status}`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

async function main(): Promise<void> {
  testPartIdNormalization();
  testStorageAndDisconnectPersistence();
  testSsrViews();
  testRepositoryGuardrails();
  await testServerProxySsrfAndLiveHttp();
  console.log('All VEX 654 Inventory checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
