const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const im=u=>{u=String(u||'');if((/^(\/_blob\/[0-9a-f]+|data:image\/)/.test(u)||/^\/?shop\/[a-z0-9._-]+$/i.test(u)))return u;try{const cfg=window.ASRAR_SUPABASE_CONFIG||{},base=new URL(cfg.url),x=new URL(u);return x.protocol==='https:'&&x.origin===base.origin?x.href:''}catch(e){return''}};
const bgObserver=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{for(const entry of entries){if(!entry.isIntersecting)continue;const el=entry.target,url=el.dataset.bg;if(url){el.style.backgroundImage=`url("${url}")`;el.dataset.bgLoaded='1'}bgObserver.unobserve(el)}},{rootMargin:'180px 0px'}):null;
function observeBackgrounds(root=document){root.querySelectorAll('[data-bg]').forEach(el=>{if(!el.dataset.bg||el.dataset.bgLoaded)return;if(bgObserver)bgObserver.observe(el);else{el.style.backgroundImage=`url("${el.dataset.bg}")`;el.dataset.bgLoaded='1'}})}
const GR=['linear-gradient(160deg,#3a4a3a,#161a16)','linear-gradient(170deg,#3b1d86,#d9822b)','linear-gradient(170deg,#1c2a5a,#6a5aa8)','linear-gradient(170deg,#6a3a14,#e0a040)','linear-gradient(170deg,#0f4a4a,#3aa890)'];
const D={brand:{name:'اسرار ازل',sub:'سرکتاب • رمل • مکاشفه',logo:'',tg:'khatmjaberi'},
banners:[{t:'اسرار ازل\nپرده رازها',p:'در این سرا، سرکتاب و رمل و مکاشفه با هم جمع‌اند. با نیت پاک قدم بگذار.',b:'ورود',img:'',go:'lib'},{t:'کیف پول سکه،\nدسترسی ویژه',p:'با سکه از ابزارهای تخصصی استفاده کنید و کیف پول خود را مدیریت کنید.',b:'خرید سکه',img:'',go:'cafe'},{t:'مودال‌های\nتخصصی',p:'بخش مستقل مودال‌ها و محاسبات اصلی اسرار ازل.',b:'مشاهده مودال‌ها',img:'',go:'istk'},{t:'دعاها و اذکار\nویژه',p:'دعاها و اذکار منتخب را بخوانید و در آرامش همراهشان باشید.',b:'مشاهده دعاها',img:'',go:'comm'}],
quick:[{t:'فروشگاه',s:'دسته‌بندی و جستجو',pg:'lib'},{t:'کیف پول سکه و پیام‌ها',s:'ارتباط با مدیریت',pg:'cafe'},{t:'مودال‌ها',s:'بخش مستقل محاسبات اصلی',pg:'istk'},{t:'دعاها و اذکار ویژه',s:'منتخب برای شما',pg:'comm'}],
secT:'فروشگاه',all:'مشاهده همه',
books:[{"t": "چشم ببر", "a": "۵٬۰۰۰ تومان · محدود", "cat": "محدود", "rate": 4.8, "desc": "چشم زخم ادارات دادگاه برای برد و هیبت و نفوذ \nقدرت در تکلم", "img":""}, {"t": "چشم زخم و رفع حسادت و گشایده عقده", "a": "۳٬۰۰۰ تومان · موجود", "cat": "موجود", "rate": 4.8, "desc": "هیبت \nقدرت \nابطال \nسحر \nو جادو \nچشم زخم", "img":""}, {"t": "خر مهره اصل پاکستان", "a": "۱۵ تومان · اولویت اولین سفارش", "cat": "اولویت اولین سفارش", "rate": 4.8, "desc": "شانس و اقبال", "img":""}, {"t": "دستور رایگان طلسم تخم‌مرغ", "a": "۱۰۱ تومان · جدید", "cat": "جدید", "rate": 4.8, "desc": "زیبایی و دشمنی", "img":""}, {"t": "طلسم رزق و روزی و گشایش کار", "a": "۳٬۰۰۰ تومان · جدید", "cat": "جدید", "rate": 4.8, "desc": "رزق و روزی \nگشایش \nفتوحات \nبرد کردن معاملات \nخرید و فروش", "img":""}, {"t": "طلسم یهودی جلب و محبت مجرب", "a": "۵٬۰۰۰ تومان · محدود", "cat": "محدود", "rate": 4.8, "desc": "جلب مشتری \nجلب مطلوب \nهمسر  دوست شما", "img":""}, {"t": "قفل زبانبند سکاک محبتی برای زوج یا مطلوب شما", "a": "۳٬۳۰۰ تومان · محدود", "cat": "محدود", "rate": 4.8, "desc": "محبتی \nزبانبندی \nتوافقی \nشراکت \nبرد", "img":""}, {"t": "مهره مار افعی قابل تست آفریقایی", "a": "۱۰٬۰۰۰ تومان · ویژه❗محدود", "cat": "ویژه❗محدود", "rate": 5, "desc": "محبتی \nازدواج \nگشایش اقبال \nمعاملات \nزبانبند و غیره", "img":""}, {"t": "مهره موکل دار سلطانی بری مغربی", "a": "۱۲ تومان · محدود", "cat": "محدود", "rate": 4.8, "desc": "جلب \nخیر \nمنفعت \nبرکت", "img":""}, {"t": "مهره های برزمی معروف به مهره برد", "a": "۱۳۰٬۰۰۰ تومان · محدود", "cat": "محدود", "rate": 4.8, "desc": "برد در هر چه در نظر داری لازم باشد و مشکل دار هستی", "img":""}],
acts:{title:'اعمال امروز',dateT:'تاریخ امروز',hOff:'0',zekrT:'ذکر روز و اعمال آن',recT:'پیشنهادات استاد و مدیریت',recB:'پیشنهادهای استاد و مدیریت را از پنل مدیریت وارد کنید.',contT:'ارتباط با ما',contB:'برای ارتباط با ما از راه‌های زیر اقدام کنید.',phone:'09392979200',chT:'مشخصات کانال',tg:'khatmjaberi',site:'dbamag.ir',ig:'khatmjaberi'},
zekrs:[{day:'شنبه',z:'متن ذکر روز را از پنل مدیریت وارد کنید.',tr:'ترجمه ذکر',am:'اعمال این روز'},{day:'یکشنبه',z:'متن ذکر روز را از پنل مدیریت وارد کنید.',tr:'ترجمه ذکر',am:'اعمال این روز'},{day:'دوشنبه',z:'متن ذکر روز را از پنل مدیریت وارد کنید.',tr:'ترجمه ذکر',am:'اعمال این روز'},{day:'سه‌شنبه',z:'متن ذکر روز را از پنل مدیریت وارد کنید.',tr:'ترجمه ذکر',am:'اعمال این روز'},{day:'چهارشنبه',z:'متن ذکر روز را از پنل مدیریت وارد کنید.',tr:'ترجمه ذکر',am:'اعمال این روز'},{day:'پنجشنبه',z:'متن ذکر روز را از پنل مدیریت وارد کنید.',tr:'ترجمه ذکر',am:'اعمال این روز'},{day:'جمعه',z:'متن ذکر روز را از پنل مدیریت وارد کنید.',tr:'ترجمه ذکر',am:'اعمال این روز'}],
notes:[{t:'بنر متحرک و جذاب',p:'با حرکت نور، تغییر خودکار تصاویر و اسلایدر قابل لمس، جذب توجه بدون ایجاد مزاحمت در استفاده از اپ.'},{t:'کارت‌های چرخان',p:'نمایش پیشنهادها با اسلایدر خودکار و امکان کشیدن انگشت برای دیدن کتاب‌های بعدی.'},{t:'تعامل و کشف بیشتر',p:'با لمس کارت‌ها، جزئیات بیشتر نمایش داده می‌شود؛ مثل معرفی کتاب، خلاصه، نقد و امتیاز کاربران.'}],
foot:'اسرار ازل — سرکتاب، رمل و مکاشفه',
welcome:{on:'1',t:'بسم الله الرحمن الرحیم',b:'اسرار ازل را نه تو دانی و نه من\nوین حرف معما نه تو خوانی و نه من\nهست از پسِ پرده گفت‌وگوی من و تو\nچون پرده برافتد نه تو مانی و نه من\n\nنتایج ابزارها بر پایه روش‌های سنتی است و جایگزین توکل، مشورت با عالم دینی و پزشک نیست.\nبا نیت پاک و آرامش از برنامه استفاده کنید.',btn:'موافقم'},
ann:{on:'0',t:'اعلان ویژه',b:'متن اعلان را از پنل مدیریت وارد کنید.',btn:'متوجه شدم'},set:{slide:5,cards:6,logoPos:'l',logoSize:36},
modals:[],
plans:[],
duas:[{t:'دعای ویژه ۱',b:'متن این دعا را از پنل مدیریت وارد کنید.'},{t:'ذکر ویژه ۱',b:'متن این ذکر را از پنل مدیریت وارد کنید.'}],
pages:{prof:{t:'پروفایل',b:'اطلاعات حساب شما در این بخش نمایش داده می‌شود.'}},modalOverrides:{forms:{},ramlQuestions:{},mokashefeHouses:{},asmaDatabase:{},resultTexts:{hamzad:{},marriageSeparation:{}}},rev:4};
function normalizeModalContent(content){
 if(!content||typeof content!=='object'||Array.isArray(content))return content;
 const base=Array.isArray(D.modals)?D.modals:[];
 const saved=Array.isArray(content.modals)?content.modals:[];
 content.modals=base.map((item,index)=>{
  const value=saved[index]&&typeof saved[index]==='object'?saved[index]:{};
  return {...item,t:typeof value.t==='string'&&value.t.trim()?value.t:item.t,s:typeof value.s==='string'?value.s:item.s,b:typeof value.b==='string'?value.b:item.b};
 });
 const defaults=structuredClone(D.modalOverrides||{}),current=content.modalOverrides&&typeof content.modalOverrides==='object'?content.modalOverrides:{};
 const defaultResults=defaults.resultTexts||{},savedResults=current.resultTexts||{};
 content.modalOverrides={
  ...defaults,...current,
  forms:{...(defaults.forms||{}),...(current.forms||{})},
  ramlQuestions:{...(defaults.ramlQuestions||{}),...(current.ramlQuestions||{})},
  mokashefeHouses:{...(defaults.mokashefeHouses||{}),...(current.mokashefeHouses||{})},
  asmaDatabase:{...(defaults.asmaDatabase||{}),...(current.asmaDatabase||{})},
  resultTexts:{...defaultResults,...savedResults,hamzad:{...(defaultResults.hamzad||{}),...(savedResults.hamzad||{})},marriageSeparation:{...(defaultResults.marriageSeparation||{}),...(savedResults.marriageSeparation||{})}}
 };
 return content;
}
let C=structuredClone(D),ART='',bi=0,ci=1,ti=0,bt,cur='home',lq='',lc='';
let sbClient=null;try{const cfg=window.ASRAR_SUPABASE_CONFIG||{};if(cfg.url&&cfg.anonKey&&window.supabase?.createClient)sbClient=window.supabase.createClient(cfg.url,cfg.anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}})}catch(e){console.error('Supabase configuration error',e)}
window.asrarClient=sbClient;
const art0=$('.art');ART=art0?art0.outerHTML:'';if(art0)art0.remove();
const lg0=$('#lg');const lw=document.createElement('span');lw.id='lw';let LG=lg0?lg0.outerHTML:'';if(lg0)lg0.replaceWith(lw);else{const host=document.querySelector('.ttl');if(host)host.appendChild(lw);}
const tr=$('#tr'),dots=$('#dots'),cv=$('#cv');
let mine=[];try{mine=JSON.parse(localStorage.getItem('mine')||'[]')}catch(e){}
const saveMine=()=>{try{localStorage.setItem('mine',JSON.stringify(mine))}catch(e){}};
const cov=(b,i,c='')=>`<div class="cov ${c}" ${im(b.img)?`data-bg="${im(b.img)}"`:''} style="background:${GR[i%5]};background-size:cover">${im(b.img)?'':esc(b.t)}</div>`;
function swipe(el,fn){let x=null;el.addEventListener('pointerdown',e=>x=e.clientX);el.addEventListener('pointerup',e=>{if(x!==null&&Math.abs(e.clientX-x)>40)fn(e.clientX-x);x=null})}
function render(){
 $('#bn1').textContent=C.brand.name;$('#bn2').textContent=C.brand.sub;
 lw.innerHTML=im(C.brand.logo)?`<img class="lgi" src="${im(C.brand.logo)}" alt="">`:LG;
 tr.innerHTML=`<div class="track">${C.banners.map((b,i)=>{const u=im(b.img);return `<div class="slide ${u?'':'s'+i%4}" ${u?`style="background:linear-gradient(270deg,#0a081800,#0a0818e0 75%),url(${u}) center/cover"`:''}><div class="bt"><h2>${esc(b.t).replace(/\n/g,'<br>')}</h2><p>${esc(b.p)}</p><button class="btn" data-go="${esc(b.go||'lib')}"><svg class="i"><use href="#cl"/></svg>${esc(b.b)}</button></div>${u?'':ART}</div>`}).join('')}</div>`;
 dots.innerHTML=C.banners.map(()=>'<i></i>').join('');[...dots.children].forEach((d,j)=>d.onclick=()=>go(j));
 go(Math.min(bi,C.banners.length-1));
 $('#qk').innerHTML=C.quick.map((q,i)=>`<button class="q" data-go="${esc(q.pg)}"><div class="ic"><svg class="i"><use href="#${['book','cup','star','users'][i%4]}"/></svg></div><b>${esc(q.t)}</b><small>${esc(q.s)}</small></button>`).join('');
 $('#st').textContent=C.secT;$('#al').textContent=C.all;
 cv.querySelectorAll('.bk').forEach(e=>e.remove());
 C.books.forEach((b,k)=>{const e=document.createElement('div');e.className='bk';e.style.backgroundImage=GR[k%5];const image=im(b.img);if(image)e.dataset.bg=image;e.innerHTML=`<b class="cap">${esc(b.t)}</b><small>${esc(b.a)}</small>`;e.onclick=()=>ci==k?show('book',k):cc(k);cv.appendChild(e)});
 cc(Math.min(ci,C.books.length-1));
 tt(ti);
 $('#nt').innerHTML=C.notes.map((n,i)=>`<div class="note n${i%3+1}"><h4><svg class="i"><use href="#${['sp','layers','sp'][i%3]}"/></svg>${esc(n.t)}</h4><p>${esc(n.p)}</p></div>`).join('');
 $('#ft').textContent=C.foot;
 const S=C.set||{};$('.ttl').className='ttl '+(S.logoPos||'l');document.documentElement.style.setProperty('--ls',Math.min(80,Math.max(20,parseInt(S.logoSize)||36))+'px');
 const nl=(b,t)=>{b.lastChild.textContent=t};nl(navs[0],'خانه');nl(navs[1],C.quick[0].t);nl(navs[2],C.quick[2].t);nl(navs[3],'ابزارها');nl(navs[4],(C.pages.prof||{}).t||'پروفایل');
 if(cur!='home')show(cur,curArg);
}
function go(k){const n=C.banners.length||1;bi=(k+n)%n;const track=tr.querySelector('.track');if(track)track.style.transform='translate3d('+(-bi*100)+'%,0,0)';[...dots.children].forEach((d,j)=>d.classList.toggle('on',j==bi));clearInterval(bt);if(n>1)bt=setInterval(()=>go(bi+1),((C.set||{}).slide||5)*1000)}
function cc(k){const n=C.books.length;if(!n)return;ci=(k+n)%n;[...cv.querySelectorAll('.bk')].forEach((e,j)=>{let o=j-ci;if(o>n/2)o-=n;if(o<-n/2)o+=n;const a=Math.abs(o);e.style.opacity=a>2?0:a==2?.45:a==1?.8:1;e.style.zIndex=10-a;e.style.pointerEvents=a>2?'none':'auto';e.style.transform='translateX('+(o*78)+'px) scale('+(1.08-a*.2)+') rotateY('+(-o*22)+'deg)';if(a<=1&&e.dataset.bg&&!e.dataset.bgLoaded){e.style.backgroundImage=`url("${e.dataset.bg}")`;e.dataset.bgLoaded='1'}})}
function fmtD(l,o,off=0){try{return new Intl.DateTimeFormat(l,o).format(new Date(Date.now()+off*864e5))}catch(e){return '—'}}
const hd=x=>String(x||'').replace(/[^A-Za-z0-9_.]/g,''),sd=x=>String(x||'').replace(/^https?:\/\//,'').replace(/[^A-Za-z0-9.\-\/]/g,''),ln=x=>esc(x).replace(/\n/g,'<br>');
function tt(k){ti=(k+5)%5;const a=C.acts,z=C.zekrs[(new Date().getDay()+1)%7]||{};let h='';
 if(ti==0)h=`<h5>${esc(a.dateT)}</h5><div class="dl"><span>شمسی</span><b>${fmtD('fa-IR-u-ca-persian',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</b></div><div class="dl"><span>میلادی</span><b>${fmtD('fa-IR-u-ca-gregory',{day:'numeric',month:'long',year:'numeric'})}</b></div><div class="dl"><span>قمری</span><b>${fmtD('fa-IR-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'},parseInt(a.hOff)||0)}</b></div>`;
 else if(ti==1)h=`<h5>${esc(a.zekrT)} <small class="mm">(${esc(z.day)})</small></h5><p><b>${ln(z.z)}</b></p><p><span class="mm">ترجمه:</span> ${ln(z.tr)}</p><p><span class="mm">اعمال:</span> ${ln(z.am)}</p>`;
 else if(ti==2)h=`<h5>${esc(a.recT)}</h5><p>${ln(a.recB)}</p>`;
 else if(ti==3){const p=String(a.phone||'').replace(/[^0-9+]/g,'');h=`<h5>${esc(a.contT)}</h5><p>${ln(a.contB)}</p>${p?`<a href="tel:${p}">📞 ${esc(a.phone)}</a>`:''}<a href="https://t.me/${hd(a.tg)}" target="_blank" rel="noopener">✈️ @${hd(a.tg)}</a>`}
 else h=`<h5>${esc(a.chT)}</h5><a href="https://t.me/${hd(a.tg)}" target="_blank" rel="noopener">✈️ تلگرام: @${hd(a.tg)}</a><a href="https://${sd(a.site)}" target="_blank" rel="noopener">🌐 سایت: ${sd(a.site)}</a><a href="https://instagram.com/${hd(a.ig)}" target="_blank" rel="noopener">📷 اینستاگرام: @${hd(a.ig)}</a>`;
 $('#tx').innerHTML=`<small class="mm">${esc(a.title)} · ${ti+1}/5</small>`+h}
$$('[data-b]').forEach(b=>b.onclick=()=>go(bi-(+b.dataset.b)));$$('[data-c]').forEach(b=>b.onclick=()=>cc(ci+(+b.dataset.c)));$$('[data-t]').forEach(b=>b.onclick=()=>tt(ti+(+b.dataset.t)));
swipe($('.today'),d=>tt(ti+(d>0?-1:1)));swipe(tr,d=>go(bi+(d>0?-1:1)));swipe(cv,d=>cc(ci+(d>0?-1:1)));(function L(){setTimeout(()=>{cc(ci+1);L()},((C.set||{}).cards||6)*1000)})();
const mo=$('#mo');let mq=[],mst=false;
const hs=t=>[...t].reduce((h,c)=>(h*31+c.charCodeAt(0))|0,0);
function startM(){if(mst)return;mst=true;const w=C.welcome,a=C.ann;
 const seen=(st,k)=>{try{return window[st].getItem(k)}catch(e){return null}};
 if(w&&w.on!=='0'&&!seen('sessionStorage','w'))mq.push({x:w,st:'sessionStorage',k:'w'});
 if(a&&a.on==='1'&&!seen('localStorage','a'+hs(a.t+a.b)))mq.push({x:a,st:'localStorage',k:'a'+hs(a.t+a.b)});nextM()}
function nextM(){const m=mq.shift();if(!m){mo.style.display='none';return}
 mo.innerHTML=`<div class="mc"><h3>${esc(m.x.t)}</h3><p>${esc(m.x.b).replace(/\n/g,'<br>')}</p><button class="btn" id="mok">${esc(m.x.btn||'باشه')}</button></div>`;mo.style.display='flex';
 $('#mok').onclick=()=>{try{window[m.st].setItem(m.k,'1')}catch(e){}nextM()}}
$('#fab').onclick=()=>{show('cafe');setTimeout(()=>{const t=$('#mt');if(t)t.focus()},60)};
if(!sbClient)setTimeout(startM,1200);
/* pages */
let curArg=0;const pg=$('#pg');
const navs=$$('nav button');
function setNav(i){navs.forEach((b,j)=>b.classList.toggle('on',j==i&&j!=2))}
function head(t,b='home'){return `<div class="ph"><button class="back" data-go="${b}"><svg class="i"><use href="#cr"/></svg></button><h3>${esc(t)}</h3></div>`}
function grid(l){return l.map(([b,i])=>`<div class="gc" data-bk="${i}">${cov(b,i)}<b>${esc(b.t)}</b><small>${esc(b.a)}</small></div>`).join('')||'<p style="color:var(--mut);font-size:13px">موردی یافت نشد.</p>'}
function libList(){return C.books.map((b,i)=>[b,i]).filter(([b])=>(!lc||(lc=='__mine'?mine.includes(b.t):b.cat==lc))&&(!lq||(b.t+b.a).includes(lq)))}

function modalCover(i){
 const palettes=[['#1a1030','#c6a15b','#f3e6c4'],['#10243a','#d4af37','#e8f1ff'],['#2a1420','#e0b15a','#ffe8d2'],['#0e2420','#c9a227','#e7fff4'],['#241808','#e6c27a','#fff6e4']];
 const [bg,gold,ink]=palettes[i%palettes.length];
 const glyphs=['✦','☽','☀','❀','⌘','✡','✺','✪','✶','❁','⚙','☰','✶','✦','☽','✡','✪','⌘','❀','✺','⚙','☰','✶','❁','✦'];
 const g=(window.ASRAR_MODAL_ICONS&&window.ASRAR_MODAL_ICONS[i])||glyphs[i%glyphs.length];
 const n=String(i+1).padStart(2,'0');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="${bg}"/><circle cx="250" cy="36" r="48" fill="${gold}" opacity="0.18"/><circle cx="40" cy="150" r="36" fill="${gold}" opacity="0.12"/><text x="28" y="78" fill="${gold}" font-size="42" font-family="Tahoma,sans-serif">${g}</text><text x="28" y="128" fill="${ink}" font-size="22" font-family="Tahoma,sans-serif">${n}</text></svg>`;
 return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
}
function show(p,a=0){cur=p;curArg=a;if(p=='home'){pg.style.display='none';setNav(0);return}
 pg.style.display='block';pg.scrollTop=0;let h='';
 if(p=='lib'){const cats=[...new Set(C.books.map(b=>b.cat).filter(Boolean))];setNav(1);
  h=head(C.quick[0].t)+`<input class="in" id="sq" placeholder="جستجوی نام کتاب یا نویسنده" value="${esc(lq)}"><div class="chips"><button class="chip ${lc?'':'on'}" data-cat="">همه</button>${cats.map(c=>`<button class="chip ${lc==c?'on':''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}<button class="chip ${lc=='__mine'?'on':''}" data-cat="__mine">★ کتاب‌های من</button></div><div class="grid" id="gr">${grid(libList())}</div>`}
 else if(p=='book'){const b=C.books[a];if(!b){return show('lib')}const sv=mine.includes(b.t);
  h=head('معرفی کتاب','lib')+`<div class="dt">${cov(b,a)}<h2>${esc(b.t)}</h2><div class="m">${esc(b.a)} · ${esc(b.cat)} · ★ ${esc(b.rate)}</div><p>${esc(b.desc)}</p><div style="text-align:center;margin-top:14px"><button class="btn" data-mine="${esc(b.t)}">${sv?'حذف از کتاب‌های من':'افزودن به کتاب‌های من'}</button></div></div>`}
 else if(p=='cafe'){setNav(-1);h=head('کیف پول سکه')+'<div class="box"><b>کیف پول سکه</b><p class="mm">خرید بسته‌های سکه، مشاهده تراکنش‌ها و ارتباط با مدیریت</p><button class="btn" data-go="cafe">ورود به کیف پول</button></div>'}else if(p=='istk'){setNav(2);h=head(C.quick[2].t)+`<div class="grid">${C.modals.map((m,i)=>`<div class="gc" data-md="${i}"><div class="cov" style="height:110px;background:${GR[i%5]};overflow:hidden"><img alt="" src="${modalCover(i)}" style="width:100%;height:100%;object-fit:cover;display:block"></div><b>${esc(m.t)}</b><small>${esc(m.s)}</small></div>`).join('')}</div>`}
 else if(p=='modal'){setNav(2);const m=C.modals[a]||{t:'',b:''};const mids=window.ASRAR_MODAL_MIDS||[];const logo=im(C.brand.logo)?`<img class="modal-logo-img" src="${im(C.brand.logo)}" alt="لوگو">`:($('#lg')?$('#lg').outerHTML.replace('id="lg"','class="modal-logo-svg"'):'<span class="modal-logo-fallback">✦</span>');h=head('مودال‌ها','istk')+`<section class="modal-panel"><div class="modal-brand">${logo}</div><img alt="" src="${modalCover(a)}" style="width:100%;height:92px;object-fit:cover;border-radius:14px;margin:8px 0 4px;display:block"><h2 class="modal-title">${esc(m.t)}</h2><section class="toolform" id="${mids[a]||('modalTool'+a)}">${applyModalFormOverrides(a,(window.ASRAR_MODAL_HTML&&window.ASRAR_MODAL_HTML[a])||'')}</section><details class="modal-guide"><summary>راهنمای استفاده از این پنجره</summary><div class="txt">${esc(m.b||'راهنمایی برای این بخش ثبت نشده است.').split('\n').map(l=>`<p>${l}</p>`).join('')}</div></details></section>`}
 else if(p=='tools'){setNav(3);h=head('ابزارها')+'<div class="box"><b>کیف پول سکه و پیام‌ها</b><p class="mm">مدیریت موجودی سکه، مشاهده تراکنش‌ها و ارتباط مستقیم با مدیریت.</p><button class="btn" data-go="cafe">ورود به کیف پول و پیام‌ها</button></div><div class="box"><b>دعاها و اذکار</b><p class="mm">دسترسی به دعاها، ذکر روز و مطالب معنوی برنامه.</p><button class="btn" data-go="comm">مشاهده دعاها و اذکار</button></div><div class="box"><b>قوانین و مقررات</b><p class="mm">هزینه سکه، سفارش، پشتیبانی و حدود استفاده از نتایج.</p><button class="btn" data-go="rules">مشاهده قوانین</button></div><p class="mm">مودال‌های اصلی در بخش مستقل خودشان باقی می‌مانند و در این صفحه نمایش داده نمی‌شوند.</p>'}
  else if(p=='comm'){setNav(-1);h=head(C.quick[3].t)+C.duas.map(d=>`<details class="box"><summary class="sm">${esc(d.t)}</summary><div class="txt" style="margin-top:8px">${esc(d.b).split('\n').map(l=>`<p>${l}</p>`).join('')}</div></details>`).join('')}
 else if(p=='mine'){setNav(3);h=head('کتاب‌های من')+`<div class="grid">${grid(C.books.map((b,i)=>[b,i]).filter(([b])=>mine.includes(b.t)))}</div>`}
 else{const x=C.pages[p]||{t:'',b:''};if(p=='prof')setNav(4);h=head(x.t)+`<div class="txt">${esc(x.b).split('\n').map(l=>`<p>${l}</p>`).join('')}</div>`}
 pg.innerHTML=h;observeBackgrounds(pg);if(p==='modal'){const actionCosts={calculateSabab:'modal_0',calculateMarriageSeparation:'modal_1',calculateEzdevaj:'modal_2',calculateMarriageAge:'modal_3',calculateSotareChini:'modal_4',calculateMohabbat:'modal_5',calculateRastegoo:'modal_6',calculateBimari:'modal_7',calculateBimari12:'modal_8',calculateBehbood:'modal_9',calculateSherkat:'modal_10',calculateDost:'modal_11',calculateGhaeb:'modal_12',calculateBaht:'modal_13',calculateSetare:'modal_14',calculateAbjadCalc:'modal_15',calculateMath:'modal_16',calculateAdvancedMath:'modal_17',calculateHayran:'modal_18',calculateRaml:'modal_19',calculateHamzad:'modal_20',calculateMokashefe:'modal_21',calculateMokel:'modal_22',calculateAsmani:'modal_23',generateTalismanPart1:'modal_24',generateTalismanPart2:'modal_24',displayMokelRequest:'request_display'};pg.querySelectorAll('.toolform .calculate-btn[onclick]').forEach(btn=>{const handler=(btn.getAttribute('onclick')||'').trim().split('(')[0],key=actionCosts[handler];if(key)btn.dataset.coinAction=key;else{btn.dataset.coinAction='modal_unmapped';btn.disabled=true;btn.title='تعرفه مستقل برای این عملیات تعریف نشده است.'}})}if(p==='modal'&&window.ASRAR_MODAL_MIDS?.[a]==='ramlModal'&&typeof window.populateRamlQuestions==='function')window.populateRamlQuestions();if(p==='modal'&&document.getElementById('hayranName')){selectedType='adult';selectedGender='male'}const sq=$('#sq');if(sq)sq.oninput=()=>{lq=sq.value.trim();$('#gr').innerHTML=grid(libList())}}
document.addEventListener('click',e=>{const t=e.target.closest('[data-go],[data-bk],[data-cat],[data-mine],[data-md],#ms');if(!t)return;
 if(t.id=='ms'){sendMsg();return}
 if(t.dataset.md!==undefined){show('modal',+t.dataset.md);return}
 if(t.dataset.go)show(t.dataset.go);else if(t.dataset.bk)show('book',+t.dataset.bk);
 else if(t.dataset.cat!==undefined){lc=t.dataset.cat;show('lib')}
 else{const k=t.dataset.mine;mine=mine.includes(k)?mine.filter(x=>x!=k):[...mine,k];saveMine();show('book',curArg)}});
const hdrSearch=$('#hdrSearch');if(hdrSearch)hdrSearch.addEventListener('click',()=>{show('lib');setTimeout(()=>$('#sq')?.focus(),80)});const hdrBell=$('#hdrBell');if(hdrBell)hdrBell.addEventListener('click',()=>{if(window.ASRARPlatform?.state?.user){window.ASRARPlatform.open('notifications');return}const n=C.ann||{};mo.innerHTML='<div class="mc" role="dialog" aria-modal="true" aria-labelledby="hdrNoticeTitle"><h3 id="hdrNoticeTitle">'+esc(n.t||'اعلان‌ها')+'</h3><p>'+esc(n.b||'در حال حاضر اعلان تازه‌ای وجود ندارد.').replace(/\\n/g,'<br>')+'</p><button class="btn" id="hdrNoticeClose">'+esc(n.btn||'بستن')+'</button></div>';mo.style.display='flex';$('#hdrNoticeClose')?.addEventListener('click',()=>{mo.style.display='none'})});
['home','lib','istk','tools','prof'].forEach((g,i)=>navs[i].dataset.go=g);
async function sendMsg(){const m=$('#mt'),o=$('#mst'),x=m.value.trim();if(!x)return;const u='https://t.me/'+encodeURIComponent((C.brand.tg||'khatmjaberi').replace('@',''))+'?text='+encodeURIComponent(x.slice(0,1000));try{await navigator.clipboard.writeText(x)}catch(e){}window.open(u,'_blank','noopener');o.textContent='تلگرام باز می‌شود؛ متن پیام کپی هم شد.'}
/* admin */
let A,tab=0;const adm=$('#adm'),ap=$('#ap');
const getP=(o,p)=>p.split('.').reduce((x,k)=>x?.[k],o);
const setP=(o,p,v)=>{const ks=p.split('.');const l=ks.pop();ks.reduce((x,k)=>x[k],o)[l]=v};
const F=(p,l,k='')=>{const v=getP(A,p)??'';return k=='a'?`<label class="af">${l}<textarea data-p="${p}">${esc(v)}</textarea></label>`:k=='s'?`<label class="af">${l}<select data-p="${p}">${[['lib','فروشگاه'],['cafe','کیف پول سکه و پیام‌ها'],['istk','مودال‌ها'],['comm','دعاها و اذکار']].map(([a,b])=>`<option value="${a}" ${v==a?'selected':''}>${b}</option>`).join('')}</select></label>`:k=='o'?`<label class="af">${l}<select data-p="${p}"><option value="1" ${v!='0'&&v!==false?'selected':''}>فعال</option><option value="0" ${v=='0'||v===false?'selected':''}>غیرفعال</option></select></label>`:k=='p'?`<label class="af">${l}<select data-p="${p}">${[['l','لوگو سمت چپ عنوان (پیش‌فرض)'],['r','لوگو سمت راست عنوان'],['top','لوگو بالای عنوان']].map(([a,b])=>`<option value="${a}" ${v==a?'selected':''}>${b}</option>`).join('')}</select></label>`:k=='i'?`<div class="af">${l}<br>${im(v)?`<img class="thm" src="${im(v)}" loading="lazy" decoding="async">`:''}<button class="ab g" data-up="${p}">انتخاب از گالری</button>${v?`<button class="ab r" data-clr="${p}">حذف تصویر</button>`:''}</div>`:`<label class="af">${l}<input data-p="${p}" value="${esc(v)}"></label>`};
const L=(key,fields,tpl,del=1)=>A[key].map((x,i)=>`<div class="box">${fields.map(([f,l,k])=>F(key+'.'+i+'.'+f,l,k)).join('')}${del?`<button class="ab r" data-del="${key}.${i}">حذف</button>`:''}</div>`).join('')+(tpl?`<button class="ab" data-add="${key}">+ افزودن</button>`:'');
const TABS=['عمومی','بنرها','دسترسی‌ها','فروشگاه (کتاب‌ها)','اعمال امروز','توضیحات','بسته‌های سکه','مودال‌ها','دعاها و اذکار','پروفایل','تنظیمات','پنجره‌ها'];function tabHtml(){switch(tab){
 case 0:return `<div class="box">${F('brand.name','نام برند')}${F('brand.sub','زیرعنوان')}${F('brand.logo','لوگو','i')}${F('secT','عنوان بخش پیشنهادها')}${F('all','متن «مشاهده همه»')}${F('todayT','عنوان کتاب امروز')}${F('foot','متن پایین صفحه')}</div>`;
 case 1:return L('banners',[['t','عنوان (با Enter خط جدید)','a'],['p','توضیح','a'],['b','متن دکمه'],['go','مقصد دکمه','s'],['img','تصویر پس‌زمینه','i']],1);
 case 2:return L('quick',[['t','عنوان'],['s','زیرعنوان']],0,0);
 case 3:return L('books',[['t','نام کتاب'],['a','نویسنده'],['cat','دسته‌بندی'],['rate','امتیاز'],['desc','توضیحات','a'],['img','تصویر جلد','i']],1);
 case 4:return `<div class="box" style="border-color:#4a3a9a"><b style="color:var(--gold)">کارت «اعمال امروز»</b><p class="mm" style="margin-top:6px;line-height:1.9">این کارت نمایشی است و محتوای آن فقط از همین پنل پر می‌شود؛ کاربر نهایی هیچ فیلد ورودی یا دکمه ویرایشی در اسلایدها نمی‌بیند.</p></div>`
 +`<div class="box"><b class="mm">اسلاید ۱ — تاریخ امروز <span style="color:var(--gold2)">· فقط مدیریت</span></b>${F('acts.title','عنوان کارت')}${F('acts.dateT','عنوان اسلاید تاریخ')}${F('acts.hOff','تنظیم تاریخ قمری (از ۲- تا ۲ روز)')}</div>`
 +`<div class="box"><b class="mm">اسلاید ۲ — ذکر روز <span style="color:var(--gold2)">· فقط مدیریت</span></b>${F('acts.zekrT','عنوان اسلاید ذکر روز')}</div>`
 +`<div class="box"><b class="mm">اسلاید ۳ — پیشنهادات <span style="color:var(--gold2)">· فقط مدیریت</span></b>${F('acts.recT','عنوان پیشنهادات')}${F('acts.recB','متن پیشنهادات استاد و مدیریت','a')}</div>`
 +`<div class="box"><b class="mm">اسلاید ۴ — ارتباط با استاد <span style="color:#7ee0a0">· قابل تعامل برای کاربر</span></b>${F('acts.contT','عنوان ارتباط با ما')}${F('acts.contB','متن','a')}${F('acts.phone','شماره تماس')}</div>`
 +`<div class="box"><b class="mm">اسلاید ۵ — مشخصات کانال <span style="color:var(--gold2)">· فقط مدیریت</span></b>${F('acts.chT','عنوان مشخصات کانال')}${F('acts.tg','آیدی تلگرام (بدون @)')}${F('acts.site','آدرس سایت')}${F('acts.ig','آیدی اینستاگرام (بدون @)')}</div>`
 +`<h4 class="sh">ذکر روزانه (شنبه تا جمعه) <span class="mm" style="font-weight:400">· فقط مدیریت</span></h4>`
 +L('zekrs',[['day','روز'],['z','ذکر','a'],['tr','ترجمه','a'],['am','اعمال','a']],0,0);
 case 5:return L('notes',[['t','عنوان'],['p','متن','a']],0,0);
 case 6:return `<div class="box"><b>سیستم سکه فعال است</b><p class="mm">مدیریت بسته‌های سکه، درخواست‌های خرید و موجودی کاربران از کنترل پنل مالی انجام می‌شود. مدیریت بسته‌ها و تراکنش‌ها از پنل مالی انجام می‌شود.</p></div>`;
 case 7:return L('modals',[['t','عنوان'],['s','زیرعنوان'],['b','متن / توضیحات','a']],0,0);
 case 8:return L('duas',[['t','عنوان'],['b','متن دعا یا ذکر','a']],1);
 case 10:return `<div class="box">${F('set.slide','فاصله تعویض خودکار بنر (ثانیه)')}${F('set.cards','فاصله تعویض خودکار کارت‌ها (ثانیه)')}${F('set.logoPos','مکان لوگو در هدر','p')}${F('set.logoSize','اندازه لوگو (۲۰ تا ۸۰ پیکسل)')}${F('brand.tg','آیدی تلگرام مدیر برای دریافت پیام‌ها (بدون @)')}<p class="mm">ورود مدیریت فقط از مسیر امن تلگرام انجام می‌شود؛ رمز ثابت مدیریتی در این بخش تعریف نمی‌شود.</p></div><div class="box"><button class="ab g" data-act="exp">خروجی JSON</button><button class="ab g" data-act="imp">وارد کردن JSON</button><button class="ab r" data-act="rst">بازگشت به پیش‌فرض</button></div>`;
 case 11:return `<div class="box"><b>پنجره خوش‌آمدگویی (هر نشست یک بار)</b>${F('welcome.on','وضعیت','o')}${F('welcome.t','عنوان')}${F('welcome.b','متن','a')}${F('welcome.btn','متن دکمه')}</div><div class="box"><b>پنجره اعلان (برای هر متن جدید یک بار)</b>${F('ann.on','وضعیت','o')}${F('ann.t','عنوان')}${F('ann.b','متن','a')}${F('ann.btn','متن دکمه')}</div>`;
 default:return Object.keys(A.pages).map(k=>`<div class="box">${F('pages.'+k+'.t','عنوان صفحه')}${F('pages.'+k+'.b','متن صفحه','a')}</div>`).join('')}}
function admR(msg=''){ap.innerHTML=`<h2>پنل مدیریت<button class="ab g" id="xc">✕</button></h2><div class="tabs">${TABS.map((t,i)=>`<button class="chip ${i==tab?'on':''}" data-tab="${i}">${t}</button>`).join('')}</div>${tabHtml()}<div class="sv"><button class="ab" id="sv">ذخیره و انتشار</button><span id="sm" style="font-size:12px;color:var(--mut)">${msg}</span></div>`}
const NEW={banners:{t:'عنوان',p:'توضیح',b:'مشاهده',img:'',go:'lib'},books:{t:'کتاب جدید',a:'',cat:'',rate:4,desc:'',img:''},today:{q:'',a:''},duas:{t:'دعای جدید',b:''}};
ap.addEventListener('input',e=>{const p=e.target.dataset.p;if(p)setP(A,p,e.target.value)});
ap.addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;
 if(t.id=='xc'){adm.style.display='none';return}
 if(d.tab!==undefined){tab=+d.tab;admR()}
 else if(d.act=='exp'){const j=JSON.stringify(A,null,1),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([j],{type:'application/json'}));a.download='cafe-content.json';a.click();URL.revokeObjectURL(a.href)}
 else if(d.act=='imp'){const f=document.createElement('input');f.type='file';f.accept='.json';f.onchange=async()=>{try{A={...structuredClone(D),...JSON.parse(await f.files[0].text())};admR('وارد شد؛ برای انتشار ذخیره کنید')}catch(x){$('#sm').textContent='فایل نامعتبر'}};f.click()}
 else if(d.act=='rst'){if(t.dataset.sure){A=structuredClone(D);admR('به پیش‌فرض برگشت؛ برای اعمال ذخیره کنید')}else{t.dataset.sure=1;t.textContent='مطمئنید؟ دوباره بزنید'}}
 else if(d.add){A[d.add].push({...NEW[d.add]});admR()}
 else if(d.del){const[k,i]=d.del.split('.');A[k].splice(+i,1);admR()}
 else if(d.clr){setP(A,d.clr,'');admR()}
 else if(d.up){if(!sbClient){$('#sm').textContent='اتصال آنلاین برای آپلود در دسترس نیست';return}
  const f=document.createElement('input');f.type='file';f.accept='image/jpeg,image/png,image/webp';f.onchange=async()=>{try{const file=f.files[0];if(!file)return;const types={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};if(!types[file.type]||file.size<1||file.size>5242880)throw new Error('تصویر باید JPG، PNG یا WEBP و حداکثر ۵ مگابایت باشد.');const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer()),valid=(file.type==='image/jpeg'&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)||(file.type==='image/png'&&bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71)||(file.type==='image/webp'&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP');if(!valid)throw new Error('محتوای واقعی فایل با نوع تصویر اعلام‌شده سازگار نیست.');$('#sm').textContent='در حال آپلود…';const cfg=window.ASRAR_SUPABASE_CONFIG||{},safeName=String(file.name||'image').replace(/\.[^.]+$/,'').toLowerCase().replace(/[^a-z0-9._-]+/g,'-').slice(-60)+'.'+types[file.type],path='library/'+Date.now()+'-'+safeName,bucket=cfg.storageBucket||'asrar-assets';const {data,error}=await sbClient.storage.from(bucket).upload(path,file,{upsert:false,contentType:file.type});if(error)throw error;const pub=sbClient.storage.from(bucket).getPublicUrl(data.path),url=pub.data?.publicUrl;if(!url){const cleanup=await sbClient.storage.from(bucket).remove([data.path]);throw new Error('آدرس تصویر ساخته نشد؛ '+(cleanup.error?'پاک‌سازی ناموفق بود: '+cleanup.error.message:'فایل موقت پاک شد.'))}setP(A,d.up,url);admR('تصویر بارگذاری شد؛ برای انتشار ذخیره کنید')}catch(x){$('#sm').textContent='خطا در آپلود: '+(x.message||'خطای نامشخص')}};f.click()}

 else if(t.id=='sv'){if(!sbClient){$('#sm').textContent='ذخیره‌سازی آنلاین در دسترس نیست؛ از ویرایشگر محتوای پنل مدیریت استفاده کنید.';return}if(!ADM){$('#sm').textContent='این ویرایشگر قدیمی غیرفعال است؛ از ویرایشگر یکپارچه پنل مدیریت استفاده کنید.';return}try{const cfg=window.ASRAR_SUPABASE_CONFIG||{},payload={key:cfg.contentKey||'main',content:JSON.parse(JSON.stringify(A)),updated_at:new Date().toISOString()};const {error}=await sbClient.from(cfg.contentTable||'site_content').upsert(payload);if(error)throw error;C=structuredClone(A);render();$('#sm').textContent='ذخیره شد ✓'}catch(x){$('#sm').textContent='ذخیره نشد: '+(x.message||'خطای نامشخص')}}});
let ADM=false;
render();setNav(0);
async function loadSupabaseContent(){if(!sbClient)return;const cfg=window.ASRAR_SUPABASE_CONFIG||{};try{const {data,error}=await sbClient.from(cfg.contentTable||'site_content').select('content').eq('key',cfg.contentKey||'main').maybeSingle();if(error)throw error;if(data?.content&&typeof data.content==='object'){C=normalizeModalContent({...structuredClone(D),...data.content});applyRamlQuestionOverrides(C);applyModalReferenceOverrides(C);render()}}catch(e){console.error('Supabase content load failed',e)}finally{startM()}}
window.ASRAR_MEDIA_CONTENT = Object.freeze({
  async load(){
    if(!sbClient)throw new Error('اتصال آنلاین محتوا در دسترس نیست.');
    const cfg=window.ASRAR_SUPABASE_CONFIG||{};
    const {data,error}=await sbClient.from(cfg.contentTable||'site_content').select('content').eq('key',cfg.contentKey||'main').maybeSingle();
    if(error)throw error;
    C=normalizeModalContent({...structuredClone(D),...(data?.content&&typeof data.content==='object'?data.content:{})});
    applyRamlQuestionOverrides(C);
    applyModalReferenceOverrides(C);
    render();
    return structuredClone(C);
  },
  async save(next){
    if(!sbClient)throw new Error('اتصال آنلاین محتوا در دسترس نیست.');
    if(!next||typeof next!=='object'||Array.isArray(next))throw new Error('ساختار محتوای ارسالی معتبر نیست.');
    const cfg=window.ASRAR_SUPABASE_CONFIG||{};
    const normalized=normalizeModalContent(structuredClone(next));
    const payload={key:cfg.contentKey||'main',content:normalized,updated_at:new Date().toISOString()};
    const {error}=await sbClient.from(cfg.contentTable||'site_content').upsert(payload,{onConflict:'key'});
    if(error)throw error;
    C={...structuredClone(D),...structuredClone(normalized)};
    applyRamlQuestionOverrides(C);
    applyModalReferenceOverrides(C);
    render();
    return true;
  }
});
// Online content loading is started by asrar-modal-engine.js after all modal scripts are ready.

// قفل کردن حرکت صفحه (جلوگیری از کشیده شدن کل اپ)
document.addEventListener('touchmove', function(e){
  if(e.target&&typeof e.target.closest==='function'&&e.target.closest('.scroll, .pg, .banner, .cv, .track')) return;
  e.preventDefault();
}, {passive:false});

// PWA install support — online-only: the service worker never stores app files or provides offline fallbacks.
if('serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});});}

// Modal calculations and editor are loaded from asrar-modal-engine.js.
window.ASRAR_INSTALL_MODALS=function(modals){D.modals=modals.slice();C.modals=modals.slice();if(typeof render==='function'&&cur==='istk')render();};
