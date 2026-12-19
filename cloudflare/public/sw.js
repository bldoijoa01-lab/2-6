// 2-6 알림장 서비스 워커: 푸시 알림 + 인터넷이 끊겼을 때 첫 화면 보여 주기 (데이터는 캐시하지 않음 — 항상 서버에서 최신으로)
var SHELL = 'class26-shell-v2', ASSETS = 'class26-shell-v2';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(Promise.all([
    self.clients.claim(),
    caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('class26-shell-') === 0 && k !== SHELL; }).map(function (k) { return caches.delete(k); })); })
  ]));
});
// 페이지 이동(주소 입력·새로고침)만 처리: 인터넷이 되면 항상 서버 것을 쓰고(+ 사본 갱신), 안 되면 마지막으로 받은 첫 화면을 보여 줌. API·스크립트 요청은 손대지 않음.
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (r.mode !== 'navigate') {   // 정적 파일(글꼴·이미지·CSS·JS): 저장본을 바로 보여 주고 뒤에서 새로 받아 둠 (?v= 가 바뀌면 새 주소라 항상 최신)
    if (u.origin === self.location.origin && /\.(woff2|png|jpg|jpeg|svg|webp|css|js)$/.test(u.pathname) && u.pathname.indexOf('/api/') !== 0 && u.pathname !== '/sw.js') {
      e.respondWith(caches.open(ASSETS).then(function (c) { return c.match(r).then(function (hit) {
        var net = fetch(r).then(function (res) { if (res && res.ok && res.type === 'basic') c.put(r, res.clone()); return res; }).catch(function () { return hit; });
        return hit || net;
      }); }));
    }
    return;
  }
  if (u.origin !== self.location.origin || u.pathname.indexOf('/api/') === 0) return;
  e.respondWith(fetch(r).then(function (res) {
    if (res && res.ok && res.type === 'basic') { var copy = res.clone(); caches.open(SHELL).then(function (c) { c.put('/', copy); }).catch(function () {}); }
    return res;
  }).catch(function () {
    return caches.match('/').then(function (hit) {
      return hit || new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>오프라인</title><body style="font-family:sans-serif;text-align:center;padding:48px 20px"><h2>📡 인터넷에 연결되어 있지 않아요</h2><p>연결되면 다시 시도해 주세요.</p><button onclick="location.reload()" style="font-size:18px;padding:10px 22px">다시 시도</button>', { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } });
    });
  }));
});
self.addEventListener('push', function (e) {
  var m = {};
  try { m = e.data ? e.data.json() : {}; } catch (err) { m = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(m.title || '2학년 6반 알림장', {
    body: m.body || '', tag: m.tag || 'class26', icon: '/icon.png', badge: '/icon.png', lang: 'ko', data: { url: m.url || '/' }
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || '/';
  try { var uu = new URL(url, self.location.origin); url = uu.origin === self.location.origin ? uu.pathname + uu.search + uu.hash : '/'; } catch (err) { url = '/'; }   // 알림에 담긴 주소가 다른 사이트면 무시하고 첫 화면으로 (피싱 방지)
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) { if ('focus' in list[i]) { if (list[i].navigate) list[i].navigate(url); return list[i].focus(); } }
    return self.clients.openWindow(url);
  }));
});
