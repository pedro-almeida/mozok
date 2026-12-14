/**
 * [PT-BR]: Service Worker versionado do MOZOK v1.2.0+build.13 com cache offline real para GitHub Pages (/mozok/) e servidor local.
 * [EN-GB]: Versioned Service Worker for MOZOK v1.2.0+build.13 providing real offline caching for GitHub Pages (/mozok/) and local server.
 * [AI-CTX]: @llm-context: Precaches core shell, relative ./js modules, LOD0 compressed mesh, and icons; serves navigation/version.json network-first and static assets cache-first within mozok-v1.2.0-build.13.
 *           @llm-invariant: Uses strictly relative ./ paths, only cleans stale mozok-* caches (k !== CACHE_NAME), never caches HTTP 206 partial responses, and skips cross-origin requests.
 */

const CACHE_NAME = 'mozok-v1.2.0-build.13';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './version.json',
  './favicon.ico',
  './css/mozok.css',
  './js/vendor/three.min.js',
  './js/vendor/OrbitControls.js',
  './js/mozok-ontology.js',
  './js/mozok-i18n.js',
  './js/mozok-severity.js',
  './js/mozok-view-state.js',
  './js/mozok-narration.js',
  './js/mozok-electrophysiology.js',
  './js/mozok-mesh-loader.js',
  './js/mozok-fallback-2d.js',
  './js/cns-anatomy-3d.js',
  './js/mozok-app.js',
  './data/brain-mesh-lod0.bin.gz',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k.startsWith('mozok-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

async function matchCachedOrShell(request, isNavigate) {
  const cached = await caches.match(request, { ignoreSearch: true });
  if (cached) return cached;
  if (isNavigate) {
    const scopeIndex = await caches.match(new URL('./index.html', self.registration.scope).href, { ignoreSearch: true });
    if (scopeIndex) return scopeIndex;
    const scopeRoot = await caches.match(new URL('./', self.registration.scope).href, { ignoreSearch: true });
    if (scopeRoot) return scopeRoot;
  }
  return null;
}

async function fetchWithTimeout(request, init, timeoutMs) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('offline');
  }
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    return await fetch(request, ctrl ? { ...init, signal: ctrl.signal } : init);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const scopeUrl = new URL('./', self.registration.scope);
  const isNav =
    event.request.mode === 'navigate' ||
    url.pathname === scopeUrl.pathname ||
    url.pathname.endsWith('/index.html');
  const isVersion = url.pathname.endsWith('/version.json');

  if (isNav || isVersion) {
    event.respondWith(
      fetchWithTimeout(event.request, { cache: 'no-cache' }, 1800)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const hit = await matchCachedOrShell(event.request, isNav);
          return hit || new Response('Offline', { status: 503, statusText: 'Offline' });
        })
    );
    return;
  }

  // Cache-first for immutable/versioned static assets, compressed meshes, lazy JS, i18n JSON, and audio
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetchWithTimeout(event.request, {}, 8000)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const hit = await caches.match(event.request, { ignoreSearch: true });
          return hit || new Response('', { status: 503, statusText: 'Offline' });
        });
    })
  );
});
