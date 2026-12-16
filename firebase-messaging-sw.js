importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
firebase.initializeApp({"apiKey":"AIzaSyDxKFx6oqz2nVPcSS7X6K6VKo9ytHMd3-Q","authDomain":"tarteel-502a6.firebaseapp.com","projectId":"tarteel-502a6","messagingSenderId":"174660719791","appId":"1:174660719791:web:44c8a633fec1049674b05a"});
const m=firebase.messaging();
m.onBackgroundMessage(p=>{if(p.notification)return;const d=p.data||{};self.registration.showNotification(d.title||'ترتيل',{body:d.body||d.text||'',data:d})});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.length?l[0].focus():clients.openWindow('/')))});
