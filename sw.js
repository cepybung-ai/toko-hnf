/* ============================================================
   TokoCetak — Service Worker (mode offline / PWA)
   ------------------------------------------------------------
   Aturan singkat:
   - Semua file aplikasi (index.html, script.js, style.css, vendor/*,
     ikon) diambil dari cache versi ini. Jadi versi yang terbuka tetap
     sama sampai pengguna menekan tombol "Perbarui".
   - Saat offline, cache yang dipakai.
   - version.json selalu dari jaringan; aplikasi memakainya untuk
     tahu ada versi baru.
   - Naikkan SW_VERSION setiap rilis. Samakan dengan version.json dan
     APP_VERSION di script.js. Perubahan sw.js membuat browser memasang
     service worker baru dengan cache baru.
   ============================================================ */

const SW_VERSION = '1.4.3';
const CACHE_NAME = 'toko-hnf-' + SW_VERSION;
const CACHE_PREFIX = 'toko-hnf-';

/* Daftar file yang disimpan saat pemasangan service worker */
const PRECACHE_PATHS = [
    './',
    './index.html',
    './style.css',
    './script.js',
    './manifest.webmanifest',
    './icons/favicon-32.png',
    './icons/apple-touch-icon.png',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png',
    './vendor/tailwindcss.js',
    './vendor/alpine.min.js',
    './vendor/chart.umd.min.js',
    './vendor/html5-qrcode.min.js',
    './vendor/fonts/plus-jakarta-sans.css',
    './vendor/fonts/jakarta-1.woff2',
    './vendor/fonts/jakarta-2.woff2',
    './vendor/fonts/jakarta-3.woff2',
    './vendor/fonts/jakarta-4.woff2',
    './vendor/fontawesome/css/all.min.css',
    './vendor/fontawesome/webfonts/fa-brands-400.woff2',
    './vendor/fontawesome/webfonts/fa-regular-400.woff2',
    './vendor/fontawesome/webfonts/fa-solid-900.woff2',
    './vendor/fontawesome/webfonts/fa-v4compatibility.woff2'
];

/* File inti aplikasi (di luar vendor/ dan icons/) */
const SHELL_FILE_PATHS = [
    '',
    'index.html',
    'style.css',
    'script.js',
    'manifest.webmanifest'
];

function scopeUrl(path) {
    return new URL(path, self.registration.scope).href;
}

/* ---------- Pemasangan: simpan semua aset dengan versi terbaru ---------- */
self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);
        await Promise.all(PRECACHE_PATHS.map(async (path) => {
            const url = scopeUrl(path);
            // 'reload' = ambil dari server, jangan pakai cache HTTP browser
            const res = await fetch(new Request(url, { cache: 'reload' }));
            if (!res || !res.ok) {
                throw new Error('Gagal menyimpan ' + path + ' (' + (res ? res.status : 'tanpa respons') + ')');
            }
            await cache.put(url, res.clone());
        }));
    })());
});

/* ---------- Aktivasi: hapus cache versi lama ---------- */
self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(
            keys
                .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
                .map((key) => caches.delete(key))
        );
        await self.clients.claim();
    })());
});

/* ---------- Pesan dari halaman (tombol Perbarui) ---------- */
self.addEventListener('message', (event) => {
    const data = event.data || {};
    if (data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});

/* ---------- Ambil dari cache dulu, jaringan hanya bila belum ada ---------- */
async function cacheFirst(request, cacheKeyUrl) {
    const cache = await caches.open(CACHE_NAME);
    const keyUrl = cacheKeyUrl || request;
    const cached = await cache.match(keyUrl, { ignoreSearch: true });
    if (cached) return cached;

    try {
        const res = await fetch(request);
        if (res && res.ok) {
            cache.put(keyUrl, res.clone()).catch(() => {});
        }
        return res;
    } catch (error) {
        return offlineResponse(request);
    }
}

function offlineResponse(request) {
    if (request && request.mode === 'navigate') {
        return new Response(
            '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>TokoCetak — Offline</title><style>body{font-family:system-ui,sans-serif;background:#f3f5fb;color:#0f172a;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:24px;text-align:center}div{max-width:420px}h1{font-size:20px;margin:0 0 8px}p{color:#475569;font-size:14px;line-height:1.6;margin:0}</style></head><body><div><h1>Aplikasi belum tersimpan untuk offline</h1><p>Buka aplikasi sekali saat ada internet, lalu halaman ini bisa dipakai lagi tanpa internet.</p></div></body></html>',
            { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        );
    }
    return new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

/* ---------- Event fetch ---------- */
self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    const scope = new URL(self.registration.scope);

    // Hanya tangani permintaan ke alamat aplikasi sendiri
    if (url.origin !== self.location.origin) return;
    if (!url.pathname.startsWith(scope.pathname)) return;

    // version.json selalu ke jaringan (dicek oleh halaman untuk banner versi)
    if (url.pathname === new URL('./version.json', scope).pathname) return;

    // Halaman (termasuk alamat dengan ?v=... dan tautan dalam aplikasi)
    if (request.mode === 'navigate') {
        event.respondWith(cacheFirst(request, scopeUrl('./index.html')));
        return;
    }

    const relPath = url.pathname.slice(scope.pathname.length);

    // Aset vendor, ikon, dan file inti aplikasi: selalu dari cache versi ini
    if (relPath.startsWith('vendor/') || relPath.startsWith('icons/') || SHELL_FILE_PATHS.includes(relPath)) {
        event.respondWith(cacheFirst(request));
    }
});
