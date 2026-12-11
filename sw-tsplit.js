var C = 'tsplit-v81'; /* T1211-05 */
/* 首頁快取 key 一律不帶網址參數（?join=、?src= 都對到同一份） */
function homeKey(req){ var u = new URL(req.url); u.search = ''; u.hash = ''; return u.href; }
self.addEventListener('install', function(e){
  /* 換版時先把首頁存進新快取，避免更新後第一次離線開不了 */
  e.waitUntil(caches.open(C).then(function(c){ return c.add(new Request('./', { cache: 'reload' })); }).catch(function(){}).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return caches.open(C).then(function(c){
      return c.keys().then(function(have){
        if(have.length) return;
        /* 新快取還是空的（安裝時沒網路）：先從舊快取搬首頁過來再刪 */
        return Promise.all(ks.filter(function(k){ return k !== C; }).map(function(k){
          return caches.open(k).then(function(o){ return o.keys().then(function(rs){ return Promise.all(rs.map(function(r){ return o.match(r).then(function(m){ return m ? c.put(r, m) : null; }); })); }); });
        }));
      });
    }).then(function(){
      return Promise.all(ks.filter(function(k){ return k !== C; }).map(function(k){ return caches.delete(k); }));
    });
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  if(req.mode === 'navigate' || req.destination === 'document'){
    var key = homeKey(req);
    e.respondWith(fetch(req).then(function(r){
      if(r && r.ok){ var cp = r.clone(); e.waitUntil(caches.open(C).then(function(c){ return c.put(key, cp); })); }
      return r;
    }).catch(function(){ return caches.match(key).then(function(m){ return m || caches.match(req, { ignoreSearch: true }); }); }));
  } else if(req.url.indexOf('gstatic.com') >= 0){
    e.respondWith(caches.match(req).then(function(m){
      return m || fetch(req).then(function(r){
        var cp = r.clone(); e.waitUntil(caches.open(C).then(function(c){ return c.put(req, cp); })); return r;
      });
    }));
  }
});
