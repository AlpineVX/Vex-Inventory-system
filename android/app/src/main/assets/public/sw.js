/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-43e44e5a'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "1a276725d446763614d699ee37f383c5"
  }, {
    "url": "pwa-512x512.png",
    "revision": "bf15b7a51a5a3f96c6585608fc73367f"
  }, {
    "url": "pwa-192x192.png",
    "revision": "8a19ab8035c2f307fba22bf483a50a0d"
  }, {
    "url": "index.html",
    "revision": "75bdba8da0a606170f81673a9a630860"
  }, {
    "url": "favicon.ico",
    "revision": "f3629681be0b7337ed04735d29452c68"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "49db1ce44db9e32cff27691b02aaff6f"
  }, {
    "url": "qr_badges/qr_badge_white_square.png",
    "revision": "5892b1fc2a8d7ecaa0658d651d9febc6"
  }, {
    "url": "qr_badges/qr_badge_squircle_modern.png",
    "revision": "08644407ec0e57768fcd15832b6ddcfd"
  }, {
    "url": "qr_badges/qr_badge_dark_robotics.png",
    "revision": "14e644e18095d5646d33d1bdbd8f9cc5"
  }, {
    "url": "qr_badges/qr_badge_circular_pro.png",
    "revision": "145ab5b8c0e63b3d4433d413c434d206"
  }, {
    "url": "qr_badges/lake_travis_ready_to_use_qr_code.png",
    "revision": "2203a05506bcbc57575c7c4c967d17ee"
  }, {
    "url": "qr_badges/lake_travis_qr_badge_white_contrast.png",
    "revision": "6279df99b8975b6f1b4e4562ca2884a1"
  }, {
    "url": "qr_badges/lake_travis_qr_badge_squircle.png",
    "revision": "f6af2147c082917f1d70583fdc51be57"
  }, {
    "url": "qr_badges/lake_travis_qr_badge_round.png",
    "revision": "264dd59e2d824a9625173858a9231a18"
  }, {
    "url": "qr_badges/lake_travis_qr_badge_dark_shield.png",
    "revision": "621737ffd7b4aab98d1062ac1ea90b98"
  }, {
    "url": "brand/lake_travis_logo_transparent.png",
    "revision": "99bf301fecd792d66a8bd9c89f385287"
  }, {
    "url": "brand/lake_travis_logo_solid_white.png",
    "revision": "487578800c4856d3fa012787a4facf95"
  }, {
    "url": "brand/lake_travis_logo_original.png",
    "revision": "577096daa68d182140c6a50a6edd8c71"
  }, {
    "url": "assets/index-CnTKP0VY.js",
    "revision": null
  }, {
    "url": "assets/index-BceIIBXt.css",
    "revision": null
  }, {
    "url": "assets/aistudio/lt_logo_transparent.png",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "49db1ce44db9e32cff27691b02aaff6f"
  }, {
    "url": "favicon.ico",
    "revision": "f3629681be0b7337ed04735d29452c68"
  }, {
    "url": "pwa-192x192.png",
    "revision": "8a19ab8035c2f307fba22bf483a50a0d"
  }, {
    "url": "pwa-512x512.png",
    "revision": "bf15b7a51a5a3f96c6585608fc73367f"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "1a276725d446763614d699ee37f383c5"
  }, {
    "url": "assets/aistudio/lt_logo_transparent.png",
    "revision": "99bf301fecd792d66a8bd9c89f385287"
  }, {
    "url": "manifest.webmanifest",
    "revision": "b0f298fa7ea5294f7cd0edb2b1293714"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html"), {
    denylist: [/^\/api\//]
  }));
  workbox.registerRoute(/^\/api\/.*/i, new workbox.NetworkOnly(), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
