/* ترتيل — تحسينات: مصحف المدينة (QCF v2) + PWA + قارئ مصحف مستقل
   لا يغيّر منطق Firebase/الأدوار/البيانات؛ يستبدل فقط عرض صفحة القرآن في التسميع
   بنفس التفاعل (الضغط على آخر آية) ويضيف قارئًا مستقلًا. */
(function(){
'use strict';
var SURAH_PAGE=[1,2,50,77,106,128,151,177,187,208,221,235,249,255,262,267,282,293,305,312,322,331,342,350,359,367,377,385,396,404,411,415,418,428,434,440,446,453,458,467,477,483,489,496,499,502,507,511,515,518,520,523,526,528,531,534,537,542,545,549,551,553,554,556,558,560,562,564,566,568,570,572,574,575,577,578,580,582,583,585,586,587,587,589,590,591,591,592,593,594,595,595,596,596,597,597,598,598,599,599,600,600,601,601,601,602,602,602,603,603,603,604,604,604];
var JUZ_PAGE=[1,22,42,62,82,102,121,142,162,182,201,222,242,262,282,302,322,342,362,382,402,422,442,462,482,502,522,542,562,582];
var MQ={},MFONT={},MZOOM=parseFloat(localStorage.getItem('mzoom')||'1')||1;
var MNIGHT=localStorage.getItem('mnight')==='1';

function ad(n){return String(n).replace(/\d/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d]})}
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

async function pageData(P){
  if(MQ[P])return MQ[P];
  try{var c=JSON.parse(localStorage.getItem('mq_'+P));if(c&&c.v&&c.v.length){MQ[P]=c;return c}}catch(e){}
  var r=await fetch('https://api.quran.com/api/v4/verses/by_page/'+P+'?words=true&word_fields=code_v2,line_number&per_page=50');
  if(!r.ok)throw new Error('HTTP '+r.status);
  var d=await r.json();
  var v=(d.verses||[]).map(function(x){return{k:x.verse_key,j:x.juz_number,
    w:(x.words||[]).map(function(w){return[w.line_number,w.code_v2]})}});
  if(!v.length)throw new Error('empty');
  var o={v:v};MQ[P]=o;
  try{localStorage.setItem('mq_'+P,JSON.stringify(o))}catch(e){}
  return o;
}
async function pageFont(P){
  if(MFONT[P])return MFONT[P];
  var name='QCF_P'+P;
  var f=new FontFace(name,'url(https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/p'+P+'.woff2)');
  MFONT[P]=f.load().then(function(ff){document.fonts.add(ff);return name});
  return MFONT[P];
}
/* بناء HTML صفحة مصحف المدينة: 15 سطرًا كما في المصحف.
   eligible(n,a) اختياري: آيات قابلة للضغط في التسميع، وغيرها باهت. */
async function mushafHTML(P,opts){
  opts=opts||{};
  var data=await pageData(P),font=await pageFont(P);
  var lines={},starts=[],firstSurah=null,juz=data.v[0].j;
  data.v.forEach(function(v){
    var p=v.k.split(':'),n=+p[0]-1,a=+p[1];
    if(firstSurah===null)firstSurah=n;
    if(a===1)starts.push(n);
    v.w.forEach(function(w){
      (lines[w[0]]=lines[w[0]]||[]).push({n:n,a:a,g:w[1]});
    });
  });
  var headQ=starts.slice(),pendingBism=null,html='';
  for(var L=1;L<=15;L++){
    var ws=lines[L];
    if(!ws||!ws.length){
      if(pendingBism!==null){
        html+='<div class="mline center mbism" style="font-family:\'Amiri Quran\',serif">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>';
        pendingBism=null;
      }else if(headQ.length){
        var sn=headQ.shift();
        html+='<div class="msurah">سورة '+esc(SN[sn])+'</div>';
        if(sn!==0&&sn!==8)pendingBism=sn;
      }else{
        html+='<div class="mline" aria-hidden="true">&nbsp;</div>';
      }
      continue;
    }
    var center=(P<=2)||ws.length<=3;
    html+='<div class="mline'+(center?' center':'')+'" style="font-family:\''+font+'\',\'Amiri Quran\',serif">';
    ws.forEach(function(w){
      var pick=opts.eligible?!!opts.eligible(w.n,w.a):false;
      var dim=opts.eligible&&!pick;
      html+='<span class="w'+(pick?' pick':'')+(dim?' dim':'')+'" data-n="'+w.n+'" data-a="'+w.a+'" data-p="'+P+'"'
        +(pick&&opts.q?' onclick="pv2(\''+opts.q+'\',this)" role="button" tabindex="0" aria-label="'+esc(SN[w.n])+' آية '+w.a+'"':'')
        +'>'+esc(w.g)+'</span>';
    });
    html+='</div>';
  }
  var surahName=SN[firstSurah];
  return '<div class="mpage'+(MNIGHT?' night':'')+'" data-page="'+P+'"><div class="mframe">'
    +'<div class="mhead"><span>سورة '+esc(surahName)+'</span><span class="juz">الجزء '+ad(juz)+'</span></div>'
    +'<div class="mlines">'+html+'</div>'
    +'<div class="mfoot">'+ad(P)+'</div>'
    +'</div></div>';
}
function fitMushaf(root){
  (root||document).querySelectorAll('.mpage').forEach(function(pg){
    var lines=pg.querySelectorAll('.mline');
    if(!lines.length)return;
    var size=40*MZOOM,lo=10,hi=size;
    for(var i=0;i<14;i++){
      pg.style.fontSize=size+'px';
      var over=false;
      lines.forEach(function(l){if(l.scrollWidth>l.clientWidth+1)over=true});
      if(over){hi=size;size=(lo+hi)/2}else{lo=size;size=(lo+hi)/2;if(hi-lo<0.6)break}
    }
    pg.style.fontSize=Math.min(lo,40*MZOOM)+'px';
  });
}
var fitT;window.addEventListener('resize',function(){clearTimeout(fitT);fitT=setTimeout(function(){fitMushaf()},120)});
window.mushafHTML=mushafHTML;window.fitMushaf=fitMushaf;

