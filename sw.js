/* ترتيل — Service Worker موحّد: تخزين مؤقت (PWA/offline) + إشعارات Firebase.
   تسجيل واحد على نطاق الجذر حتى لا يتعارض مع firebase-messaging-sw.js القديم. */
try{importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');firebase.initializeApp({"apiKey":"AIzaSyDxKFx6oqz2nVPcSS7X6K6VKo9ytHMd3-Q","authDomain":"tarteel-502a6.firebaseapp.com","projectId":"tarteel-502a6","messagingSenderId":"174660719791","appId":"1:174660719791:web:44c8a633fec1049674b05a"});}catch(e){}
try{
  const m=firebase.messaging();
  m.onBackgroundMessage(p=>{
    if(p.notification)return;
    const d=p.data||{};
    self.registration.showNotification(d.title||'ترتيل',{body:d.body||d.text||'',data:d,icon:'/icon-192.png'});
  });
}catch(e){}
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    for(const c of cs){if('focus' in c)return c.focus()}
    return clients.openWindow('/');
  }));
});

const SHELL='tarteel-shell-v5',RUNTIME='tarteel-runtime-v5';
const SHELL_URLS=['/','/index.html','/parent.html','/app.css','/app.js','/manifest.webmanifest','/parent.webmanifest',
  '/icon-192.png','/icon-512.png','/apple-touch-icon.png'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(SHELL).then(c=>c.addAll(SHELL_URLS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(
    ks.filter(k=>k!==SHELL&&k!==RUNTIME).map(k=>caches.delete(k))
  )).then(()=>self.clients.claim()));
});
function isCacheable(url){
  return url.hostname==='verses.quran.foundation'           /* خطوط صفحات المصحف QCF */
      || url.hostname==='api.quran.com'                      /* رموز صفحات المصحف */
      || url.hostname==='api.alquran.cloud'
      || url.hostname==='fonts.googleapis.com'
      || url.hostname==='fonts.gstatic.com';
}
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  /* لا نتدخل في Firebase/Firestore/الإشعارات أو أي API بيانات */
  if(/firestore|firebase|googleapis\.com$/.test(url.hostname)&&!isCacheable(url))return;
  if(url.hostname.endsWith('workers.dev')||url.hostname==='api.telegram.org')return;

  if(url.origin===self.location.origin&&url.pathname==='/parent-manifest.webmanifest'){
    /* بيان تثبيت خاص بكل ولي أمر: يبدأ من صفحة ابنه المنفصلة لا من الموقع */
    const tk=url.searchParams.get('p')||'',fk=url.searchParams.get('k')||'';
    const start='/parent.html'+(tk?'?p='+tk+(fk?'&k='+fk:''):'');
    e.respondWith(Promise.resolve(new Response(JSON.stringify({
      name:'ترتيل — متابعة ابني',short_name:'ترتيل',id:'/parent.html'+(tk?'?p='+tk:''),
      start_url:start,scope:'/',display:'standalone',orientation:'portrait',
      dir:'rtl',lang:'ar',background_color:'#0f4435',theme_color:'#0f5a46',
      icons:[{purpose:'any',sizes:'192x192',src:'/icon-192.png',type:'image/png'},
             {purpose:'any',sizes:'512x512',src:'/icon-512.png',type:'image/png'},
             {purpose:'maskable',sizes:'512x512',src:'/icon-maskable-512.png',type:'image/png'}]
    }),{headers:{'Content-Type':'application/manifest+json'}})));
    return;
  }
  if(req.mode==='navigate'){
    /* الشبكة أولًا للصفحة حتى تصل التحديثات، والنسخة المخزنة عند انقطاع الاتصال */
    const key=url.pathname==='/parent.html'?'/parent.html':'/index.html';
    e.respondWith(fetch(req).then(r=>{
      if(url.pathname==='/'||url.pathname==='/index.html'||url.pathname==='/parent.html'){
        const copy=r.clone();
        caches.open(SHELL).then(c=>c.put(key,copy));
      }
      return r;
    }).catch(()=>caches.match(key,{ignoreSearch:true})));
    return;
  }
  if(url.origin===self.location.origin){
    /* ملفات التطبيق: مخزن أولًا مع تحديث في الخلفية */
    e.respondWith(caches.match(req,{ignoreSearch:true}).then(hit=>{
      const net=fetch(req).then(r=>{
        if(r.ok){const copy=r.clone();caches.open(SHELL).then(c=>c.put(req,copy))}
        return r;
      }).catch(()=>hit);
      return hit||net;
    }));
    return;
  }
  if(isCacheable(url)){
    /* خطوط/صفحات قرآن: مخزن أولًا (ثابتة) — تعمل دون اتصال بعد أول فتح */
    e.respondWith(caches.open(RUNTIME).then(async c=>{
      const hit=await c.match(req);
      if(hit)return hit;
      const r=await fetch(req);
      if(r.ok||r.type==='opaque')c.put(req,r.clone());
      return r;
    }));
  }
});
