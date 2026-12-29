const CACHE_NAME = 'cadence-shell-v3';
const APP_SHELL = ['/', '/index.html', '/favicon.svg', '/icon-192.png', '/icon-512.png', '/manifest.webmanifest'];
const isCapacitorOrigin = self.location.origin === 'https://localhost';

self.addEventListener('install', (event) => {
  if (isCapacitorOrigin) {
    event.waitUntil(self.skipWaiting());
    return;
  }

  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  if (isCapacitorOrigin) {
    event.waitUntil(self.registration.unregister());
    return;
  }

  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (isCapacitorOrigin || event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Network-first for HTML navigations so fresh deploys never serve a stale blank shell.
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => caches.match('/index.html').then((r) => r || caches.match('/')))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).catch(() => caches.match('/index.html'));
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const taskId = data.taskId;
  const action = event.action;

  let targetUrl = '/#/';
  if (taskId && action === 'complete') {
    targetUrl = `/#/complete/${encodeURIComponent(taskId)}`;
  } else if (taskId && action === 'reschedule') {
    targetUrl = `/#/reschedule/${encodeURIComponent(taskId)}`;
  } else if (action === 'add') {
    targetUrl = '/#/add';
  } else if (data.url) {
    targetUrl = data.url;
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.focus();
          if (taskId && (action === 'complete' || action === 'reschedule')) {
            client.postMessage({ type: 'NOTIFICATION_ACTION', action, taskId });
          } else {
            client.navigate(targetUrl).catch(() => undefined);
          }
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
