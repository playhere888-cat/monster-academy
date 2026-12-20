/* 怪獸學院 離線快取（js/37-offline.js 註冊）
   - 首頁（導覽請求）：先抓網路，4 秒沒回應或斷網就用快取；抓到新的就更新快取。
   - js/css/圖片：網址帶 ?v= 版本，先用快取，沒有才抓；存新版時刪掉同一檔案的舊版本。
   - 只處理本站；其他網站（訪客計數等）不經過這裡。
   改這個檔案的行為時，把 CACHE 換新名字，舊快取會在啟用時清掉。 */
var CACHE="ma-cache-v3";
var ROOT=new URL("./",self.registration.scope).href;

self.addEventListener("install",function(e){
  self.skipWaiting();
  e.waitUntil(precache());
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}));
  }).then(function(){return self.clients.claim()}));
});

function precache(){
  return caches.open(CACHE).then(function(c){
    return fetch(ROOT,{cache:"no-store"}).then(function(r){
      if(!r.ok)return;
      return r.clone().text().then(function(t){
        var urls={},m,re=/(?:src|href)="((?:js|css|img)\/[^"#]+|manifest\.webmanifest)"/g;
        while((m=re.exec(t)))if(m[1].indexOf("01b-question-bank")<0)urls[m[1]]=1; /* 01b 由頁面載入時 runtime 快取，不預抓避免重複下載 */
        return c.put(ROOT,r).then(function(){
          var list=Object.keys(urls),idx=0;
          function worker(){if(idx>=list.length)return Promise.resolve();var u=list[idx++];
            return fetch(u).then(function(x){if(x.ok)return putAsset(c,new Request(new URL(u,ROOT).href),x)}).catch(function(){}).then(worker);}
          return Promise.all([worker(),worker(),worker(),worker(),worker(),worker()]);
        });
      });
    }).catch(function(){});
  });
}
function putAsset(c,req,res){
  var u=new URL(req.url);
  return c.put(req,res).then(function(){
    return c.keys().then(function(ks){
      return Promise.all(ks.filter(function(k){var x=new URL(k.url);return x.pathname===u.pathname&&x.search!==u.search}).map(function(k){return c.delete(k)}));
    });
  });
}

self.addEventListener("fetch",function(e){
  var req=e.request;if(req.method!=="GET")return;
  var u=new URL(req.url);if(u.origin!==self.location.origin)return;
  if(req.mode==="navigate"){e.respondWith(page(req));return}
  if(/\/(js|css|img)\//.test(u.pathname)||/\.webmanifest$/.test(u.pathname))e.respondWith(asset(req));
});

function page(req){
  var u=new URL(req.url),isRoot=(u.pathname===new URL(ROOT).pathname||/\/index\.html$/.test(u.pathname));
  return caches.open(CACHE).then(function(c){
    var net=fetch(req).then(function(r){
      if(r&&r.ok&&isRoot)c.put(ROOT,r.clone());
      return r;
    });
    if(!isRoot)return net.catch(function(){return c.match(ROOT)});
    return new Promise(function(resolve,reject){
      var done=false;
      var timer=setTimeout(function(){c.match(ROOT).then(function(m){if(m&&!done){done=true;resolve(m)}})},4000);
      net.then(function(r){if(!done){done=true;clearTimeout(timer);resolve(r)}})
        .catch(function(){c.match(ROOT).then(function(m){if(done)return;done=true;clearTimeout(timer);if(m)resolve(m);else reject(new Error("offline"))})});
    });
  });
}
function asset(req){
  return caches.open(CACHE).then(function(c){
    return c.match(req).then(function(m){
      if(m)return m;
      return fetch(req).then(function(r){
        if(r&&r.ok&&r.type==="basic")putAsset(c,req,r.clone());
        return r;
      }).catch(function(){
        /* 離線又沒有這個版本：退而求其次用同檔名的任何版本 */
        return c.match(req,{ignoreSearch:true}).then(function(x){if(x)return x;throw new Error("offline")});
      });
    });
  });
}