/* ===== استبدال عرض التسميع بصفحة مصحف حقيقية، بنفس منطق الاختيار والحساب ===== */
window.pick=async function(q){
  var b=document.getElementById('ay_'+q);if(!b||b.innerHTML)return;
  var st=SM(q).u;
  if(fin(st)){b.innerHTML='<p class="mu">أتمّ الطالب هذا المنهج</p>';return}
  PK[q]={n:st.s,a:st.a,fin:false,pg:null,wt:{},vi:0};
  b.innerHTML='<div id="mu_'+q+'"></div><p class="mu" id="mi_'+q+'">اضغط على آخر آية سمّعها الطالب</p><p class="mu" id="mr_'+q+'"></p>'
    +'<button type="button" class="o" style="width:100%" id="mb_'+q+'" onclick="more(\''+q+'\')">الوجه التالي ▼</button>';
  await more(q);
};
window.more=async function(q){
  var st=SM(q).u,p=PK[q],box=document.getElementById('mu_'+q),btn=document.getElementById('mb_'+q),d=dirOf(st);
  if(!p||p.fin)return;
  btn.disabled=true;document.getElementById('mi_'+q).textContent='جارٍ التحميل…';
  try{
    var P=p.pg||await pageOf(p.n,p.a);
    var pg=await loadPage(P); /* لحساب أوزان الآيات وعدد الوجوه كما قبل */
    p.wt[P]={};pg.r.forEach(function(v){p.wt[P][v.n+':'+v.a]=v.w});
    var startN=p.n,startA=p.a;
    var eligible=function(n,a){
      if(d>0){
        if(n<startN||n>st.e)return false;
        if(n===startN&&a<startA)return false;
        return true;
      }
      /* اتجاه تنازلي: من موضع البداية نزولًا حتى سورة النهاية */
      if(n>startN||n<st.e)return false;
      if(n===startN&&a<startA)return false;
      return true;
    };
    var anyEligible=pg.r.some(function(v){return eligible(v.n,v.a)});
    if(!anyEligible)throw new Error('لا توجد آيات في هذا الوجه');
    var html;
    try{
      html=await mushafHTML(P,{eligible:eligible,q:q});
    }catch(e){
      /* بديل نصي عند تعذّر خطوط QCF: نفس الآيات قابلة للضغط */
      var vs=pg.r.filter(function(v){return eligible(v.n,v.a)});
      html='<div class="ay"><div class="fc">﴿ وجه '+AD(P)+' ﴾ — مصحف المدينة</div>'
        +vs.map(function(v){return '<span class="w pick" data-n="'+v.n+'" data-a="'+v.a+'" data-p="'+P+'" onclick="pv2(\''+q+'\',this)">'+E(v.t)+' <b>﴿'+AD(v.a)+'﴾</b></span> '}).join('')
        +'</div>';
    }
    box.insertAdjacentHTML('beforeend',html);
    /* ترقيم الآيات القابلة للاختيار بترتيب ظهورها لحساب التحديد */
    var seen={};
    box.querySelectorAll('.w.pick:not([data-vi])').forEach(function(el){
      var key=el.dataset.p+':'+el.dataset.n+':'+el.dataset.a;
      if(!(key in seen))seen[key]=p.vi++;
      el.dataset.vi=seen[key];
    });
    fitMushaf(box);
    document.getElementById('mr_'+q).textContent='المصدر: خطوط مصحف المدينة QCF (مجمع الملك فهد) عبر Quran.com';
    document.getElementById('mi_'+q).textContent='اضغط على آخر آية سمّعها الطالب';
    /* تقدّم المؤشر كما في المنطق الأصلي */
    var vs2=pg.r.filter(function(v){return eligible(v.n,v.a)});
    var last=vs2[vs2.length-1];p.n=last.n;p.a=last.a+1;
    var same=true;
    if(p.a>AC[p.n]){if(p.n===st.e)p.fin=true;else{p.n+=d;p.a=1;same=false}}
    p.pg=p.fin?null:(d>0||same?P+1:null);
    if(p.fin){btn.textContent='نهاية المنهج'}else btn.disabled=false;
  }catch(e){
    document.getElementById('mi_'+q).textContent='تعذر تحميل النص ('+(e.message||'')+')، يمكنك التحديد يدوياً';
    btn.disabled=false;
  }
};
window.pv2=function(q,el){
  var box=document.getElementById('mu_'+q),p=PK[q];
  var k=+el.dataset.vi,by={},counted={};
  box.querySelectorAll('.w.pick').forEach(function(v){
    var sel=+v.dataset.vi<=k;
    v.classList.toggle('sel',sel);
    v.classList.toggle('end',v.dataset.n===el.dataset.n&&v.dataset.a===el.dataset.a&&v.dataset.p===el.dataset.p);
    if(sel){
      var key=v.dataset.p+':'+v.dataset.n+':'+v.dataset.a;
      if(!counted[key]){counted[key]=1;
        var w=(p.wt[v.dataset.p]||{})[v.dataset.n+':'+v.dataset.a]||0;
        by[v.dataset.p]=(by[v.dataset.p]||0)+w;}
    }
  });
  var f=0;for(var P in by)f+=by[P]/(PGT[P]||by[P]);
  f=Math.max(.5,Math.round(f*2)/2);
  var n=+el.dataset.n,a=+el.dataset.a;
  document.getElementById('s_'+q).value=n;
  document.getElementById('a2_'+q).value=a;
  document.getElementById('fc_'+q).value=f;
  document.getElementById('mi_'+q).innerHTML='ينتهي عند: <b>'+SN[n]+' · آية '+a+'</b> (وجه '+AD(el.dataset.p)+') — نحو '+AD(f)+' وجه (يمكنك تعديل العدد)';
};
/* توافق مع أي استدعاء قديم */
window.pv=window.pv2;

