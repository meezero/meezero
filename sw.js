/* 월넛 픽셀 서재 — 오프라인 캐시 서비스 워커 */
const VERSION = 'walnut-v10';
const SHELL_CACHE = `${VERSION}-shell`;
const RUNTIME_CACHE = `${VERSION}-runtime`;

const SHELL = [
  './',
  './index.html',
  './styles.css',
  './room.js',
  './app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './fonts/Galmuri11.woff2',
  './fonts/Galmuri11-Bold.woff2',
  './fonts/DeltaGlassKR.woff2'
];

/* 앱 코드(HTML·JS·CSS·매니페스트)인지 — 이 파일들은 화면과 함께 최신이어야 한다 */
function isAppCode(url) {
  return url.pathname.endsWith('/') || /\.(html|js|css|webmanifest)$/i.test(url.pathname);
}

/* 앱 코드: 네트워크 우선. 성공하면 셸 캐시를 최신으로 갱신하고,
   네트워크가 없으면 캐시로 연다. → html 만 새 버전, js/css 는 구버전인 엇갈림 방지
   (브라우저 HTTP 캐시가 예전 응답을 돌려주지 않도록 no-cache 로 서버에 다시 확인한다) */
async function networkFirst(req) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const res = await fetch(req, { cache: 'no-cache' });
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  } catch (e) {
    const hit = (await cache.match(req)) || (await cache.match(req, { ignoreSearch: true }));
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const shell = (await caches.match('./index.html')) || (await caches.match('./'));
      if (shell) return shell;
    }
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // ☁️ GitHub API(비공개 Gist 동기화)는 캐시하거나 가로채지 않고 네트워크로 직통
  if (url.hostname === 'api.github.com') return;

  if (req.method !== 'GET') return;

  // 유튜브 썸네일 등 외부 이미지: 캐시 우선 (최대 60개)
  if (url.hostname.endsWith('ytimg.com') || url.hostname.endsWith('youtube.com') || /\.(png|jpe?g|webp|gif)$/i.test(url.pathname)) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        try {
          const res = await fetch(req);
          if (res && (res.ok || res.type === 'opaque')) {
            cache.put(req, res.clone());
            const keys = await cache.keys();
            if (keys.length > 60) cache.delete(keys[0]);
          }
          return res;
        } catch (e) {
          return new Response('', { status: 504 });
        }
      })
    );
    return;
  }

  // 앱 코드(화면 이동·html·js·css·매니페스트): 네트워크 우선 → 캐시 fallback
  if (url.origin === self.location.origin && (req.mode === 'navigate' || isAppCode(url))) {
    event.respondWith(networkFirst(req));
    return;
  }

  // 폰트(.woff2)·아이콘 등 나머지 같은 출처 자산: 캐시 우선 + 백그라운드 갱신
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((hit) => {
        const network = fetch(req).then((res) => {
          if (res && res.ok) caches.open(SHELL_CACHE).then((c) => c.put(req, res.clone()));
          return res;
        }).catch(() => hit);
        return hit || network;
      })
    );
  }
});
