/* 오늘딱 · 동네 미션 매칭 Service Worker
 * 정적 자산을 미리 캐시하고, 캐시 우선(cache-first)으로 응답한 뒤
 * 캐시에 없으면 네트워크에서 받아옵니다. 앱을 수정해 배포할 때는
 * 아래 CACHE_NAME 의 버전을 올려 주세요 (예: oneulttak-pwa-v5).
 */
const CACHE_NAME = 'oneulttak-pwa-v5';
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './assets/voice_q1.mp3',
  './assets/voice_q2.mp3',
  './assets/voice_q3.mp3',
  './assets/voice_q4.mp3',
  './assets/voice_m1.mp3',
  './assets/voice_m2.mp3'
];
/* 새 버전 설치 중 미리 받을 때는 HTTP 캐시(max-age=600)보다 네트워크를 우선해 최신 파일을 받는다 */
const PRECACHE_REQUESTS = PRECACHE_URLS.map(function (url) {
  return new Request(url, { cache: 'reload' });
});

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(PRECACHE_REQUESTS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(
          keys.filter(function (key) { return key !== CACHE_NAME; })
              .map(function (key) { return caches.delete(key); })
        );
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(function (cached) {
      if (cached) return cached;

      return fetch(request).then(function (response) {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      }).catch(function () {
        if (request.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return Response.error();
      });
    })
  );
});