/* ===== قارئ مصحف مستقل ===== */
var curPage=Math.min(604,Math.max(1,parseInt(localStorage.getItem('mpage')||'1')||1));
function buildReader(){
  if(document.getElementById('mushaf'))return;
  var d=document.createElement('div');d.id='mushaf';d.hidden=true;
  d.innerHTML='<div class="mwrap">'
    +'<div class="mbar"><button type="button" class="o" id="mClose">✕ إغلاق</button><span class="grow"></span>'
    +'<button type="button" class="o" id="mNight" aria-label="الوضع الليلي للصفحة">🌙</button>'
    +'<button type="button" class="o" id="mZoomOut" aria-label="تصغير">−</button>'
    +'<button type="button" class="o" id="mZoomIn" aria-label="تكبير">+</button></div>'
    +'<div class="mbar"><select id="mSurah" aria-label="السورة"></select>'
    +'<select id="mJuz" aria-label="الجزء"></select>'
    +'<input id="mPageIn" type="number" min="1" max="604" inputmode="numeric" aria-label="رقم الصفحة">'
    +'<button type="button" id="mGo">اذهب</button></div>'
    +'<div id="mBody"><p class="mu" style="text-align:center">جارٍ التحميل…</p></div>'
    +'<div class="mnav"><button type="button" id="mNext">الصفحة التالية ◀</button>'
    +'<button type="button" class="o" id="mPrev">▶ السابقة</button></div>'
    +'<p class="mnote">صفحة مصحف المدينة بخطوط QCF (مجمع الملك فهد) عبر Quran.com — تُحفظ الصفحات المفتوحة للعمل دون اتصال</p>'
    +'</div>';
  document.body.appendChild(d);
  var ss=d.querySelector('#mSurah');
  ss.innerHTML=SN.map(function(n,i){return '<option value="'+i+'">'+(i+1)+'. '+esc(n)+'</option>'}).join('');
  var js=d.querySelector('#mJuz');
  js.innerHTML=JUZ_PAGE.map(function(p,i){return '<option value="'+p+'">الجزء '+(i+1)+'</option>'}).join('');
  d.querySelector('#mClose').onclick=closeReader;
  d.querySelector('#mNext').onclick=function(){showPage(curPage+1)};
  d.querySelector('#mPrev').onclick=function(){showPage(curPage-1)};
  d.querySelector('#mGo').onclick=function(){showPage(+d.querySelector('#mPageIn').value||1)};
  ss.onchange=function(){showPage(SURAH_PAGE[+ss.value])};
  js.onchange=function(){showPage(+js.value)};
  d.querySelector('#mNight').onclick=function(){
    MNIGHT=!MNIGHT;localStorage.setItem('mnight',MNIGHT?'1':'0');
    d.querySelectorAll('.mpage').forEach(function(p){p.classList.toggle('night',MNIGHT)});
  };
  d.querySelector('#mZoomIn').onclick=function(){MZOOM=Math.min(1.6,MZOOM+0.1);localStorage.setItem('mzoom',MZOOM);fitMushaf(d)};
  d.querySelector('#mZoomOut').onclick=function(){MZOOM=Math.max(0.7,MZOOM-0.1);localStorage.setItem('mzoom',MZOOM);fitMushaf(d)};
  var tx=null;
  d.addEventListener('touchstart',function(e){tx=e.touches[0].clientX},{passive:true});
  d.addEventListener('touchend',function(e){
    if(tx===null)return;var dx=e.changedTouches[0].clientX-tx;tx=null;
    if(Math.abs(dx)>60)showPage(curPage+(dx>0?1:-1)); /* سحب لليمين = التالية في RTL */
  },{passive:true});
  document.addEventListener('keydown',function(e){
    if(d.hidden)return;
    if(e.key==='Escape')closeReader();
    if(e.key==='ArrowLeft')showPage(curPage+1);
    if(e.key==='ArrowRight')showPage(curPage-1);
  });
}
async function showPage(P){
  P=Math.min(604,Math.max(1,P|0));curPage=P;
  localStorage.setItem('mpage',P);
  var d=document.getElementById('mushaf'),body=d.querySelector('#mBody');
  d.querySelector('#mPageIn').value=P;
  body.innerHTML='<p class="mu" style="text-align:center">جارٍ تحميل صفحة '+ad(P)+'…</p>';
  try{
    body.innerHTML=await mushafHTML(P);
    fitMushaf(body);
    /* مزامنة قوائم السورة/الجزء تقريبيًا */
    var si=0;SURAH_PAGE.forEach(function(p,i){if(p<=P)si=i});
    d.querySelector('#mSurah').value=si;
    var ji=0;JUZ_PAGE.forEach(function(p,i){if(p<=P)ji=i});
    d.querySelector('#mJuz').selectedIndex=ji;
    /* تجهيز الصفحة التالية في الخلفية */
    if(P<604){pageData(P+1).catch(function(){});pageFont(P+1).catch(function(){})}
  }catch(e){
    body.innerHTML='<div class="card"><h2>تعذر تحميل الصفحة</h2><p class="mu">تأكد من الاتصال ثم أعد المحاولة. الصفحات التي فتحتها سابقًا تعمل دون اتصال.</p></div>';
  }
  d.scrollTop=0;
}
function openReader(){buildReader();var d=document.getElementById('mushaf');d.hidden=false;document.body.style.overflow='hidden';showPage(curPage)}
function closeReader(){var d=document.getElementById('mushaf');if(d)d.hidden=true;document.body.style.overflow=''}
window.openMushaf=openReader;

