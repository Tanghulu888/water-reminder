// 喝水提醒 - Service Worker
const CACHE_NAME = 'water-reminder-v1';

// 需要预缓存的文件列表
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

// install 事件：预缓存核心资源
self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      console.log('[SW] 正在预缓存资源...');
      return cache.addAll(PRECACHE_URLS);
    }).then(function() {
      console.log('[SW] 预缓存完成');
      // 立即激活，不等待旧 SW
      return self.skipWaiting();
    })
  );
});

// activate 事件：清理旧缓存
self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(cacheNames) {
      return Promise.all(
        cacheNames
          .filter(function(name) {
            return name !== CACHE_NAME;
          })
          .map(function(name) {
            console.log('[SW] 清除旧缓存:', name);
            return caches.delete(name);
          })
      );
    }).then(function() {
      // 立即取得所有页面的控制权
      return self.clients.claim();
    })
  );
});

// fetch 事件：缓存优先策略
self.addEventListener('fetch', function(event) {
  // 跳过非 GET 请求
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then(function(cachedResponse) {
      if (cachedResponse) {
        // 有缓存：返回缓存，同时后台更新
        var fetchPromise = fetch(event.request).then(function(networkResponse) {
          if (networkResponse && networkResponse.ok) {
            var responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then(function(cache) {
              cache.put(event.request, responseToCache);
            });
          }
          return networkResponse;
        }).catch(function() {
          // 网络失败，缓存已经返回了，不需要额外处理
        });
        return cachedResponse;
      }
      // 无缓存：走网络
      return fetch(event.request).then(function(networkResponse) {
        if (networkResponse && networkResponse.ok) {
          var responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then(function(cache) {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      });
    })
  );
});
