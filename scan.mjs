// يفحص index.html: أي كتابة إلى Firebase خارج المسارات المشفّرة المعتمدة تُعتبر فشلاً.
import fs from 'fs';
const f=process.argv[2]||'index.html',src=fs.readFileSync(f,'utf8');
const ALLOWED=[
 /collection\('cx'\)\.doc\(c\.id\)\.set\(d\)/,                         // مستند المجمع بعد التشفير
 /doc\('meta\/main'\)\.set\(\{gv:DB\.gv,av:DB\.av\}\)|doc\('meta\/main'\)\.set\(\{(gv|av):DB\.(gv|av)\},\{merge:true\}\)/, // محقّقات كلمات السر فقط
 /collection\('cx'\)\.doc\(id\)\.update\(\{'keys\.g':/,                 // مفتاح المشرف العام
 /collection\('logs'\)\.add\(\{cid,sid,id,enc:/,                        // سجل التسميع المشفّر
 /collection\('out'\)\.add\(\{cid:c\.id,ts:Date\.now\(\),enc:/,         // الصادر المشفّر
 /collection\('out'\)\.doc\(r\)\.update\(\{(sent:1|err:firebase\.firestore\.FieldValue\.delete\(\))\}\)/,
 /collection\('pub'\)\.doc\(s\.tk\)\.set\(\{k:\{\[s\.id\]:v\},c:c\.name/, // صفحة ولي الأمر المشفّرة
 /collection\('days'\)\.doc\(d\)\.set\(\{d,t:firebase\.firestore\.FieldValue\.arrayUnion\(e\)\}/,
 /collection\('pub'\)\.doc\(tk\)\.collection\('tokens'\)\.doc\(t\)\.set\(\{t:Date\.now\(\)\}\)/,
 /collection\('tg'\)\.doc\(String\(g\.chat\.id\)\)\.set\(\{t:Date\.now\(\)\}\)/,
 /doc\('meta\/tg'\)|mr\.set\(\{off:last\}\)/,
 /r\.update\(\{\['k\.'\+i\]:firebase\.firestore\.FieldValue\.delete\(\)\}\)/,
];
const re=/[^;{}\n]*\.(add|set|update)\(/g;let m,bad=0,n=0;
const lines=src.split('\n');
lines.forEach((ln,i)=>{if(!/fs\.|\bref\.|\br\.|\bd\.ref|\bmr\./.test(ln))return;
 for(const mm of ln.matchAll(/(fs\.[^;]*?|\bref\.[^;]*?|\bmr\.|\br\.)(\.(add|set|update)\([^;]{0,160})/g)){const st=mm[0];
  if(/localStorage|Set\(|new Set|Map\(/.test(st))continue;n++;
  if(!ALLOWED.some(a=>a.test(st))){bad++;console.log(`✗ سطر ${i+1}: ${st.slice(0,130)}`)}}});
console.log(bad?`\nفشل: ${bad} كتابة غير معتمدة من أصل ${n}. إن كانت مشفّرة فعلاً أضفها لقائمة ALLOWED، وإلا شفّرها.`:`\nنجح: كل الكتابات (${n}) تمر عبر المسارات المشفّرة.`);
process.exit(bad?1:0);