/* زر المصحف العائم */
var fab=document.createElement('button');
fab.id='fabQ';fab.type='button';fab.title='المصحف';fab.setAttribute('aria-label','فتح المصحف');
fab.textContent='📖';fab.onclick=openReader;
document.body.appendChild(fab);

/* ===== PWA: Service Worker موحّد + تثبيت ===== */
if('serviceWorker' in navigator){
  window.addEventListener('load',function(){
    navigator.serviceWorker.register('/sw.js').catch(function(){});
  });
}
var deferredPrompt=null;
window.addEventListener('beforeinstallprompt',function(e){
  e.preventDefault();deferredPrompt=e;
  if(localStorage.getItem('installDismissed'))return;
  var bar=document.createElement('div');bar.id='installBar';
  bar.innerHTML='<span class="grow">ثبّت «ترتيل» كتطبيق على جهازك للوصول السريع والعمل دون اتصال.</span>'
    +'<button type="button" id="installYes">تثبيت</button>'
    +'<button type="button" class="o" id="installNo">لاحقًا</button>';
  document.body.appendChild(bar);
  bar.querySelector('#installYes').onclick=async function(){
    bar.remove();
    if(deferredPrompt){deferredPrompt.prompt();await deferredPrompt.userChoice.catch(function(){});deferredPrompt=null}
  };
  bar.querySelector('#installNo').onclick=function(){
    bar.remove();localStorage.setItem('installDismissed','1');
  };
});
})();
