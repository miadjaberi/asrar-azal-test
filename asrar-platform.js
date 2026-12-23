/* Asrar Azal — independent online account, coin wallet, commerce and admin */
(function(){
'use strict';
const cfg=window.ASRAR_SUPABASE_CONFIG||{};
const client=window.asrarClient||(window.supabase&&cfg.url&&cfg.anonKey?window.supabase.createClient(cfg.url,cfg.anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null);
if(client)window.asrarClient=client;
const $=(s,r=document)=>r.querySelector(s);
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const digits=v=>String(v||'').replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
const money=v=>Number(v||0).toLocaleString('fa-IR');
const receiptExtension=file=>({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','application/pdf':'pdf'}[file?.type]||'');
const uid=()=>crypto.randomUUID?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(16).slice(2);
let S={user:null,profile:null,admin:false,mode:'login',modal:0,thread:null,notifyChannel:null,notifyPoll:null,notifySeen:new Set(),notifyPrimed:false};
const gate=document.createElement('div');gate.id='asrar-auth-gate';
const layer=document.createElement('div');layer.id='asrar-platform-layer';
document.body.append(gate,layer);document.body.classList.add('asrar-needs-auth');
function toast(s,bad){let x=$('#asrar-platform-toast');if(!x){x=document.createElement('div');x.id='asrar-platform-toast';document.body.append(x)}x.textContent=s;x.className=bad?'error':'';x.style.display='block';clearTimeout(x._timer);x._timer=setTimeout(()=>x.style.display='none',3600)}
function gateView(mode,msg){S.mode=mode;gate.style.display='flex';
if(mode==='rules'){gate.innerHTML='<section class="asrar-auth-card" style="max-width:560px;text-align:right"><h1>قوانین و مقررات</h1>'+rulesBody()+'<div class="asrar-auth-links"><button type="button" data-gate="login">بازگشت</button></div></section>';gate.querySelectorAll('[data-gate]').forEach(b=>b.onclick=()=>gateView(b.dataset.gate));return}
let admin=mode==='admin',reg=mode==='register';const registerBanner=reg?window.ASRAR_SYSTEM_IMAGES?.registerBanner:'';gate.innerHTML='<section class="asrar-auth-card">'+(registerBanner?'<img class="asrar-auth-register-banner" data-system-register-banner src="'+esc(registerBanner)+'" alt="بنر ثبت‌نام">':'')+'<div class="asrar-auth-mark">✦</div><h1>اسرار ازل</h1><p class="asrar-auth-sub">'+(admin?'ورود امن مدیریت با تلگرام':reg?'ثبت‌نام کاربر':'ورود به حساب کاربری')+'</p>'+(msg?'<div class="asrar-auth-message">'+esc(msg)+'</div>':'')+(admin?'<div class="asrar-auth-links"><button class="asrar-primary" type="button" id="asrar-send-admin-otp">ارسال کد ورود به تلگرام مدیر</button></div><form id="asrar-auth-form" style="display:none"><label>کد شش‌رقمی تلگرام<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label><button class="asrar-primary" type="submit">تأیید کد و ورود</button></form>':'<form id="asrar-auth-form">'+(reg?'<label>نام و نام خانوادگی<input name="name" maxlength="100" required></label>':'')+'<label>شماره تلفن<input name="phone" inputmode="numeric" placeholder="09123456789" required></label><label>PIN هشت تا دوازده رقمی<input name="pin" type="password" inputmode="numeric" minlength="8" maxlength="12" required></label><button class="asrar-primary" type="submit">'+(reg?'ثبت‌نام':'ورود')+'</button></form>')+'<div class="asrar-auth-links">'+(admin?'<button data-gate="login">بازگشت به ورود کاربر</button>':(reg?'<button data-gate="login">قبلاً حساب دارم</button>':'<button data-gate="register">ثبت‌نام کاربر جدید</button>'))+'<button type="button" data-gate="rules">قوانین و مقررات</button></div><small>استفاده از برنامه به اتصال اینترنت نیاز دارد.</small></section>';
const mark=$('.asrar-auth-mark',gate);if(mark){mark.style.cursor='pointer';mark.title='برای ورود مدیریت پنج بار سریع ضربه بزنید'}const send=$('#asrar-send-admin-otp',gate);if(send)send.onclick=adminRequestOtp;
const form=$('#asrar-auth-form',gate);if(form)form.addEventListener('submit',authSubmit);gate.querySelectorAll('[data-gate]').forEach(b=>b.onclick=()=>gateView(b.dataset.gate));
}
window.addEventListener('asrar:system-images-updated',()=>{if(S.mode!=='register')return;const url=window.ASRAR_SYSTEM_IMAGES?.registerBanner||'',card=gate.querySelector('.asrar-auth-card');let img=gate.querySelector('[data-system-register-banner]');if(!url){if(img)img.remove();return}if(!img&&card){img=document.createElement('img');img.className='asrar-auth-register-banner';img.dataset.systemRegisterBanner='';img.alt='بنر ثبت‌نام';const mark=card.querySelector('.asrar-auth-mark');if(mark)mark.before(img);else card.prepend(img)}if(img)img.src=url});
async function authFetch(url,body,timeoutMs=30000){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
 try{return await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','apikey':cfg.anonKey},body:JSON.stringify(body),signal:controller.signal})}
 catch(e){if(e&&e.name==='AbortError')throw new Error('پاسخ سرور در مهلت مقرر نرسید؛ اتصال را بررسی و دوباره تلاش کنید.');throw e}
 finally{clearTimeout(timer)}
}
async function adminRequestOtp(){
 const b=$('#asrar-send-admin-otp',gate);if(!b||b.disabled)return;
 b.disabled=true;b.textContent='در حال ارسال کد…';S.adminChallengeId=null;
 try{
  const res=await authFetch(cfg.url+'/functions/v1/admin-telegram-otp',{action:'request'},30000);
  const out=await res.json().catch(()=>({}));
  if(!res.ok||!out.ok)throw new Error(out.message||'ارسال کد انجام نشد.');
  if(!out.challengeId)throw new Error('شناسه درخواست ورود از سرور دریافت نشد.');
  S.adminChallengeId=out.challengeId;
  const form=$('#asrar-auth-form',gate);if(!form)throw new Error('فرم ورود مدیریت آماده نشد.');
  form.style.display='block';b.disabled=false;b.textContent='ارسال مجدد کد';
  toast('کد ورود به تلگرام مدیر ارسال شد. تا ۵ دقیقه اعتبار دارد.');
 }catch(e){gateView('admin',e.message||'ارسال کد ناموفق بود.')}
}
async function authSubmit(e){e.preventDefault();if(!client)return gateView('login','اتصال امن به سرور برقرار نیست.');let f=e.currentTarget,d=new FormData(f),btn=f.querySelector('button');btn.disabled=true;btn.textContent='در حال بررسی…';try{
if(S.mode==='admin'){if(!S.adminChallengeId)throw new Error('ابتدا کد ورود را از تلگرام دریافت کنید.');let res=await authFetch(cfg.url+'/functions/v1/admin-telegram-otp',{action:'verify',challengeId:S.adminChallengeId,code:digits(d.get('code'))},30000);let out=await res.json().catch(()=>({}));if(!res.ok||!out.ok)throw new Error(out.message||'تأیید کد انجام نشد.');if(!out.access_token||!out.refresh_token)throw new Error('پاسخ ورود کامل نیست.');let saved=await client.auth.setSession({access_token:out.access_token,refresh_token:out.refresh_token});if(saved.error)throw saved.error;await accept(saved.data.session.user);adminPage('dashboard');return;}
let phone=digits(d.get('phone')).replace(/\s/g,'').trim(),pin=digits(d.get('pin')).trim(),action=S.mode==='register'?'register':'login',name=String(d.get('name')||'').trim();
if(!/^09\d{9}$/.test(phone))throw new Error('شماره تلفن باید ۱۱ رقم و با 09 شروع شود.');
if(!/^\d{8,12}$/.test(pin))throw new Error('PIN باید ۸ تا ۱۲ رقم باشد.');
if(action==='register'&&!name)throw new Error('نام و نام خانوادگی را وارد کنید.');
let res=await authFetch(cfg.url+'/functions/v1/phone-pin-auth',{action,name,phone,pin},20000);
let out=await res.json().catch(()=>({}));if(!res.ok)throw new Error(out.error||out.message||'ورود انجام نشد.');
if(!out.session?.access_token||!out.session?.refresh_token||!out.profile)throw new Error('پاسخ احراز هویت کامل نیست.');
let saved=await client.auth.setSession({access_token:out.session.access_token,refresh_token:out.session.refresh_token});if(saved.error)throw saved.error;await accept(saved.data.session.user,out.profile);
}catch(x){if(S.mode==='admin'){gateView('admin',x.message||'تأیید کد انجام نشد.');const retryForm=$('#asrar-auth-form',gate);if(retryForm)retryForm.style.display='block';const resend=$('#asrar-send-admin-otp',gate);if(resend){resend.disabled=false;resend.textContent='ارسال کد جدید به تلگرام';}}else gateView(S.mode,x.message||'درخواست انجام نشد.')}finally{btn.disabled=false}}
function notificationToast(n){
 if(!n||!n.id||S.notifySeen.has(n.id))return;
 S.notifySeen.add(n.id);
 if(S.notifySeen.size>250)S.notifySeen=new Set([...S.notifySeen].slice(-150));
 toast((n.title||'اعلان جدید')+(n.body?' · '+String(n.body).slice(0,90):''));
}
async function pollNotifications(){
 if(!client||!S.user)return;
 let q=client.from('asrar_notifications').select('id,title,body,created_at').eq('recipient_role',S.admin?'admin':'user').order('created_at',{ascending:false}).limit(30);
 if(!S.admin)q=q.eq('recipient_id',S.user.id);
 const r=await q;
 if(r.error){console.warn('Notification polling failed',r.error);return}
 const rows=r.data||[];
 if(!S.notifyPrimed){rows.forEach(n=>S.notifySeen.add(n.id));S.notifyPrimed=true;return}
 rows.slice().reverse().forEach(notificationToast);
}
async function watchNotifications(){
 if(!client||!S.user)return;
 if(S.notifyChannel){try{await client.removeChannel(S.notifyChannel)}catch(e){}S.notifyChannel=null}
 if(S.notifyPoll){clearInterval(S.notifyPoll);S.notifyPoll=null}
 S.notifySeen=new Set();S.notifyPrimed=false;
 const filter=S.admin?'recipient_role=eq.admin':'recipient_id=eq.'+S.user.id;
 S.notifyChannel=client.channel('asrar-notifications-'+S.user.id)
  .on('postgres_changes',{event:'INSERT',schema:'public',table:'asrar_notifications',filter},payload=>notificationToast(payload.new||{}))
  .subscribe(status=>{if(status!=='SUBSCRIBED')console.warn('Notification realtime status:',status)});
 await pollNotifications();
 S.notifyPoll=setInterval(()=>pollNotifications().catch(e=>console.warn('Notification polling failed',e)),15000);
}
async function accept(user,profile){if(!user)throw new Error('نشست معتبر نیست.');S.user=user;S.admin=user.app_metadata?.role==='admin';if(profile)S.profile=profile;else{let r=await client.from('profiles').select('id,name,phone,role,registered_at').eq('id',user.id).maybeSingle();if(r.error)throw r.error;S.profile=r.data}
if(!S.admin&&(!S.profile||S.profile.role!=='user')){await client.auth.signOut();S.user=null;throw new Error('پروفایل کاربر تأیید نشد.')}
gate.style.display='none';document.body.classList.remove('asrar-needs-auth');document.body.classList.toggle('asrar-is-admin',S.admin);watchNotifications().catch(e=>console.warn('Notification subscription failed',e));loadHomeProducts().catch(e=>console.warn('Home products unavailable',e))}
async function loadHomeProducts(){
 const host=document.getElementById('cv');if(!host)return;
 const r=await client.from('asrar_products').select('id,title,description,price,sale_price,stock,image_url').eq('is_active',true).order('sort_order');
 if(r.error){host.innerHTML='<p class="home-products-loading">دریافت محصولات فروشگاه انجام نشد.</p>';return}
 host.querySelectorAll('.bk,.home-product-card,.home-products-loading').forEach(x=>x.remove());
 const items=r.data||[];
 if(!items.length){host.insertAdjacentHTML('beforeend','<p class="home-products-loading">هنوز محصول فعالی در فروشگاه ثبت نشده است.</p>');return}
 items.forEach((p,k)=>{
  const e=document.createElement('button');e.type='button';e.className='bk home-product-card';e.dataset.productId=p.id;
  const shortTitle=String(p.title||'').trim().split(/\s+/).slice(0,3).join(' ');
  const photo=p.image_url
   ?'<img class="home-product-image" src="'+esc(p.image_url)+'" alt="'+esc(p.title||'محصول')+'" loading="eager" decoding="async">'
   :'<span class="home-product-image-fallback">تصویر ثبت نشده</span>';
  e.innerHTML='<span class="home-product-photo">'+photo+'</span><b class="cap home-product-caption">'+esc(shortTitle)+'</b>';
  const image=e.querySelector('.home-product-image');
  if(image&&image.tagName==='IMG')image.addEventListener('error',()=>{
   const fallback=document.createElement('span');fallback.className='home-product-image-fallback';fallback.textContent='تصویر بارگذاری نشد';
   image.replaceWith(fallback);
  },{once:true});
  e.onclick=()=>productDetail(p.id);host.appendChild(e);
 });
 if(typeof window.ASRARHomeProductsReady==='function')window.ASRARHomeProductsReady();
}
async function init(){if(!client)return gateView('login','تنظیمات اتصال سرور کامل نیست.');try{let r=await client.auth.getSession();if(r.data.session?.user){try{await accept(r.data.session.user)}catch(e){gateView('login','برای ادامه دوباره وارد شوید.')}}else gateView('login')}catch(e){gateView('login','اتصال به سرور برقرار نشد.')}}
function rulesBody(){
 return '<article class="asrar-card"><b>ماهیت نتیجه</b><p>نتایج ابزارها بر پایه روش‌های سنتی است و جایگزین توکل، مشورت با عالم دینی یا مراجعه به پزشک نیست.</p></article>'
 +'<article class="asrar-card"><b>اشتراک و محاسبه</b><p>با اشتراک فعال، محاسبه همان لحظه انجام می‌شود. مدت‌ها فقط این چهار تا هستند: یک‌ماهه، سه‌ماهه، شش‌ماهه و یک‌ساله.</p></article>'
 +'<article class="asrar-card"><b>نمایش درخواست</b><p>نمایش درخواست از محاسبه اصلی جداست و تعرفه مستقل خودش را دارد. نتیجه آن هم فقط بعد از کسر موفق نشان داده می‌شود.</p></article>'
 +'<article class="asrar-card"><b>خرید اشتراک و سفارش</b><p>خرید اشتراک و پرداخت سفارش با فیش است. تا فیش را نبینید و تأیید نکنید، اشتراک فعال نمی‌شود. موجودی محصول را مدیریت تعیین می‌کند.</p></article>'
 +'<article class="asrar-card"><b>حساب، پیام و اتصال</b><p>برنامه فقط آنلاین کار می‌کند و حالت آفلاین ندارد. گفت‌وگوی پشتیبانی خصوصی است. رسید پرداخت فقط برای صاحب حساب و مدیریت قابل مشاهده است. خروج از حساب، نشست همان دستگاه را می‌بندد.</p></article>';
}
function frame(title,html){layer.scrollTop=0;layer.innerHTML='<div class="asrar-platform-shell"><header class="asrar-platform-head"><button class="asrar-back" data-close>‹</button><div><b>'+esc(title)+'</b><small>اسرار ازل</small></div>'+(S.admin?'<button class="asrar-head-wallet" data-logout-admin>خروج مدیریت</button>':'<button class="asrar-head-wallet" data-view="wallet">◈ اشتراک</button>')+'</header><main class="asrar-platform-content">'+html+'</main></div>';layer.style.display='block'}
function showRules(){frame('قوانین و مقررات',rulesBody()+'<p class="asrar-muted">ادامه استفاده از برنامه به معنی پذیرش همین قوانین است.</p>')}
async function open(v){if(!S.user)return gateView('login');if(v==='rules')return showRules();if(v==='wallet')return wallet();if(v==='shop')return shop();if(v==='support')return support();if(v==='profile')return profile();if(v==='orders')return orders();if(v==='notifications')return notifications()}

async function buyPlan(planId){
 const plan=(window.__asrarPlanRows||[]).find(x=>x.id===planId);if(!plan)return toast('این مدت پیدا نشد.',true);
 const made=await client.from('asrar_subscription_requests').insert({user_id:S.user.id,plan_id:planId,status:'pending'}).select('id,plan_title,amount').single();
 if(made.error||!made.data?.id)return toast('ثبت درخواست اشتراک ناموفق بود: '+(made.error?.message||'درخواست تأیید نشد.'),true);
 const q={id:made.data.id,title:made.data.plan_title||plan.title,amount:Number(made.data.amount)},x=window.__asrarPay||{};
 frame('ارسال فیش اشتراک','<div class="asrar-payment-info"><b>'+esc(q.title)+'</b><p>'+money(q.amount)+' تومان</p><p>شماره کارت: '+esc(x.card_number||'تنظیم نشده')+'</p><p>صاحب حساب: '+esc(x.account_holder||'—')+'</p><p>'+esc(x.instructions||'بعد از واریز، تصویر فیش را بفرستید.')+'</p></div><form id="asrar-sub-receipt" class="asrar-form"><label>شماره پیگیری<input name="reference" maxlength="200"></label><label>فیش واریزی<input name="receipt" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required></label><button class="asrar-primary">ارسال فیش</button></form>');
 $('#asrar-sub-receipt').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,file=f.receipt.files[0];if(!file||f.dataset.busy==='1')return;f.dataset.busy='1';const submit=f.querySelector('button[type="submit"]');if(submit)submit.disabled=true;let uploadedPath='';
  try{const ext=receiptExtension(file);if(!ext||file.size<1||file.size>5242880)throw new Error('فقط JPG، PNG، WEBP یا PDF تا ۵ مگابایت پذیرفته می‌شود.');const path=S.user.id+'/'+q.id+'/'+Date.now()+'.'+ext;const up=await client.storage.from('asrar-receipts').upload(path,file,{upsert:false,contentType:file.type});if(up.error)throw up.error;uploadedPath=up.data.path;const saved=await client.rpc('asrar_set_subscription_receipt',{p_request_id:q.id,p_payment_reference:f.reference.value,p_receipt_path:uploadedPath});if(saved.error||saved.data!==true)throw saved.error||new Error('ثبت فیش در درخواست تأیید نشد.');uploadedPath='';toast('فیش برای بررسی مدیریت ارسال شد.');wallet()}
  catch(err){if(uploadedPath){const cleanup=await client.storage.from('asrar-receipts').remove([uploadedPath]);toast('ثبت فیش ناموفق بود: '+(err.message||'خطای نامشخص')+(cleanup.error?'؛ پاک‌سازی فایل موقت ناموفق بود.':''),true)}else toast('ثبت فیش ناموفق بود: '+(err.message||'خطای نامشخص'),true)}
  finally{f.dataset.busy='0';if(submit)submit.disabled=false}
 };
}
async function wallet(){
 frame('اشتراک','<p class="asrar-muted">در حال دریافت اطلاعات…</p>');
 const id=S.user.id,now=new Date().toISOString();
 const z=await Promise.all([
  client.from('asrar_subscription_plans').select('id,title,description,price,duration_days,is_active,sort_order').eq('is_active',true).order('sort_order'),
  client.from('asrar_user_subscriptions').select('plan_title,expires_at,starts_at').eq('user_id',id).eq('status','active').gt('expires_at',now).order('expires_at',{ascending:false}).limit(1).maybeSingle(),
  client.from('asrar_subscription_requests').select('id,plan_title,amount,status,payment_reference,receipt_url,admin_note,created_at').eq('user_id',id).order('created_at',{ascending:false}).limit(8),
  client.from('asrar_payment_settings').select('*').eq('id',true).maybeSingle()
 ]);
 if(z[0].error)return frame('اشتراک','<p class="asrar-error">دریافت طرح‌های اشتراک ناموفق بود: '+esc(z[0].error.message)+'</p>');
 if(z[1].error)return frame('اشتراک','<p class="asrar-error">وضعیت اشتراک قابل دریافت نیست: '+esc(z[1].error.message)+'</p>');
 const activeSub=z[1].data,until=activeSub?.expires_at?new Date(activeSub.expires_at):null,active=!!(until&&until.getTime()>Date.now());
 const period=days=>({30:'یک‌ماهه',90:'سه‌ماهه',180:'شش‌ماهه',365:'یک‌ساله'}[Number(days)]||((Number(days)||0)+' روز'));
 let h='<section class="asrar-balance-card"><small>وضعیت اشتراک</small><strong>'+(active?'فعال':'غیرفعال')+'</strong><span>'+(active?('تا '+until.toLocaleDateString('fa-IR')+' · '+esc(activeSub.plan_title||'')):'محاسبه فقط با اشتراک فعال')+'</span></section><h3>طرح‌های اشتراک</h3>';
 h+='<div class="asrar-stack">'+(z[0].data||[]).map(p=>'<article class="asrar-card"><div><b>'+esc(p.title)+'</b><p>'+esc(p.description||period(p.duration_days))+' · '+Number(p.duration_days)+' روز</p></div><div class="asrar-card-side"><b>'+money(p.price)+' تومان</b><button data-buy-plan="'+esc(p.id)+'">خرید</button></div></article>').join('')+'</div>';
 h+='<h3>درخواست‌های من</h3>'+((z[2].data||[]).map(x=>'<div class="asrar-row"><div><b>'+esc(x.plan_title)+'</b><small>'+esc(x.status)+' · '+new Date(x.created_at).toLocaleString('fa-IR')+'</small>'+(x.payment_reference?'<small>پیگیری: '+esc(x.payment_reference)+'</small>':'')+(x.admin_note?'<small>یادداشت مدیریت: '+esc(x.admin_note)+'</small>':'')+'</div><div class="asrar-card-side"><strong>'+money(x.amount)+'</strong>'+(x.receipt_url?'<button type="button" data-receipt="'+esc(x.receipt_url)+'">مشاهده فیش ارسالی</button>':'')+'</div></div>').join('')||'<p class="asrar-muted">درخواستی نیست.</p>');
 if(S.admin){const pending=await client.from('asrar_subscription_requests').select('*').eq('status','pending').order('created_at',{ascending:false}).limit(40);if(pending.error)h+='<p class="asrar-error">'+esc(pending.error.message)+'</p>';else h+='<h3>رسیدهای در انتظار تأیید</h3>'+(pending.data||[]).map(x=>'<article class="asrar-card"><div><b>'+esc(x.plan_title)+'</b><p>'+money(x.amount)+' تومان</p><small>'+esc(x.payment_reference||'بدون پیگیری')+'</small></div><div class="asrar-card-side">'+(x.receipt_url?'<button type="button" data-receipt="'+esc(x.receipt_url)+'">دیدن فیش</button>':'<small>فیش نیست</small>')+'<button type="button" data-approve-sub="'+x.id+'" '+(!x.receipt_url?'disabled':'')+'>تأیید</button><button type="button" data-reject-sub="'+x.id+'">رد</button></div></article>').join('')||'<p class="asrar-muted">موردی نیست.</p>'}
 frame('اشتراک',h);window.__asrarPay=z[3].data||{};window.__asrarPlanRows=z[0].data||[];
}
async function buyPackage(id){let r=await client.rpc('asrar_create_coin_purchase_request',{p_package_id:id});if(r.error)return toast('ثبت درخواست ناموفق بود: '+r.error.message,true);let q=r.data,pay=await client.from('asrar_payment_settings').select('*').eq('id',true).maybeSingle(),x=pay.data||{};
frame('ارسال رسید خرید','<div class="asrar-payment-info"><b>'+esc(q.package_title)+'</b><p>'+money(q.coins+q.bonus_coins)+' سکه · '+money(q.amount)+' تومان</p><p>شماره کارت: '+esc(x.card_number||'تنظیم نشده')+'</p><p>صاحب حساب: '+esc(x.account_holder||'—')+'</p><p>'+esc(x.instructions||'پس از پرداخت، رسید را بارگذاری کنید.')+'</p></div><form id="asrar-receipt-form" class="asrar-form"><label>شماره پیگیری<input name="reference" maxlength="200"></label><label>رسید پرداخت<input name="receipt" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required></label><button class="asrar-primary">ارسال رسید</button></form>');
$('#asrar-receipt-form').onsubmit=async e=>{e.preventDefault();let f=e.currentTarget,file=f.receipt.files[0];if(!file)return;let ext=receiptExtension(file);if(!ext||file.size>5242880)return toast('فقط JPG، PNG، WEBP یا PDF تا ۵ مگابایت پذیرفته می‌شود.',true);let path=S.user.id+'/'+q.id+'/'+Date.now()+'.'+ext;let up=await client.storage.from('asrar-receipts').upload(path,file,{upsert:false,contentType:file.type});if(up.error)return toast('بارگذاری رسید ناموفق بود: '+up.error.message,true);let saved=await client.rpc('asrar_set_coin_purchase_receipt',{p_request_id:q.id,p_payment_reference:f.reference.value,p_receipt_path:up.data.path});if(saved.error){await client.storage.from('asrar-receipts').remove([up.data.path]);return toast('ثبت رسید ناموفق بود: '+saved.error.message,true)}if(saved.data!==true){await client.storage.from('asrar-receipts').remove([up.data.path]);return toast('درخواست خرید دیگر در وضعیت قابل ثبت نیست؛ رسید ثبت نشد.',true)}toast('رسید برای بررسی مدیریت ارسال شد.');wallet()}}
async function shop(){
 const requestId=uid();S.shopRequestId=requestId;
 frame('فروشگاه','<div class="asrar-card asrar-store-state"><p>در حال دریافت محصولات فروشگاه…</p><small>اگر اینترنت ضعیف باشد، ممکن است چند لحظه طول بکشد.</small></div>');
 let timer;
 try{
  const query=client.from('asrar_products').select('id,title,description,price,sale_price,stock,image_url').eq('is_active',true).order('sort_order');
  const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('مهلت دریافت محصولات تمام شد؛ اتصال اینترنت را بررسی و دوباره تلاش کنید.')),15000)});
  const r=await Promise.race([query,timeout]);
  if(S.shopRequestId!==requestId)return;
  if(r.error)throw r.error;
  const items=r.data||[];
  const h=items.map(p=>'<article class="asrar-card asrar-product-card"><div class="asrar-product-image">'+(p.image_url?'<img src="'+esc(p.image_url)+'" alt="'+esc(p.title)+'" loading="lazy">':'<div class="asrar-product-placeholder">✦</div>')+'</div><div class="asrar-product-info"><b>'+esc(p.title)+'</b><strong>'+money(Number(p.sale_price)>0&&Number(p.sale_price)<Number(p.price)?p.sale_price:p.price)+' تومان</strong><small>'+(Number(p.stock)>0?'موجود · تعداد: '+money(p.stock):'موجودی ثبت‌شده صفر است؛ سفارش اینترنتی تا ثبت موجودی فعال نمی‌شود.')+'</small><div class="asrar-product-actions"><button class="asrar-secondary" type="button" data-product-details="'+esc(p.id)+'" aria-expanded="false">مشاهده جزئیات</button><button class="asrar-primary" type="button" data-order-product="'+esc(p.id)+'">ثبت سفارش</button></div><div class="asrar-product-description-wrap" data-product-description><div class="asrar-product-description"><b>توضیحات و ویژگی‌های محصول</b><p>'+(String(p.description||'').trim()?esc(p.description):'توضیحات این محصول هنوز در پنل مدیریت ثبت نشده است.')+'</p></div></div></div></article>').join('');
  frame('فروشگاه','<div class="asrar-store-list">'+(h?'<div class="asrar-stack">'+h+'</div>':'<div class="asrar-card"><p>هنوز محصول فعالی در فروشگاه ثبت نشده است.</p></div>')+'<button class="asrar-secondary asrar-store-retry" type="button" data-shop-retry>بارگذاری دوباره فروشگاه</button></div>');
 }catch(err){
  if(S.shopRequestId!==requestId)return;
  frame('فروشگاه','<div class="asrar-error asrar-store-state">دریافت محصولات انجام نشد: '+esc(err.message||'خطای ارتباط با سرور')+'</div><button class="asrar-primary asrar-store-retry" type="button" data-shop-retry>تلاش دوباره</button>');
 }finally{if(timer)clearTimeout(timer)}
}
async function productDetail(id){
 const r=await client.from('asrar_products').select('id,title,description,price,sale_price,stock,image_url').eq('id',id).eq('is_active',true).maybeSingle();
 if(r.error||!r.data)return toast('محصول در دسترس نیست.',true);
 const p=r.data;
 const price=Number(p.sale_price)>0&&Number(p.sale_price)<Number(p.price)?p.sale_price:p.price;
 const hasStock=Number(p.stock)>0;
 const stock=hasStock?'<span class="asrar-status">موجود · '+money(p.stock)+' عدد</span>':'<span class="asrar-status">موجودی ثبت‌شده: صفر</span>';
 const phoneBlock='<div class="asrar-contact-details" data-contact-details hidden><p>شماره تماس مدیریت: <b dir="ltr">09392979200</b></p><p>ساعت تماس: <b>۱۸ تا ۲۱</b></p><a class="asrar-secondary" style="display:inline-block;text-align:center;text-decoration:none" href="tel:09392979200">تماس با مدیریت</a></div>';
 frame('سفارش محصول','<section class="asrar-product-detail"><div class="asrar-card asrar-order-product-summary" style="display:block"><b>'+esc(p.title)+'</b>'+(price>0?'<p>'+money(price)+' تومان</p>':'')+'<div>'+stock+'</div></div><h3 style="margin:12px 0 8px">روش سفارش را انتخاب کنید</h3><article class="asrar-card asrar-order-method" style="display:block"><b>روش اول: خرید سیستمی از سایت</b><p class="asrar-muted">فرم سفارش را می‌توانید مشاهده و اطلاعات را آماده کنید؛ ثبت نهایی فقط زمانی فعال است که موجودی معتبر ثبت شده باشد.</p><button class="asrar-primary" type="button" data-online-order="'+p.id+'">نمایش فرم خرید اینترنتی</button>'+(hasStock?'':'<p class="asrar-muted">توجه: موجودی این محصول صفر است؛ بنابراین ثبت نهایی سفارش فعلاً مسدود می‌ماند.</p>')+'</article><article class="asrar-card asrar-order-method" style="display:block"><b>روش دوم: سفارش تلفنی</b><p class="asrar-muted">برای هماهنگی خرید، موجودی و جزئیات محصول با مدیریت تماس بگیرید.</p><button class="asrar-primary" type="button" data-contact-info aria-expanded="false">نمایش شماره تماس و ساعت تماس</button>'+phoneBlock+'</article><button type="button" class="asrar-secondary" data-view="shop">بازگشت به فروشگاه</button></section>');
}
async function orderProduct(id){
 const r=await client.from('asrar_products').select('id,title,description,price,sale_price,stock').eq('id',id).eq('is_active',true).single();
 if(r.error||!r.data)return toast('محصول در دسترس نیست.',true);
 const p=r.data,stock=Math.max(0,Number(p.stock)||0),canOrder=stock>0;
 const price=Number(p.sale_price)>0&&Number(p.sale_price)<Number(p.price)?p.sale_price:p.price;
 frame('فرم خرید اینترنتی','<div class="asrar-card" style="display:block"><b>'+esc(p.title)+'</b><p>'+esc(p.description||'')+'</p>'+(price>0?'<strong>'+money(price)+' تومان · هر عدد</strong>':'<p class="asrar-muted">قیمت این محصول هنوز اعلام نشده است.</p>')+'<p class="asrar-muted">'+(canOrder?'موجودی قابل سفارش: '+money(stock)+' عدد':'موجودی این محصول صفر است؛ این فرم فقط برای مشاهده است و ثبت سفارش تا ثبت موجودی فعال نخواهد شد.')+'</p></div><form id="asrar-order-form" class="asrar-form"><label>نام گیرنده<input name="name" maxlength="120" required value="'+esc(S.profile?.name||'')+'"></label><label>شماره تماس<input name="phone" type="tel" inputmode="tel" maxlength="20" required value="'+esc(S.profile?.phone||'')+'"></label><label>تعداد<input name="quantity" type="number" min="1" max="'+Math.max(1,Math.min(50,stock))+'" value="1" required '+(canOrder?'':'disabled')+'></label><label>کد تخفیف (اختیاری)<input name="discount_code" maxlength="60" '+(canOrder?'':'disabled')+'></label><label>نشانی کامل تحویل<textarea name="address" required rows="3" maxlength="1000" '+(canOrder?'':'disabled')+'></textarea></label><label>توضیحات تکمیلی (اختیاری)<textarea name="notes" rows="2" maxlength="1000" '+(canOrder?'':'disabled')+'></textarea></label><p class="asrar-muted">ثبت سفارش به‌معنای پرداخت یا تأیید نهایی نیست.</p><button class="asrar-primary" type="submit" '+(canOrder?'':'disabled')+'>ثبت سفارش اینترنتی</button><button class="asrar-secondary" type="button" data-order-back="'+p.id+'">بازگشت به روش‌های خرید</button></form>');
 $('#asrar-order-form').onsubmit=async e=>{e.preventDefault();let f=e.currentTarget;if(!canOrder)return toast('ثبت سفارش ممکن نیست؛ موجودی محصول صفر است.',true);if(f.dataset.busy==='1')return;const quantity=Math.floor(Number(f.quantity.value));if(!Number.isInteger(quantity)||quantity<1||quantity>stock)return toast('تعداد سفارش از موجودی بیشتر است یا معتبر نیست.',true);f.dataset.busy='1';let btn=f.querySelector('button[type="submit"]');if(btn)btn.disabled=true;try{const total=price*quantity;const o=await client.from('asrar_orders').insert({user_id:S.user.id,product_id:p.id,product_title:p.title,unit_price:price,quantity,total_amount:total,customer_name:f.elements.name.value.trim(),customer_phone:digits(f.elements.phone.value),shipping_address:f.elements.address.value.trim(),notes:f.elements.notes.value.trim(),discount_code:f.elements.discount_code.value.trim().toUpperCase(),status:'new',payment_status:'unpaid'}).select('order_number').single();if(o.error)throw o.error;toast('سفارش ثبت شد: '+(o.data.order_number||''));orders()}catch(err){toast('ثبت سفارش انجام نشد: '+(err.message||'خطای نامشخص'),true)}finally{f.dataset.busy='0';if(btn&&btn.isConnected)btn.disabled=false}}
}
async function orders(){let r=await client.from('asrar_orders').select('*').eq('user_id',S.user.id).order('created_at',{ascending:false}).limit(50),pay=await client.from('asrar_payment_settings').select('*').eq('id',true).maybeSingle();if(r.error)return frame('سفارش‌های من','<p class="asrar-error">دریافت سفارش‌ها انجام نشد.</p>');let x=pay.data||{},h='<div class="asrar-payment-info"><b>'+esc(x.payment_title||'اطلاعات پرداخت')+'</b><p>صاحب حساب: '+esc(x.account_holder||'—')+'</p><p>شماره کارت: '+esc(x.card_number||'هنوز تنظیم نشده')+'</p><p>شبا: '+esc(x.iban||'—')+'</p><small>'+esc(x.instructions||'پس از پرداخت، رسید سفارش را ارسال کنید.')+'</small></div>';h+=(r.data||[]).map(o=>'<article class="asrar-card"><div><b>'+esc(o.product_title)+'</b><p>'+esc(o.order_number||o.id)+'</p><small>'+new Date(o.created_at).toLocaleString('fa-IR')+'</small><span class="asrar-status">'+esc(o.status)+' · '+esc(o.payment_status)+'</span>'+(o.receipt_url?'<small>رسید ارسال شده</small>':(o.status==='new'?'<button data-order-receipt="'+o.id+'">بارگذاری رسید پرداخت</button>':''))+'</div><div class="asrar-card-side"><b>'+money(o.total_amount)+' تومان</b></div></article>').join('')||'<p class="asrar-muted">سفارشی ثبت نشده است.</p>';frame('سفارش‌های من',h)}
async function support(id){
 const all=await client.from('asrar_support_threads').select('*').eq('user_id',S.user.id).order('updated_at',{ascending:false});
 if(all.error)return frame('پیام به مدیریت','<p class="asrar-error">دریافت گفت‌وگو انجام نشد: '+esc(all.error.message)+'</p>');
 if(!id){
  const list=all.data||[];
  const items=list.map(t=>'<article class="asrar-row"><div><b>'+esc(t.subject)+'</b><small>'+esc(t.status)+' · '+new Date(t.updated_at).toLocaleString('fa-IR')+'</small></div><button data-user-thread="'+t.id+'">مشاهده گفتگو</button></article>').join('')||'<p class="asrar-muted">هنوز درخواستی ثبت نکرده‌اید.</p>';
  frame('پیام به مدیریت',items+'<form id="asrar-new-support" class="asrar-form"><h3>ثبت درخواست جدید</h3><label>موضوع درخواست<input name="subject" maxlength="160" required value="پیام به مدیریت"></label><label>متن پیام<textarea name="body" rows="4" maxlength="5000" required></textarea></label><button class="asrar-primary">ارسال درخواست به مدیریت</button></form>');
  $('#asrar-new-support').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget;if(f.dataset.busy==='1')return;const d=new FormData(f),subject=String(d.get('subject')||'').trim(),body=String(d.get('body')||'').trim();if(!subject||!body)return toast('موضوع و متن درخواست را وارد کنید.',true);f.dataset.busy='1';const btn=f.querySelector('button[type="submit"]');if(btn)btn.disabled=true;try{const created=await client.rpc('asrar_create_support_request',{p_subject:subject,p_body:body});if(created.error)throw created.error;toast('درخواست شما برای مدیریت ارسال شد.');await support(created.data)}catch(err){toast('ثبت درخواست ناموفق بود: '+(err.message||'خطای نامشخص'),true)}finally{f.dataset.busy='0';if(btn)btn.disabled=false}};
  return;
 }
 const t=(all.data||[]).find(x=>x.id===id);
 if(!t)return frame('پیام به مدیریت','<p class="asrar-error">این گفت‌وگو در حساب شما پیدا نشد.</p><button data-view="support">بازگشت به درخواست‌ها</button>');
 S.thread=t.id;
 const read=await client.from('asrar_notifications').update({read_at:new Date().toISOString()}).eq('thread_id',t.id).eq('recipient_role','user').is('read_at',null);
 if(read.error)toast('گفت‌وگو باز شد؛ به‌روزرسانی وضعیت اعلان انجام نشد.',true);
 const m=await client.from('asrar_support_messages').select('*').eq('thread_id',t.id).order('created_at');
 if(m.error)return frame('پیام به مدیریت','<p class="asrar-error">دریافت پیام‌ها ناموفق بود: '+esc(m.error.message)+'</p>');
 const h=(m.data||[]).map(x=>'<div class="asrar-chat '+(x.is_admin?'admin':'')+'"><p>'+esc(x.body)+'</p><small>'+(x.is_admin?'مدیریت':'شما')+' · '+new Date(x.created_at).toLocaleString('fa-IR')+'</small></div>').join('')||'<p class="asrar-muted">هنوز پیامی ثبت نشده است.</p>';
 frame('گفت‌وگوی پشتیبانی','<button class="asrar-secondary" data-view="support">بازگشت به فهرست درخواست‌ها</button><div class="asrar-row"><b>'+esc(t.subject)+'</b><span class="asrar-status">'+esc(t.status)+'</span></div>'+h+(t.status==='closed'?'<p class="asrar-muted">این درخواست بسته شده است.</p>':'<form id="asrar-message-form" class="asrar-form"><label>پیام شما<textarea name="body" rows="3" maxlength="5000" required></textarea></label><button class="asrar-primary">ارسال پیام</button></form>'));
 const form=$('#asrar-message-form');if(form)form.onsubmit=async e=>{e.preventDefault();const f=e.currentTarget;if(f.dataset.busy==='1')return;const body=f.elements.body.value.trim();if(!body)return;f.dataset.busy='1';const btn=f.querySelector('button[type="submit"]');if(btn)btn.disabled=true;try{const z=await client.from('asrar_support_messages').insert({thread_id:t.id,sender_id:S.user.id,is_admin:false,body});if(z.error)throw z.error;await support(t.id)}catch(err){toast('ارسال پیام ناموفق بود: '+(err.message||'خطای نامشخص'),true)}finally{f.dataset.busy='0';if(btn)btn.disabled=false}};
}
async function notifications(){
 let q=client.from('asrar_notifications').select('*').eq('recipient_role',S.admin?'admin':'user').order('created_at',{ascending:false}).limit(100);
 if(!S.admin)q=q.eq('recipient_id',S.user.id);
 const r=await q;if(r.error)return frame('اعلان‌ها','<p class="asrar-error">دریافت اعلان‌ها ناموفق بود: '+esc(r.error.message)+'</p>');
 const rows=r.data||[];
 const html=rows.map(n=>'<article class="asrar-row"><div><b>'+esc(n.title)+'</b><p>'+esc(n.body)+'</p><small>'+new Date(n.created_at).toLocaleString('fa-IR')+'</small></div><div class="asrar-card-side">'+(n.read_at?'<span class="asrar-status">خوانده‌شده</span>':'<span class="asrar-status">جدید</span>')+'<button data-notification-thread="'+n.thread_id+'" data-notification-id="'+n.id+'">رفتن به گفتگو</button></div></article>').join('')||'<p class="asrar-muted">اعلان تازه‌ای ندارید.</p>';
 frame('اعلان‌ها',html);
}
async function profile(){
 const [w,n]=await Promise.all([
  client.from('asrar_user_subscriptions').select('plan_title,expires_at').eq('user_id',S.user.id).eq('status','active').gt('expires_at',new Date().toISOString()).order('expires_at',{ascending:false}).limit(1).maybeSingle(),
  client.from('asrar_notifications').select('id',{count:'exact',head:true}).eq('recipient_role','user').eq('recipient_id',S.user.id).is('read_at',null)
 ]);
 if(w.error)return frame('حساب کاربری','<p class="asrar-error">دریافت وضعیت اشتراک ناموفق بود: '+esc(w.error.message)+'</p>');
 frame('حساب کاربری','<section class="asrar-balance-card"><small>'+esc(S.profile?.name||'کاربر')+'</small><strong>'+esc(S.profile?.phone||'')+'</strong><span>'+(w.data?.expires_at?('اشتراک '+esc(w.data.plan_title||'فعال')+' تا '+new Date(w.data.expires_at).toLocaleDateString('fa-IR')):'بدون اشتراک فعال')+'</span></section><div class="asrar-stack"><button class="asrar-card asrar-action" data-view="wallet">اشتراک</button><button class="asrar-card asrar-action" data-view="orders">سفارش‌های من</button><button class="asrar-card asrar-action" data-view="support">پیام‌ها و درخواست‌های پشتیبانی</button><button class="asrar-card asrar-action" data-view="rules">قوانین و مقررات</button><button class="asrar-card asrar-action" data-view="notifications">اعلان‌ها '+((n.count||0)>0?'('+n.count+' خوانده‌نشده)':'')+'</button><button class="asrar-danger" data-logout>خروج از حساب</button></div>');
}

function safeMediaPreview(value){
 const raw=String(value||'');if(!raw)return '';
 const cfg=window.ASRAR_SUPABASE_CONFIG||{};
 try{const u=new URL(raw),base=new URL(cfg.url);if(u.protocol==='https:'&&u.origin===base.origin&&u.pathname.startsWith('/storage/v1/object/public/asrar-assets/'))return u.href}catch(e){}
 if(/^\/?shop\/[a-z0-9._-]+$/i.test(raw))return raw;
 return '';
}
async function listAsrarAssets(){
 const bucket=client.storage.from('asrar-assets'),files=[];
 async function walk(folder='',depth=0){
  let offset=0;
  while(true){
   const {data,error}=await bucket.list(folder,{limit:500,offset,sortBy:{column:'created_at',order:'desc'}});
   if(error)throw error;
   const rows=data||[];
   for(const item of rows){
    if(item.id===null&&depth<3){const child=folder?folder+'/'+item.name:item.name;await walk(child,depth+1);continue}
    const path=folder?folder+'/'+item.name:item.name;
    if(item.name)files.push({path,name:item.name,mime:item.metadata?.mimetype||'',size:Number(item.metadata?.size)||0,created:item.created_at||item.updated_at||''});
   }
   if(rows.length<500)break;
   offset+=rows.length;
  }
 }
 await walk();
 return files;
}
function mediaPathUsed(url,path){
 const value=String(url||'');
 return !!value&&(value.includes(path)||value.includes(encodeURIComponent(path)));
}
async function uploadAsrarImage(file,folder='system'){
 const allowed={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
 if(!file||!allowed[file.type]||file.size<1||file.size>5242880)throw new Error('تصویر باید JPG، PNG یا WEBP و حداکثر ۵ مگابایت باشد.');
 if(!['system','products','dalil','modals'].includes(folder))throw new Error('مسیر ذخیره تصویر معتبر نیست.');
 const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
 const valid=(file.type==='image/jpeg'&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)||(file.type==='image/png'&&bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71)||(file.type==='image/webp'&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP');
 if(!valid)throw new Error('محتوای واقعی فایل با نوع تصویر اعلام‌شده سازگار نیست.');
 const path=folder+'/'+uid()+'.'+allowed[file.type],up=await client.storage.from('asrar-assets').upload(path,file,{upsert:false,contentType:file.type});
 if(up.error)throw up.error;if(!up.data?.path)throw new Error('فضای ذخیره‌سازی مسیر فایل را برنگرداند.');
 const publicUrl=client.storage.from('asrar-assets').getPublicUrl(up.data.path).data?.publicUrl;
 if(!publicUrl){const cleanup=await cleanupAsrarImage(up.data.path);if(cleanup)throw new Error('آدرس عمومی تصویر ساخته نشد و پاک‌سازی فایل موقت ناموفق بود: '+cleanup);throw new Error('آدرس عمومی تصویر ساخته نشد؛ فایل موقت پاک شد.')}
 return {path:up.data.path,url:publicUrl};
}
async function cleanupAsrarImage(path){
 if(!path)return '';
 try{const r=await client.storage.from('asrar-assets').remove([path]);if(r.error)return r.error.message||'خطای حذف فایل';if(Array.isArray(r.data)&&!r.data.length)return 'فضای ذخیره‌سازی حذف فایل را تأیید نکرد.';return ''}catch(e){return e.message||'خطای نامشخص در حذف فایل'}
}
async function listAsrarProductsForMedia(){
 const rows=[];let from=0;
 while(true){const r=await client.from('asrar_products').select('id,title,image_url').order('created_at',{ascending:false}).range(from,from+499);if(r.error)throw r.error;const batch=r.data||[];rows.push(...batch);if(batch.length<500)break;from+=batch.length}
 return rows;
}
const pendingSystemImageFiles=new Map();
const pendingSystemImagePreviewUrls=new Map();
const SYSTEM_IMAGE_KEYS=['registerBanner','headerLogo','homeBanner1','homeBanner2','homeBanner3','homeBanner4','appIcon'];
function getSystemImageUrl(c,key){if(key==='headerLogo')return c.brand?.logo||'';const m=key.match(/^homeBanner([1-4])$/);if(m)return c.banners?.[Number(m[1])-1]?.img||'';return c.systemImages?.[key]||''}
function systemImageCard(c,key,title,hint,fit='cover'){let url=getSystemImageUrl(c,key);if(pendingSystemImageFiles.has(key))url=pendingSystemImageFiles.get(key)===null?'':pendingSystemImagePreviewUrls.get(key)||'';const preview=safeMediaPreview(url),icon=key==='appIcon';return '<article class="asrar-card asrar-system-image-card"><h3>'+esc(title)+'</h3><div class="asrar-media-slot"><div class="asrar-media-preview" data-system-preview="'+key+'" style="'+(icon?'width:96px;height:96px;flex:0 0 96px;':'width:118px;height:92px;flex:0 0 118px;')+'">'+(preview?'<img src="'+esc(preview)+'" alt="'+esc(title)+'" style="object-fit:'+fit+'">':'<span>تصویر ثبت نشده</span>')+'</div><div class="asrar-media-info"><small>'+esc(hint)+'</small><label class="asrar-secondary asrar-media-pick">انتخاب از گالری گوشی<input type="file" accept="image/jpeg,image/png,image/webp" data-system-image-file="'+key+'"></label><button type="button" class="asrar-danger" data-system-image-clear="'+key+'">حذف تصویر این جایگاه</button></div></div></article>'}
async function systemImagePanelMarkup(){const c=await window.ASRAR_MEDIA_CONTENT.load();c.systemImages=c.systemImages||{};const slots=[['registerBanner','۱ ـ تصویر بنر ثبت‌نام','در بالای فرم ثبت‌نام نمایش داده می‌شود.','cover'],['headerLogo','۲ ـ تصویر لوگوی هدر','لوگوی کنار عنوان اسرار ازل در سربرگ برنامه.','contain'],['homeBanner1','۳ ـ تصویر تبلیغاتی صفحه اصلی · کارت اول','تصویر اسلاید تبلیغاتی اول صفحه اصلی.','cover'],['homeBanner2','۴ ـ تصویر تبلیغاتی صفحه اصلی · کارت دوم','تصویر اسلاید تبلیغاتی دوم صفحه اصلی.','cover'],['homeBanner3','۵ ـ تصویر تبلیغاتی صفحه اصلی · کارت سوم','تصویر اسلاید تبلیغاتی سوم صفحه اصلی.','cover'],['homeBanner4','۶ ـ تصویر تبلیغاتی صفحه اصلی · کارت چهارم','تصویر اسلاید تبلیغاتی چهارم صفحه اصلی.','cover'],['appIcon','۷ ـ تصویر آیکون برنامه و مرورگر','پس از ذخیره، پنج فایل PNG آماده ساخته می‌شود: ۱۹۲، ۵۱۲، ماسک‌پذیر ۵۱۲، آیکون Apple با اندازه ۱۸۰ و favicon با اندازه ۱۲۸.','contain']];return '<p class="asrar-muted">مدیریت تصویر سیستم به سبک پنل کافه: انتخاب تصویر از گالری گوشی، پیش‌نمایش، سپس ذخیره و اعمال یک‌جای تصاویر. این بخش دقیقاً همین هفت جایگاه را مدیریت می‌کند.</p><div class="asrar-system-image-grid">'+slots.map(x=>systemImageCard(c,x[0],x[1],x[2],x[3])).join('')+'</div><div class="asrar-card"><button type="button" class="asrar-primary" data-system-save>ذخیره و اعمال همه تصاویر</button><small id="systemImageStatus" class="asrar-muted">پس از انتخاب تصاویر، دکمه ذخیره را بزنید.</small><small class="asrar-muted">پنج فایل آیکون نصب، مرورگر و دستگاه‌های اپل پس از ذخیره ساخته و به‌روزرسانی می‌شوند؛ به‌روزرسانی برنامه‌ای که قبلاً نصب شده به رفتار مرورگر وابسته است.</small></div>'}
function stageSystemImageFile(input){const key=input.dataset.systemImageFile,file=input.files?.[0];input.value='';if(!SYSTEM_IMAGE_KEYS.includes(key)||!file)return;if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size<1||file.size>5242880)return toast('تصویر باید JPG، PNG یا WEBP و حداکثر ۵ مگابایت باشد.',true);const old=pendingSystemImagePreviewUrls.get(key);if(old)URL.revokeObjectURL(old);const url=URL.createObjectURL(file);pendingSystemImageFiles.set(key,file);pendingSystemImagePreviewUrls.set(key,url);const box=layer.querySelector('[data-system-preview="'+key+'"]');if(box)box.innerHTML='<img src="'+esc(url)+'" alt="پیش‌نمایش" style="width:100%;height:100%;object-fit:'+(key==='headerLogo'||key==='appIcon'?'contain':'cover')+'">';const status=layer.querySelector('#systemImageStatus');if(status)status.textContent='تصویر انتخاب شد؛ برای ثبت نهایی، ذخیره و اعمال همه تصاویر را بزنید.'}
function stageSystemImageClear(key){if(!SYSTEM_IMAGE_KEYS.includes(key)||!confirm('تصویر این جایگاه حذف و از برنامه جدا شود؟'))return;const old=pendingSystemImagePreviewUrls.get(key);if(old)URL.revokeObjectURL(old);pendingSystemImagePreviewUrls.delete(key);pendingSystemImageFiles.set(key,null);const box=layer.querySelector('[data-system-preview="'+key+'"]');if(box)box.innerHTML='<span>تصویر ثبت نشده</span>';const status=layer.querySelector('#systemImageStatus');if(status)status.textContent='حذف تصویر انتخاب شد؛ برای ثبت نهایی، ذخیره و اعمال همه تصاویر را بزنید.'}
async function makePwaIconFile(file,size,mode='cover'){
 let source=null,release=()=>{};
 if(typeof createImageBitmap==='function'){source=await createImageBitmap(file);release=()=>source.close?.()}
 else{
  const objectUrl=URL.createObjectURL(file),img=new Image();
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error('خواندن تصویر آیکون ناموفق بود.'));img.src=objectUrl});
  source=img;release=()=>URL.revokeObjectURL(objectUrl);
 }
 try{
  const width=source.width||source.naturalWidth,height=source.height||source.naturalHeight;
  if(!width||!height)throw new Error('ابعاد تصویر آیکون معتبر نیست.');
  const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('ساخت تصویر آیکون ممکن نشد.');
  ctx.fillStyle='#0a0818';ctx.fillRect(0,0,size,size);
  const box=mode==='maskable'?size*.8:size,offset=(size-box)/2,scale=Math.max(box/width,box/height),w=width*scale,h=height*scale;
  ctx.drawImage(source,offset+(box-w)/2,offset+(box-h)/2,w,h);
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(x=>x?resolve(x):reject(new Error('تبدیل تصویر آیکون به PNG ناموفق بود.')),'image/png'));
  return new File([blob],'asrar-'+mode+'-'+size+'.png',{type:'image/png'});
 }finally{release()}
}
async function uploadPwaIconVariant(file,spec){
 const png=await makePwaIconFile(file,spec.size,spec.mode),path='system/'+spec.file;
 const up=await client.storage.from('asrar-assets').upload(path,png,{upsert:true,contentType:'image/png',cacheControl:'0'});
 if(up.error)throw up.error;
 const url=client.storage.from('asrar-assets').getPublicUrl(path).data?.publicUrl;
 if(!url)throw new Error('نشانی عمومی آیکون نصب ساخته نشد.');
 return url;
}
/* Match Kafe's five-file PWA icon pack; generate once when admin saves the icon. */
async function uploadPwaIconVariants(file){
 const specs=[
  {file:'app-icon-192.png',size:192,mode:'cover'},
  {file:'app-icon-512.png',size:512,mode:'cover'},
  {file:'app-icon-maskable-512.png',size:512,mode:'maskable'},
  {file:'apple-touch-icon.png',size:180,mode:'cover'},
  {file:'favicon.png',size:128,mode:'cover'}
 ];
 for(const spec of specs)await uploadPwaIconVariant(file,spec);
}
async function defaultPwaIconFile(){
 if(!window.ASRAR_LOGO_DATA)throw new Error('لوگوی پیش‌فرض برای بازنشانی آیکون نصب در دسترس نیست.');
 const response=await fetch(window.ASRAR_LOGO_DATA);if(!response.ok)throw new Error('خواندن لوگوی پیش‌فرض ناموفق بود.');
 const blob=await response.blob();return new File([blob],'asrar-default-app-icon.jpg',{type:blob.type||'image/jpeg'});
}
async function saveSystemImages(){
 if(!pendingSystemImageFiles.size)return toast('ابتدا تصویرها را انتخاب یا حذف کنید.',true);
 const button=layer.querySelector('[data-system-save]'),status=layer.querySelector('#systemImageStatus'),uploaded=[],entries=[...pendingSystemImageFiles.entries()];
 let contentSaved=false,iconError='';
 if(button){button.disabled=true;button.textContent='در حال ذخیره تصاویر…'}
 if(status)status.textContent='در حال بارگذاری تصاویر و ذخیره تنظیمات…';
 try{
  const bridge=window.ASRAR_MEDIA_CONTENT,c=await bridge.load();c.systemImages=c.systemImages||{};
  for(const [key,file] of entries){
   let url='';
   if(file){const item=await uploadAsrarImage(file,'system');uploaded.push(item);url=item.url}
   if(key==='headerLogo'){c.brand=c.brand||{};c.brand.logo=url}
   else if(key==='registerBanner'||key==='appIcon')c.systemImages[key]=url;
   else{
    const m=key.match(/^homeBanner([1-4])$/),index=m?Number(m[1])-1:-1;
    if(index<0||!c.banners?.[index])throw new Error('جایگاه کارت تبلیغاتی در محتوای سایت موجود نیست.');
    c.banners[index].img=url;
   }
  }
  const ok=await bridge.save(c);if(ok===false)throw new Error('ذخیره محتوای تصویر سیستم تأیید نشد.');
  contentSaved=true;
  const iconChange=entries.find(x=>x[0]==='appIcon');
  if(iconChange){
   try{const source=iconChange[1]||await defaultPwaIconFile();await uploadPwaIconVariants(source)}
   catch(err){iconError=err.message||'به‌روزرسانی آیکون نصب ناموفق بود.'}
  }
  for(const [key] of entries){
   if(key==='appIcon'&&iconError)continue;
   const previewUrl=pendingSystemImagePreviewUrls.get(key);if(previewUrl)URL.revokeObjectURL(previewUrl);
   pendingSystemImagePreviewUrls.delete(key);pendingSystemImageFiles.delete(key);
  }
  toast(iconError?'تصاویر و تنظیمات ذخیره شدند؛ اما آیکون نصب کامل به‌روزرسانی نشد: '+iconError:'تصاویر سیستم ذخیره و اعمال شدند.');
  adminPage('media');
 }catch(err){
  if(!contentSaved){const cleanup=await Promise.all(uploaded.map(x=>cleanupAsrarImage(x.path)));toast('ذخیره تصاویر سیستم ناموفق بود: '+(err.message||'خطای نامشخص')+(cleanup.some(Boolean)?' پاک‌سازی فایل موقت نیز ناموفق بود.':''),true)}
  else toast('تنظیمات ذخیره شد، اما بازخوانی پنل ناموفق بود: '+(err.message||'خطای نامشخص'),true);
 }finally{
  if(button&&button.isConnected){button.disabled=false;button.textContent='ذخیره و اعمال همه تصاویر'}
  if(status&&status.isConnected)status.textContent=iconError?'تصاویر ذخیره شدند؛ آیکون نصب نیازمند تلاش دوباره است.':'ذخیره کامل نشد؛ وضعیت قبلی تصاویر حفظ شد.';
 }
}
async function dalilImagesMarkup(){
 const content=await window.ASRAR_MEDIA_CONTENT.load(),images=content.modalOverrides?.dalilImages||{},files=await listAsrarAssets();
 const groups=[['male','آقایان'],['female','بانوان'],['child','اطفال']];
 const slot=(key,label)=>{
  const url=images[key]||'',preview=safeMediaPreview(url);
  return '<article class="asrar-card asrar-media-slot"><div class="asrar-media-preview">'+(preview?'<img src="'+esc(preview)+'" alt="'+esc(label)+'">':'<span>بدون تصویر</span>')+'</div><div class="asrar-media-info"><b>'+esc(label)+'</b><small>'+(url?'تصویر متصل است':'تصویری انتخاب نشده')+'</small><label class="asrar-secondary asrar-media-pick">انتخاب از گالری گوشی<input type="file" accept="image/jpeg,image/png,image/webp" data-media-upload="dalil" data-media-index="'+key+'" data-media-id=""></label>'+(files.length?'<div class="asrar-media-reuse"><select data-media-existing><option value="">انتخاب فایل موجود</option>'+files.map(file=>'<option value="'+esc(file.path)+'">'+esc(file.name)+' · '+esc(file.path)+'</option>').join('')+'</select><button type="button" class="asrar-secondary" data-media-use="true" data-media-use-kind="dalil" data-media-use-index="'+key+'" data-media-use-id="">اتصال تصویر موجود</button></div>':'')+(url?'<button type="button" class="asrar-danger" data-media-clear="dalil" data-media-index="'+key+'" data-media-id="">حذف از این جایگاه</button>':'')+'</div></article>';
 };
 let html='<p class="asrar-muted">در این بخش فقط ۵۴ جایگاه تصویر دلیل الحیران مدیریت می‌شوند؛ دو تصویر برای هر مرتبه از آقایان، بانوان و اطفال. متن و محاسبات در بخش مودال‌ها باقی می‌مانند.</p>';
 groups.forEach(([group,label])=>{html+='<details class="asrar-card asrar-dalil-image-group"><summary><b>'+label+'</b><small>۹ مرتبه · ۱۸ تصویر</small></summary><div class="asrar-media-grid">';for(let rank=1;rank<=9;rank++)for(let n=1;n<=2;n++){const key=group+'-'+rank+'-'+n;html+=slot(key,label+' · مرتبه '+rank+' · تصویر '+n)}html+='</div></details>'});
 return html;
}
async function updateMediaSlot(kind,index,id,url){
 if(kind==='product'){
  const r=await client.from('asrar_products').update({image_url:url,updated_at:new Date().toISOString()}).eq('id',id).select('id').maybeSingle();
  if(r.error)throw r.error;if(!r.data)throw new Error('محصول برای به‌روزرسانی پیدا نشد.');
  return;
 }
 const bridge=window.ASRAR_MEDIA_CONTENT;if(!bridge?.load||!bridge?.save)throw new Error('پل محتوای سایت در دسترس نیست.');
 const content=await bridge.load();
 if(kind==='brand'){content.brand=content.brand||{};content.brand.logo=url}
 else if(kind==='banner'&&content.banners?.[index])content.banners[index].img=url;
 else if(kind==='dalil'){
  const key=String(index||'');
  if(!/^(male|female|child)-[1-9]-[12]$/.test(key))throw new Error('جایگاه تصویر دلیل الحیران معتبر نیست.');
  content.modalOverrides=content.modalOverrides||{};
  content.modalOverrides.dalilImages=content.modalOverrides.dalilImages||{};
  if(url)content.modalOverrides.dalilImages[key]=url;
  else delete content.modalOverrides.dalilImages[key];
 } else throw new Error('جایگاه تصویر معتبر نیست.');
 await bridge.save(content);
}
async function mediaReferences(path){
 const bridge=window.ASRAR_MEDIA_CONTENT,content=await bridge.load();
 const products=await listAsrarProductsForMedia();
 const refs=[];
 if(content.brand?.logo&&mediaPathUsed(content.brand.logo,path))refs.push('لوگوی برند');
 (content.banners||[]).forEach((x,i)=>{if(mediaPathUsed(x?.img,path))refs.push('بنر '+(i+1))});
 products.forEach(x=>{if(mediaPathUsed(x.image_url,path))refs.push('محصول '+x.title)});
 Object.entries(content.modalOverrides?.dalilImages||{}).forEach(([key,url])=>{if(mediaPathUsed(url,path))refs.push('تصویر دلیل الحیران '+key)});
 Object.entries(content.modalOverrides?.modalImages||{}).forEach(([key,url])=>{if(mediaPathUsed(url,path))refs.push('تصویر کارت مودال '+(Number(key)+1))});
 const serialized=JSON.stringify(content);if((serialized.includes(path)||serialized.includes(encodeURIComponent(path)))&&!refs.length)refs.push('سایر بخش‌های محتوای سایت');
 return refs;
}
async function handleMediaUpload(input){
 const file=input.files?.[0];input.value='';if(!file)return;
 const kind=input.dataset.mediaUpload,index=input.dataset.mediaIndex||'0',id=input.dataset.mediaId||'';
 try{
  const uploaded=await uploadAsrarImage(file,kind==='product'?'products':'dalil');
  
  try{await updateMediaSlot(kind,index,id,uploaded.url);toast('تصویر بارگذاری و به جایگاه متصل شد.');adminPage(kind==='dalil'?'dalil-images':'media')}
  catch(err){const cleanup=await cleanupAsrarImage(uploaded.path);toast('اتصال تصویر ذخیره نشد: '+(err.message||'خطای نامشخص')+(cleanup?' پاک‌سازی فایل موقت ناموفق بود: '+cleanup:' فایل موقت پاک شد.'),true)}
 }catch(err){toast('بارگذاری تصویر انجام نشد: '+(err.message||'خطای نامشخص'),true)}
}
async function updateModalImage(index,url){
 const bridge=window.ASRAR_MEDIA_CONTENT;if(!bridge?.load||!bridge?.save)throw new Error('پل ذخیره تصاویر مودال در دسترس نیست.');
 const content=await bridge.load(),key=String(index??'');
 if(!/^(0|[1-9]\d*)$/.test(key)||!content.modals?.[Number(key)])throw new Error('مودال انتخاب‌شده برای تصویر معتبر نیست.');
 content.modalOverrides=content.modalOverrides||{};content.modalOverrides.modalImages=content.modalOverrides.modalImages||{};
 if(url)content.modalOverrides.modalImages[key]=url;else delete content.modalOverrides.modalImages[key];
 await bridge.save(content);
}
async function handleModalImageUpload(input){
 const file=input.files?.[0];input.value='';if(!file)return;
 const index=input.dataset.modalImageIndex;
 try{
  const uploaded=await uploadAsrarImage(file,'modals');
  try{await updateModalImage(index,uploaded.url);modalEditorDataCache=null;toast('تصویر همین مودال ذخیره شد.');adminPage('modal-content')}
  catch(err){const cleanup=await cleanupAsrarImage(uploaded.path);toast('ذخیره تصویر مودال ناموفق بود: '+(err.message||'خطای نامشخص')+(cleanup?' پاک‌سازی فایل موقت ناموفق بود: '+cleanup:' فایل موقت پاک شد.'),true)}
 }catch(err){toast('بارگذاری تصویر مودال انجام نشد: '+(err.message||'خطای نامشخص'),true)}
}

let selectedModalEditorIndex=0,selectedRamlQuestionId=1,selectedMokashefeHouseId=1,selectedAsmaKey=1,selectedResultType='hamzad',selectedResultNumber=1,modalEditorDataCache=null;
async function modalEditorMarkup(){
 const api=window.ASRAR_MODAL_EDITOR_API;if(!api?.load)throw new Error('ویرایشگر ساختاری مودال‌ها بارگذاری نشده است.');
 const data=modalEditorDataCache||(modalEditorDataCache=await api.load()),modalList=data.modals||[],questionList=data.ramlQuestions||[];
 selectedModalEditorIndex=Math.max(0,Math.min(selectedModalEditorIndex,modalList.length-1));
 const m=api.getModal(selectedModalEditorIndex,{ramlQuestionId:selectedRamlQuestionId,houseId:selectedMokashefeHouseId,asmaKey:selectedAsmaKey}),q=questionList.find(x=>Number(x.id)===Number(selectedRamlQuestionId))||questionList[0];
 if(q)selectedRamlQuestionId=q.id;
 if(m.index===15&&q)m.answers=[{id:'raml_question_'+q.id,title:'پاسخ‌های سؤال: '+q.title,options:q.opts.map((text,i)=>({key:String(i+1),text}))}];
 if(m.index===16)m.answers=[{id:'main',title:'۲۸ پاسخ همزاد قرین',options:(data.hamzadResults||[]).map(x=>({key:String(x.key),text:String(x.value)}))}];
 if(m.index===17){const house=(data.mokashefeHouses||[]).find(x=>Number(x.id)===Number(selectedMokashefeHouseId))||(data.mokashefeHouses||[])[0];if(house){selectedMokashefeHouseId=house.id;m.answers=[{id:'mokashefe_house_'+house.id,title:'متن پاسخ خانه '+house.id,options:['arabicText','persianText','conclusion'].map(key=>({key,text:String(house[key]||'')}))}]}}
 if(m.index===19){const entry=(data.asmaEntries||[]).find(x=>Number(x.key)===Number(selectedAsmaKey))||(data.asmaEntries||[])[0];if(entry){selectedAsmaKey=entry.key;m.answers.push({id:'asma',title:'نام اسماء الحسنی · شماره '+entry.key,options:[{key:String(entry.key),text:String(entry.value)}]})}}
 const modalOptions=modalList.map(x=>'<option value="'+x.index+'" '+(x.index===selectedModalEditorIndex?'selected':'')+'>'+(x.index+1)+'. '+esc(x.title)+'</option>').join('');
 const modalCards=modalList.map(item=>{
  const preview=safeMediaPreview(item.imageUrl),active=item.index===selectedModalEditorIndex;
  return '<button type="button" class="asrar-modal-index-item'+(active?' active':'')+'" data-modal-edit-index="'+item.index+'"><span class="asrar-modal-index-thumb">'+(preview?'<img src="'+esc(preview)+'" alt="تصویر '+esc(item.title)+'">':'<span>تصویر ثبت نشده</span>')+'</span><span class="asrar-modal-index-copy"><b>'+String(item.index+1)+'. '+esc(item.title)+'</b><small>'+esc(item.subtitle||'بدون زیرعنوان')+'</small></span><span class="asrar-modal-index-status">'+(item.imageUrl?'تصویر تنظیم شده':'تصویر تنظیم نشده')+'</span><span class="asrar-modal-index-status" data-modal-vip-status-index="'+item.index+'">'+(item.vipLocked?'VIP 🔒':'آزاد 🔓')+'</span><span class="asrar-modal-index-action">ویرایش متن و تصویر</span></button>';
 }).join('');
 const imageCount=modalList.filter(x=>x.imageUrl).length,modalPreview=safeMediaPreview(m.imageUrl);
 const answerGroups=(m.answers||[]).map(group=>'<section class="asrar-card asrar-modal-answer-group"><h4>'+esc(group.title)+'</h4>'+group.options.map(option=>'<label class="asrar-modal-answer-option"><span>نتیجه '+esc(option.key)+'</span><textarea name="answer_'+esc(group.id)+'_'+esc(option.key)+'" rows="3" maxlength="12000">'+esc(option.text)+'</textarea></label>').join('')+'</section>').join('');
 const qOptions=questionList.map(x=>'<option value="'+x.id+'" '+(Number(x.id)===Number(q?.id)?'selected':'')+'>'+x.id+'. '+esc(x.title)+'</option>').join('');
 const houses=data.mokashefeHouses||[],house=houses.find(x=>Number(x.id)===Number(selectedMokashefeHouseId))||houses[0];if(house)selectedMokashefeHouseId=house.id;
 const houseOptions=houses.map(x=>'<option value="'+x.id+'" '+(Number(x.id)===Number(house?.id)?'selected':'')+'>'+x.id+'. '+esc(x.persianName||x.name)+'</option>').join('');
 const asmaEntries=data.asmaEntries||[],asma=asmaEntries.find(x=>Number(x.key)===Number(selectedAsmaKey))||asmaEntries[0];if(asma)selectedAsmaKey=asma.key;
 const asmaOptions=asmaEntries.map(x=>'<option value="'+x.key+'" '+(Number(x.key)===Number(asma?.key)?'selected':'')+'>'+x.key+' · '+esc(x.value)+'</option>').join('');
 const resultRows=selectedResultType==='hamzad'?(data.hamzadResults||[]):(data.marriageResults||[]),result=resultRows.find(x=>Number(x.key)===Number(selectedResultNumber))||resultRows[0];if(result)selectedResultNumber=result.key;
 const resultOptions=resultRows.map(x=>'<option value="'+x.key+'" '+(Number(x.key)===Number(result?.key)?'selected':'')+'>'+x.key+'</option>').join('');
 return '<p class="asrar-muted">'+modalList.length+' مودال ثبت‌شده در این نسخه · تصویر '+imageCount+' از '+modalList.length+' مودال تنظیم شده است. ابتدا هر مودال را از فهرست زیر انتخاب کنید؛ متن و تصویر هر مورد مستقل و در همین بخش قابل ویرایش است.</p><div class="asrar-card asrar-modal-index-panel"><h3>فهرست همه مودال‌ها · '+modalList.length+' مورد</h3><div class="asrar-modal-index-grid">'+modalCards+'</div></div><div class="asrar-card asrar-modal-editor-card"><label>انتخاب مودال<select id="asrar-modal-content-select">'+modalOptions+'</select></label><form id="asrar-modal-content-form" data-index="'+m.index+'" data-raml-question-id="'+(q?.id||'')+'" data-house-id="'+(selectedMokashefeHouseId||'')+'" data-asma-key="'+(selectedAsmaKey||'')+'" class="asrar-form"><h3>عنوان و راهنمای پنجره</h3><label>عنوان<input name="title" maxlength="100" required value="'+esc(m.title)+'"></label><label>راهنمای مودال<textarea name="guide" rows="5" maxlength="6000">'+esc(m.guide)+'</textarea></label><h3>پاسخ‌ها و گزینه‌های واقعی نتیجه</h3>'+(answerGroups||'<p class="asrar-muted">برای این مودال هنوز بانک پاسخ قابل ویرایش تعریف نشده است.</p>')+'<label class="asrar-card" style="display:flex;align-items:center;gap:10px"><input type="checkbox" name="vip_locked" data-modal-vip-lock="true" data-modal-vip-index="'+m.index+'" '+(m.vipLocked?'checked':'')+' style="width:20px;height:20px;flex:0 0 auto"> <span><b>قفل اشتراکی VIP</b><small style="display:block">با فعال‌کردن این گزینه، فقط کاربر دارای اشتراک فعال می‌تواند محاسبه این مودال را اجرا کند. مدیر همچنان دسترسی دارد.</small></span></label><h3>تصویر کارت این مودال</h3><div class="asrar-card asrar-modal-image-field"><div class="asrar-media-preview">'+(modalPreview?'<img src="'+esc(modalPreview)+'" alt="تصویر مودال">':'<span>تصویری ثبت نشده</span>')+'</div><div class="asrar-media-info"><small>این تصویر در کارت مودال‌ها و بالای پنجره همین مودال نمایش داده می‌شود.</small><label class="asrar-secondary asrar-media-pick">انتخاب تصویر از گالری گوشی<input type="file" accept="image/jpeg,image/png,image/webp" data-modal-image-upload="true" data-modal-image-index="'+m.index+'"></label>'+(m.imageUrl?'<button type="button" class="asrar-danger" data-modal-image-clear="true" data-modal-image-index="'+m.index+'">حذف تصویر این مودال</button>':'')+'</div></div><button class="asrar-primary" type="submit">ذخیره محتوای این مودال</button></form></div><div class="asrar-card"><h3>بانک پرسش‌ها و پاسخ‌های رمل · '+questionList.length+' سؤال</h3><form id="asrar-raml-question-form" class="asrar-form"><label>انتخاب سؤال<select id="asrar-raml-question-select" name="raml_id">'+qOptions+'</select></label><label>متن پرسش<input name="raml_title" maxlength="240" required value="'+esc(q?.title||'')+'"></label><label>۱۶ پاسخ به‌ترتیب نتیجه (هر پاسخ در یک خط)<textarea name="raml_opts" rows="12" required>'+esc((q?.opts||[]).join('\n'))+'</textarea></label><small>برای حفظ منطق محاسبه، دقیقاً ۱۶ پاسخ غیرخالی لازم است.</small><button class="asrar-primary" type="submit">ذخیره پرسش و پاسخ‌ها</button></form></div><div class="asrar-card"><h3>نتایج مکاشفه · '+houses.length+' خانه</h3><form id="asrar-mokashefe-house-form" class="asrar-form"><label>انتخاب خانه<select id="asrar-mokashefe-house-select" name="house_id">'+houseOptions+'</select></label><label>نام داخلی<input name="name" maxlength="500" required value="'+esc(house?.name||'')+'"></label><label>نام فارسی<input name="persianName" maxlength="500" required value="'+esc(house?.persianName||'')+'"></label><label>نام عربی<input name="arabicName" maxlength="500" required value="'+esc(house?.arabicName||'')+'"></label><label>نام خانه عربی<input name="houseArabicName" maxlength="500" required value="'+esc(house?.houseArabicName||'')+'"></label><label>متن عربی<textarea name="arabicText" rows="6" maxlength="12000" required>'+esc(house?.arabicText||'')+'</textarea></label><label>ترجمه فارسی<textarea name="persianText" rows="6" maxlength="12000" required>'+esc(house?.persianText||'')+'</textarea></label><label>خلاصه نتیجه<input name="summary" maxlength="500" required value="'+esc(house?.summary||'')+'"></label><label>نتیجه کوتاه<input name="shortResult" maxlength="500" required value="'+esc(house?.shortResult||'')+'"></label><label>جمع‌بندی<textarea name="conclusion" rows="4" maxlength="12000" required>'+esc(house?.conclusion||'')+'</textarea></label><button class="asrar-primary" type="submit">ذخیره متن این خانه</button></form></div><div class="asrar-card"><h3>بانک اسماء الحسنی · '+asmaEntries.length+' مدخل</h3><form id="asrar-asma-entry-form" class="asrar-form"><label>شماره اسم<select id="asrar-asma-key-select" name="asma_key">'+asmaOptions+'</select></label><label>نام عربی<input name="asma_value" maxlength="100" required value="'+esc(asma?.value||'')+'"></label><button class="asrar-primary" type="submit">ذخیره نام</button></form></div><div class="asrar-card"><h3>متن نتایج همزاد و ازدواج/جدایی</h3><form id="asrar-result-text-form" class="asrar-form"><label>بانک پاسخ<select id="asrar-result-type-select" name="result_type"><option value="hamzad" '+(selectedResultType==='hamzad'?'selected':'')+'>همزاد قرین · ۲۸ پاسخ</option><option value="marriageSeparation" '+(selectedResultType==='marriageSeparation'?'selected':'')+'>ازدواج یا جدایی · ۲۸ پاسخ</option></select></label><label>شماره نتیجه<select id="asrar-result-number-select" name="result_number">'+resultOptions+'</select></label><label>متن پاسخ<input name="result_value" maxlength="1000" required value="'+esc(result?.value||'')+'"></label><button class="asrar-primary" type="submit">ذخیره متن پاسخ</button></form></div>';
}
function setNestedContentValue(root,path,value){
 const parts=String(path).split('.');let target=root;
 for(let i=0;i<parts.length-1;i++){const key=/^\\d+$/.test(parts[i])?Number(parts[i]):parts[i];if(target[key]===undefined||target[key]===null)throw new Error('مسیر محتوایی معتبر نیست: '+path);target=target[key]}
 const last=parts[parts.length-1],key=/^\\d+$/.test(last)?Number(last):last;if(target[key]===undefined)throw new Error('فیلد محتوایی ناشناخته است: '+path);target[key]=value;
}
async function contentEditorMarkup(){
 if(!window.ASRAR_MEDIA_CONTENT?.load)throw new Error('پل ارتباطی محتوای سایت بارگذاری نشده است؛ صفحه را تازه‌سازی کنید.');
 const c=await window.ASRAR_MEDIA_CONTENT.load(),brand=c.brand||{},acts=c.acts||{},welcome=c.welcome||{},ann=c.ann||{},settings=c.set||{};
 const input=(label,path,value,attrs='')=>'<label>'+esc(label)+'<input name="'+esc(path)+'" value="'+esc(value??'')+'" '+attrs+'></label>';
 const area=(label,path,value,attrs='')=>'<label>'+esc(label)+'<textarea name="'+esc(path)+'" '+attrs+'>'+esc(value??'')+'</textarea></label>';
 const select=(label,path,value,options)=>'<label>'+esc(label)+'<select name="'+esc(path)+'">'+options.map(o=>'<option value="'+esc(o[0])+'" '+(String(value)===String(o[0])?'selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select></label>';
 const pageOptions=[['shop','فروشگاه'],['cafe','اشتراک و پیام‌ها'],['istk','مودال‌ها'],['comm','دعاها و اذکار']];
 const banners=(c.banners||[]).map((x,i)=>'<div class="asrar-card"><h4>بنر '+(i+1)+'</h4>'+area('عنوان بنر','banners.'+i+'.t',x.t,'rows="2"')+area('متن بنر','banners.'+i+'.p',x.p,'rows="3"')+input('متن دکمه','banners.'+i+'.b',x.b)+select('مقصد دکمه','banners.'+i+'.go',x.go,pageOptions)+'<small>تصویر این کارت از بخش «مدیریت تصویر سیستم» تنظیم می‌شود.</small></div>').join('');
 const quick=(c.quick||[]).map((x,i)=>'<div class="asrar-card"><h4>کارت سریع '+(i+1)+'</h4>'+input('عنوان','quick.'+i+'.t',x.t)+input('زیرعنوان','quick.'+i+'.s',x.s)+select('مقصد','quick.'+i+'.pg',x.pg,pageOptions)+'</div>').join('');
 const zekrs=(c.zekrs||[]).map((x,i)=>'<div class="asrar-card"><h4>'+(esc(x.day||('روز '+(i+1))) )+'</h4>'+input('نام روز','zekrs.'+i+'.day',x.day,'readonly')+area('متن ذکر','zekrs.'+i+'.z',x.z,'rows="3"')+area('ترجمه','zekrs.'+i+'.tr',x.tr,'rows="2"')+area('اعمال روز','zekrs.'+i+'.am',x.am,'rows="3"')+'</div>').join('');
 const notes=(c.notes||[]).map((x,i)=>'<div class="asrar-card"><h4>کارت معرفی '+(i+1)+'</h4>'+input('عنوان','notes.'+i+'.t',x.t)+area('متن','notes.'+i+'.p',x.p,'rows="3"')+'</div>').join('');
 const duas=(c.duas||[]).map((x,i)=>'<div class="asrar-card"><h4>دعا و ذکر '+(i+1)+'</h4>'+input('عنوان','duas.'+i+'.t',x.t)+area('متن','duas.'+i+'.b',x.b,'rows="5"')+'</div>').join('');
 const pages=Object.entries(c.pages||{}).map(([key,x])=>'<div class="asrar-card"><h4>صفحه '+esc(key)+'</h4>'+input('عنوان','pages.'+key+'.t',x.t)+area('متن','pages.'+key+'.b',x.b,'rows="3"')+'</div>').join('');
 const onOptions=[['1','نمایش فعال'],['0','خاموش']];
 return '<div class="asrar-card"><p class="asrar-muted">این ویرایشگر، متن‌های اصلی سایت را از همان محتوای مشترک `site_content` می‌خواند و ذخیره می‌کند. تصاویر سیستم در بخش «مدیریت تصویر سیستم» و متن/راهنمای '+(c.modals||[]).length+' مودال در ویرایشگر مودال‌ها مدیریت می‌شوند.</p><div class="asrar-card-side"><button type="button" data-admin-tab="media">مدیریت تصویر سیستم</button><button type="button" data-admin-tab="modal-content">ویرایش '+(c.modals||[]).length+' مودال</button></div></div><form id="asrar-site-content-form" class="asrar-form"><details class="asrar-card" open><summary>هویت و برند</summary>'+input('نام برند','brand.name',brand.name,'required maxlength="100"')+input('زیرعنوان برند','brand.sub',brand.sub,'maxlength="180"')+input('شناسه تلگرام برند','brand.tg',brand.tg,'maxlength="100"')+'<small>تصویر لوگوی هدر از بخش «مدیریت تصویر سیستم» تنظیم می‌شود.</small>'+input('عنوان بخش فروشگاه','secT',c.secT,'required maxlength="100"')+input('متن مشاهده همه','all',c.all,'maxlength="80"')+'</details><details class="asrar-card"><summary>بنرهای صفحه اصلی · '+(c.banners||[]).length+'</summary>'+banners+'</details><details class="asrar-card"><summary>کارت‌های دسترسی سریع · '+(c.quick||[]).length+'</summary>'+quick+'</details><details class="asrar-card"><summary>اذکار و اعمال هفتگی · '+(c.zekrs||[]).length+'</summary>'+zekrs+'</details><details class="asrar-card"><summary>متن‌های معرفی و پیشنهادها · '+(c.notes||[]).length+'</summary>'+notes+'</details><details class="asrar-card"><summary>دعاها و اذکار متنی · '+(c.duas||[]).length+'</summary>'+duas+'</details><details class="asrar-card"><summary>متن صفحات ثابت · '+Object.keys(c.pages||{}).length+'</summary>'+pages+'</details><details class="asrar-card"><summary>اعمال امروز، ارتباط و اطلاعات کانال</summary>'+input('عنوان اعمال','acts.title',acts.title)+input('عنوان تاریخ','acts.dateT',acts.dateT)+input('اختلاف ساعت','acts.hOff',acts.hOff,'type="number" min="-24" max="24" step="1" data-content-type="number"')+input('عنوان ذکر روز','acts.zekrT',acts.zekrT)+input('عنوان پیشنهاد مدیریت','acts.recT',acts.recT)+area('متن پیشنهاد مدیریت','acts.recB',acts.recB,'rows="3"')+input('عنوان ارتباط با ما','acts.contT',acts.contT)+area('متن ارتباط با ما','acts.contB',acts.contB,'rows="3"')+input('تلفن پشتیبانی','acts.phone',acts.phone,'maxlength="20"')+input('عنوان مشخصات کانال','acts.chT',acts.chT)+input('شناسه تلگرام','acts.tg',acts.tg)+input('نشانی سایت','acts.site',acts.site)+input('شناسه اینستاگرام','acts.ig',acts.ig)+'</details><details class="asrar-card"><summary>پنجره خوش‌آمدگویی</summary>'+select('وضعیت','welcome.on',welcome.on,onOptions)+input('عنوان','welcome.t',welcome.t)+area('متن','welcome.b',welcome.b,'rows="6"')+input('متن دکمه','welcome.btn',welcome.btn)+'</details><details class="asrar-card"><summary>اعلان ویژه</summary>'+select('وضعیت','ann.on',ann.on,onOptions)+input('عنوان','ann.t',ann.t)+area('متن','ann.b',ann.b,'rows="4"')+input('متن دکمه','ann.btn',ann.btn)+'</details><details class="asrar-card"><summary>تنظیمات نمایش و پابرگ</summary>'+input('متن پابرگ','foot',c.foot,'maxlength="200"')+input('تعداد اسلاید','set.slide',settings.slide,'type="number" min="1" max="20" step="1" data-content-type="number"')+input('تعداد کارت','set.cards',settings.cards,'type="number" min="1" max="20" step="1" data-content-type="number"')+select('جایگاه لوگو','set.logoPos',settings.logoPos,[['l','چپ'],['r','راست']])+input('اندازه لوگو','set.logoSize',settings.logoSize,'type="number" min="16" max="96" step="1" data-content-type="number"')+'</details><button class="asrar-primary" type="submit">ذخیره همه محتوای سایت</button></form>';
}
async function adminPage(tab){
if(!S.admin)return gateView('admin');
if(tab!=='modal-content')modalEditorDataCache=null;
const tabs=[['dashboard','نمای کلی'],['media','مدیریت تصویر سیستم'],['modal-content','محتوای مودال‌ها'],['dalil-images','تصاویر دلیل الحیران'],['products','محصولات و موجودی'],['orders','سفارش‌ها'],['plans','قیمت اشتراک'],['subreqs','فیش اشتراک'],['discounts','کدهای تخفیف'],['users','کاربران و دسترسی'],['support','پیام‌ها'],['notifications','اعلان‌ها'],['payments','تنظیمات پرداخت'],['content','محتوا']];
const moneyText=v=>money(v==null?0:v);
const dateText=v=>v?new Date(v).toLocaleString('fa-IR'):'هنوز ثبت نشده';
const fail=(r,label)=>{if(r?.error)throw new Error(label+': '+r.error.message);return r};
frame('کنترل پنل مدیریت','<p class="asrar-muted">در حال بارگذاری بخش مدیریت…</p>');
try{
let body='';
if(tab==='media'){body=await systemImagePanelMarkup();}
else if(tab==='dalil-images'){body=await dalilImagesMarkup();}
 else if(tab==='modal-content'){body=await modalEditorMarkup();}
else if(tab==='dashboard'){
const [u,o,r,m,p,w,n]=await Promise.all([
client.from('profiles').select('id',{count:'exact',head:true}),
client.from('asrar_orders').select('id',{count:'exact',head:true}),
client.from('asrar_subscription_requests').select('id',{count:'exact',head:true}).eq('status','pending'),
client.from('asrar_support_threads').select('id',{count:'exact',head:true}).neq('status','closed'),
client.from('asrar_products').select('id',{count:'exact',head:true}).eq('is_active',true),
client.from('asrar_user_subscriptions').select('expires_at,status').eq('status','active').gt('expires_at',new Date().toISOString()),
client.from('asrar_notifications').select('id',{count:'exact',head:true}).eq('recipient_role','admin').is('read_at',null)
]);
[u,o,m,p,n].forEach((x,i)=>fail(x,['کاربران','سفارش‌ها','گفت‌وگوها','محصولات','اعلان‌ها'][i]));
const pendingSubs=r.error?null:(r.count||0);
const activeSubs=w.error?null:(w.data||[]).length;
body='<div class="asrar-admin-stats"><div><b>'+(u.count||0)+'</b><small>کاربران</small></div><div><b>'+(o.count||0)+'</b><small>سفارش‌ها</small></div><div><b>'+(r.count||0)+'</b><small>فیش اشتراک در انتظار</small></div><div><b>'+(m.count||0)+'</b><small>گفت‌وگوهای باز</small></div><div><b>'+(p.count||0)+'</b><small>محصول فعال</small></div><div><b>'+activeSubs+'</b><small>اشتراک فعال</small></div><div><b>'+(n.count||0)+'</b><small>اعلان خوانده‌نشده</small></div></div><div class="asrar-row"><b>دسترسی سریع</b><button data-admin-tab="subreqs">فیش‌های اشتراک</button><button data-admin-tab="support">پیام‌های کاربران</button><button data-admin-tab="orders">سفارش‌ها</button></div><p class="asrar-muted">آمار از داده‌های زنده پایگاه داده خوانده شده است.</p>';
}
else if(tab==='products'){
const r=fail(await client.from('asrar_products').select('*').order('sort_order').order('created_at',{ascending:false}),'دریافت محصولات');
const productRows=r.data||[],productIds=productRows.map(x=>x.id);
const orderRows=productIds.length?fail(await client.from('asrar_orders').select('product_id').in('product_id',productIds),'دریافت سابقه سفارش محصولات'):{data:[]};
const orderCounts=new Map();(orderRows.data||[]).forEach(x=>orderCounts.set(x.product_id,(orderCounts.get(x.product_id)||0)+1));
body='<form id="asrar-product-add" class="asrar-form"><h3 id="asrar-product-form-title">افزودن محصول</h3><input type="hidden" name="product_id" value=""><input type="hidden" name="image_url" value=""><label>نام محصول<input name="title" maxlength="160" required></label><label>توضیحات، ویژگی‌ها و نکات مثبت محصول (نمایش در «مشاهده جزئیات»)<textarea name="description" maxlength="5000" placeholder="شرح کامل محصول، ویژگی‌ها، مزایا و نکات مهم را بنویسید."></textarea></label><label>قیمت اصلی (تومان؛ برای حذف قیمت از نمایش عدد صفر وارد کنید)<input name="price" type="number" min="0" step="1" required></label><label>قیمت با تخفیف (اختیاری)<input name="sale_price" type="number" min="0" step="1"></label><label>موجودی<input name="stock" type="number" min="0" step="1" value="0" required></label><label>ترتیب نمایش<input name="sort_order" type="number" step="1" value="0"></label><label>تصویر محصول از گالری گوشی<input id="asrar-product-image-file" name="image_file" type="file" accept="image/jpeg,image/png,image/webp"></label><button type="button" class="asrar-secondary" data-product-clear-image>حذف تصویر از محصول</button><img id="asrar-product-image-preview" alt="پیش‌نمایش تصویر محصول" style="display:none;width:100%;max-height:190px;object-fit:contain;border-radius:12px;border:1px solid #c29b38;background:#101827"><small id="asrar-product-image-note">حداکثر ۵ مگابایت؛ JPG، PNG یا WEBP. حذف محصول دارای سفارش برای حفظ سابقه مسدود است؛ چنین محصولی را می‌توان بایگانی کرد.</small><div class="asrar-row"><button class="asrar-primary" type="submit">ذخیره محصول</button><button class="asrar-secondary" type="button" data-product-reset>پاک کردن فرم</button></div></form>';
body+=productRows.map(p=>{
 const orderCount=orderCounts.get(p.id)||0;
 return '<article class="asrar-card"><div><b>'+esc(p.title)+'</b><p>'+moneyText(p.price)+' تومان'+(Number(p.sale_price)>0&&Number(p.sale_price)<Number(p.price)?' · تخفیف '+moneyText(p.sale_price)+' تومان':'')+' · موجودی '+moneyText(p.stock)+'</p><small>'+(p.is_active?'فعال':'بایگانی/غیرفعال')+' · ترتیب '+p.sort_order+' · سفارش‌های مرتبط '+moneyText(orderCount)+'</small></div><div class="asrar-card-side">'+(p.image_url?'<img src="'+esc(p.image_url)+'" alt="" style="width:54px;height:54px;object-fit:cover;border-radius:8px">':'<small>بدون تصویر</small>')+'<button data-product-image="'+p.id+'">تصویر</button><button data-edit-product="'+p.id+'">ویرایش</button><button data-toggle-product="'+p.id+'" data-active="'+p.is_active+'">'+(p.is_active?'بایگانی':'فعال‌سازی')+'</button>'+(orderCount===0?'<button class="asrar-danger" data-delete-product="'+p.id+'">حذف امن</button>':'<button class="asrar-secondary" type="button" disabled title="به دلیل وجود سفارش، حذف محصول مجاز نیست.">حفظ سابقه سفارش</button>')+'</div></article>';
}).join('')||'<p class="asrar-muted">هنوز محصولی ثبت نشده است.</p>';
}
else if(tab==='orders'){
const r=fail(await client.from('asrar_orders').select('*').order('created_at',{ascending:false}).limit(150),'دریافت سفارش‌ها');
body=(r.data||[]).map(o=>'<article class="asrar-card"><div><b>'+esc(o.product_title)+'</b><p>'+esc(o.customer_name)+' · '+esc(o.customer_phone)+'</p><small>'+esc(o.order_number||o.id)+' · '+new Date(o.created_at).toLocaleString('fa-IR')+'</small><p>'+esc(o.shipping_address||'نشانی ثبت نشده')+'</p>'+(o.notes?'<p>توضیحات: '+esc(o.notes)+'</p>':'')+(o.admin_note?'<p>یادداشت مدیر: '+esc(o.admin_note)+'</p>':'')+'</div><div class="asrar-card-side"><b>'+moneyText(o.total_amount)+' تومان</b><span class="asrar-status">'+esc(o.status)+' / '+esc(o.payment_status)+'</span><small>تعداد: '+moneyText(o.quantity)+' · روش پرداخت: '+esc(o.payment_method||'ثبت‌نشده')+'</small>'+(o.discount_code?'<small>تخفیف: '+esc(o.discount_code)+' · '+moneyText(o.discount_amount)+' تومان</small>':'')+(o.receipt_url?'<button data-receipt="'+esc(o.receipt_url)+'">مشاهده رسید</button>':'<small>بدون رسید</small>')+(o.status==='new'?'<button data-order-status="'+o.id+'" data-status="reviewing">شروع بررسی</button>':'')+(o.status==='new'||o.status==='reviewing'?'<button data-order="'+o.id+'" data-decision="approved">تأیید سفارش</button><button data-order="'+o.id+'" data-decision="rejected">رد سفارش</button>':'')+(o.status==='approved'?'<button data-order-status="'+o.id+'" data-status="completed">ثبت تکمیل سفارش</button>':'')+'</div></article>').join('')||'<p class="asrar-muted">سفارشی ثبت نشده است.</p>';
}
else if(tab==='plans'){
 const r=fail(await client.from('asrar_subscription_plans').select('id,title,price,duration_days,is_active,sort_order').order('sort_order'),'دریافت قیمت اشتراک');
 const period=days=>({30:'یک‌ماهه',90:'سه‌ماهه',180:'شش‌ماهه',365:'یک‌ساله'}[Number(days)]||((Number(days)||0)+' روز'));
 body='<p class="asrar-muted">قیمت‌ها به تومان هستند. مدت هر طرح از ستون duration_days خوانده می‌شود و در این صفحه تغییر نمی‌کند.</p>'+(r.data||[]).map(x=>'<form class="asrar-form asrar-plan-price"><input type="hidden" name="id" value="'+esc(x.id)+'"><b>'+esc(x.title)+' · '+period(x.duration_days)+'</b><label>قیمت تومان<input name="price" type="number" min="0" step="1" value="'+Number(x.price)+'" required></label><small>'+(x.is_active?'فعال':'غیرفعال')+'</small><button class="asrar-primary">ذخیره قیمت</button></form>').join('')||'<p class="asrar-error">طرح اشتراکی ثبت نشده است.</p>';
}
else if(tab==='subreqs'){
const r=fail(await client.from('asrar_subscription_requests').select('*').order('created_at',{ascending:false}).limit(80),'دریافت فیش اشتراک');
const ids=[...new Set((r.data||[]).map(x=>x.user_id))];
const profiles=ids.length?await client.from('profiles').select('id,name,phone').in('id',ids):{data:[]};
const byId=new Map((profiles.data||[]).map(x=>[x.id,x]));
body=(r.data||[]).map(x=>{const u=byId.get(x.user_id)||{};return '<article class="asrar-card"><div><b>'+esc(x.plan_title)+'</b><p>'+moneyText(x.amount)+' تومان · '+esc(x.status)+'</p><small>'+esc(u.name||'')+' · '+esc(u.phone||'')+' · '+new Date(x.created_at).toLocaleString('fa-IR')+'</small>'+(x.payment_reference?'<p>پیگیری: '+esc(x.payment_reference)+'</p>':'')+'</div><div class="asrar-card-side">'+(x.receipt_url?'<button type="button" data-receipt="'+esc(x.receipt_url)+'">دیدن فیش</button>':'<small>فیش نیست</small>')+(x.status==='pending'?'<button type="button" data-approve-sub="'+x.id+'">تأیید</button><button type="button" data-reject-sub="'+x.id+'">رد</button>':'')+'</div></article>'}).join('')||'<p class="asrar-muted">فیشی نیست.</p>';
}
else if(tab==='packages'){
const r=fail(await client.from('asrar_coin_packages').select('*').order('sort_order').order('created_at',{ascending:false}),'دریافت بسته‌های سکه');
body='<p class="asrar-muted">بسته‌های دارای برچسب «آزمایشی» فقط برای تکمیل و آزمون جریان خرید هستند؛ قیمت، تعداد سکه و هدیه هر بسته از همین بخش قابل ویرایش است. بسته‌ای که سابقه درخواست خرید دارد حذف نمی‌شود و باید بایگانی شود.</p><form id="asrar-package-add" class="asrar-form"><input type="hidden" name="package_id"><h3 id="asrar-package-form-title">ساخت بسته سکه</h3><label>عنوان<input name="title" required maxlength="120"></label><label>توضیحات<input name="description" maxlength="500"></label><label>تعداد سکه<input name="coins" type="number" min="1" step="1" required></label><label>سکه هدیه<input name="bonus_coins" type="number" min="0" step="1" value="0"></label><label>قیمت<input name="price" type="number" min="0" step="0.01" required></label><label>واحد پول<select name="currency"><option value="IRT" selected>تومان</option><option value="IRR">ریال</option></select></label><label>ترتیب نمایش<input name="sort_order" type="number" step="1" value="0"></label><button class="asrar-primary" type="submit">ثبت بسته</button><button type="button" class="asrar-secondary" data-package-reset>پاک‌کردن فرم</button></form>';
body+=(r.data||[]).map(p=>'<div class="asrar-row"><div><b>'+esc(p.title)+'</b><small>'+moneyText(p.coins)+' سکه + '+moneyText(p.bonus_coins)+' هدیه · '+moneyText(p.price)+' '+(p.currency==='IRR'?'ریال':'تومان')+' · '+(p.is_active?'فعال':'بایگانی‌شده')+'</small></div><div class="asrar-card-side"><button type="button" data-edit-package="'+p.id+'">ویرایش</button><button type="button" data-toggle-package="'+p.id+'" data-active="'+p.is_active+'">'+(p.is_active?'بایگانی':'فعال‌سازی')+'</button><button type="button" class="asrar-danger" data-delete-package="'+p.id+'">حذف امن</button></div></div>').join('')||'<p class="asrar-muted">بسته‌ای تعریف نشده است.</p>';
}
else if(tab==='requests'){
const r=fail(await client.from('asrar_coin_purchase_requests').select('*').order('created_at',{ascending:false}).limit(150),'دریافت درخواست‌های سکه');
const ids=[...new Set((r.data||[]).map(x=>x.user_id))];
const people=ids.length?fail(await client.from('profiles').select('id,name,phone').in('id',ids),'دریافت مشخصات خریداران'):{data:[]};
const byId=new Map((people.data||[]).map(x=>[x.id,x]));
body=(r.data||[]).map(x=>{const p=byId.get(x.user_id)||{};return '<article class="asrar-card"><div><b>'+esc(x.package_title)+'</b><p>'+moneyText(x.coins+x.bonus_coins)+' سکه · '+moneyText(x.amount)+' تومان</p><small>کاربر: '+esc(p.name||'کاربر')+' · '+esc(p.phone||'')+' · '+new Date(x.created_at).toLocaleString('fa-IR')+'</small>'+(x.payment_reference?'<p>شناسه پرداخت: '+esc(x.payment_reference)+'</p>':'')+(x.admin_note?'<p>یادداشت: '+esc(x.admin_note)+'</p>':'')+'</div><div class="asrar-card-side">'+(x.receipt_path?'<button data-receipt="'+esc(x.receipt_path)+'">مشاهده رسید</button>':'<small>رسید ثبت نشده</small>')+(x.status==='pending'?'<button data-review="'+x.id+'" data-decision="approved" '+(!x.receipt_path?'disabled':'')+'>تأیید و واریز سکه</button><button data-review="'+x.id+'" data-decision="rejected">رد درخواست</button>':'<span>'+esc(x.status)+'</span>')+'</div></article>'}).join('')||'<p class="asrar-muted">درخواستی ثبت نشده است.</p>';
}
else if(tab==='discounts'){
const r=fail(await client.from('asrar_discount_codes').select('*').order('created_at',{ascending:false}),'دریافت کدهای تخفیف');
body='<p class="asrar-muted">کدهای دارای سابقه سفارش حذف نمی‌شوند؛ غیرفعال‌سازی آن‌ها بایگانی امن است. شمارنده استفاده فقط توسط تراکنش ثبت سفارش و چرخه لغو/رد سفارش در دیتابیس مدیریت می‌شود.</p><form id="asrar-discount-add" class="asrar-form"><input type="hidden" name="discount_id"><input type="hidden" name="used_count" value="0"><input type="hidden" name="original_code"><h3 id="asrar-discount-form-title">ساخت کد تخفیف</h3><label>کد تخفیف<input name="code" required maxlength="60" pattern="[A-Za-z0-9_-]{3,60}" autocomplete="off"></label><label>نوع تخفیف<select name="type"><option value="percent">درصدی</option><option value="fixed">مبلغ ثابت (تومان)</option></select></label><label>مقدار تخفیف<input name="value" type="number" min="0.01" step="0.01" required></label><label>حداکثر استفاده (اختیاری)<input name="max_uses" type="number" min="1" step="1"></label><label>شروع اعتبار (اختیاری)<input name="starts_at" type="datetime-local"></label><label>پایان اعتبار (اختیاری)<input name="expires_at" type="datetime-local"></label><button class="asrar-primary" type="submit">ثبت کد</button><button type="button" class="asrar-secondary" data-discount-reset>پاک‌کردن فرم</button><small id="asrar-discount-code-lock-note">کد تخفیف پس از ثبت سفارش، برای حفظ سابقه سفارش‌ها قابل تغییر نیست.</small></form>';
body+=(r.data||[]).map(x=>'<div class="asrar-row"><div><b>'+esc(x.code)+'</b><small>'+(x.discount_type==='percent'?moneyText(x.discount_value)+'٪':moneyText(x.discount_value)+' تومان')+' · '+x.used_count+'/'+(x.max_uses||'∞')+' استفاده · '+(x.is_active?'فعال':'بایگانی‌شده')+'</small></div><div class="asrar-card-side"><button type="button" data-edit-discount="'+x.id+'">ویرایش</button><button type="button" data-toggle-discount="'+x.id+'" data-active="'+x.is_active+'">'+(x.is_active?'بایگانی':'فعال‌سازی')+'</button></div></div>').join('')||'<p class="asrar-muted">کد تخفیفی تعریف نشده است.</p>';
}
else if(tab==='costs'){
const r=fail(await client.from('asrar_modal_costs').select('*').order('modal_key'),'دریافت تعرفه مودال‌ها');
const count=25;
const rows=Array.from({length:count},(_,i)=>{const key='modal_'+i,x=(r.data||[]).find(z=>z.modal_key===key),title=x?.title||('ابزار '+(i+1));return {key,title,cost:x?.coin_cost??0,active:x?.is_active??false,missing:!x}});
const requestCost=(r.data||[]).find(z=>z.modal_key==='request_display');
body='<p class="asrar-muted">تعرفه‌های فعلی نمونه آزمایشی‌اند و قیمت نهایی فروش نیستند. هزینه هر بار محاسبه برای هر مودال و عملیات مستقل قابل تغییر و فعال/غیرفعال‌سازی است.</p><div class="asrar-cost-list">'+[...rows,{key:'request_display',title:'نمایش درخواست',cost:requestCost?.coin_cost??0,active:requestCost?.is_active??false,missing:!requestCost}].map(x=>'<label><span>'+esc(x.title)+(x.missing?' · تعریف‌نشده':'')+'</span><input type="number" min="0" step="1" data-cost="'+x.key+'" data-cost-title="'+esc(x.title)+'" value="'+x.cost+'"><input type="checkbox" data-cost-active="'+x.key+'" '+(x.active?'checked':'')+'>فعال</label>').join('')+'</div><button class="asrar-primary" data-save-costs>ذخیره تعرفه‌ها</button>';
}
else if(tab==='ledger'){
const r=fail(await client.from('asrar_coin_ledger').select('*').order('created_at',{ascending:false}).limit(150),'دریافت گردش سکه');
const ids=[...new Set((r.data||[]).map(x=>x.user_id))];
const people=ids.length?fail(await client.from('profiles').select('id,name,phone').in('id',ids),'دریافت مشخصات کاربران'):{data:[]};
const byId=new Map((people.data||[]).map(x=>[x.id,x]));
body=(r.data||[]).map(x=>{const p=byId.get(x.user_id)||{};return '<div class="asrar-row"><div><b>'+esc(x.description||x.entry_type)+'</b><small>کاربر: '+esc(p.name||'کاربر')+' · '+esc(p.phone||'')+' · '+new Date(x.created_at).toLocaleString('fa-IR')+'</small></div><div class="asrar-card-side"><b>'+(Number(x.amount)>0?'+':'')+moneyText(x.amount)+' سکه</b><small>مانده پس از تراکنش: '+moneyText(x.balance_after)+'</small></div></div>'}).join('')||'<p class="asrar-muted">تراکنشی ثبت نشده است.</p>';
}
else if(tab==='users'){
const r=fail(await client.from('profiles').select('id,name,phone,role,registered_at,last_login_at').order('registered_at',{ascending:false}).limit(50),'دریافت فهرست کاربران');
body='<form id="asrar-user-search" class="asrar-form"><h3>جست‌وجوی کاربر</h3><label>شماره تلفن کاربر<input name="phone" inputmode="numeric" required placeholder="09…"></label><button class="asrar-primary">جستجو</button></form><div id="asrar-user-result"></div><h3>آخرین کاربران ثبت‌نام‌شده</h3>';
body+=(r.data||[]).map(u=>'<div class="asrar-row"><div><b>'+esc(u.name)+'</b><small>'+esc(u.phone)+' · '+esc(u.role)+' · ثبت‌نام '+dateText(u.registered_at)+' · آخرین ورود '+dateText(u.last_login_at)+'</small></div><button data-user-phone="'+esc(u.phone)+'">مدیریت حساب</button></div>').join('')||'<p class="asrar-muted">کاربری ثبت نشده است.</p>';
}
else if(tab==='support'){
const [r,n]=await Promise.all([
client.from('asrar_support_threads').select('*').order('updated_at',{ascending:false}).limit(150),
client.from('asrar_notifications').select('thread_id',{count:'exact',head:true}).eq('recipient_role','admin').is('read_at',null)
]);
fail(r,'دریافت گفت‌وگوها');fail(n,'دریافت اعلان‌های پشتیبانی');
const ids=[...new Set((r.data||[]).map(t=>t.user_id))];
const people=ids.length?fail(await client.from('profiles').select('id,name,phone').in('id',ids),'دریافت مشخصات کاربران'):{data:[]};
const peopleById=new Map((people.data||[]).map(x=>[x.id,x]));
body='<div class="asrar-row"><b>درخواست‌های کاربران</b><span class="asrar-status">'+(n.count||0)+' پیام خوانده‌نشده</span><button data-admin-tab="notifications">مشاهده اعلان‌ها</button></div>';
body+=(r.data||[]).map(t=>{const p=peopleById.get(t.user_id)||{};return '<div class="asrar-row"><div><b>'+esc(t.subject)+'</b><small>'+esc(p.name||'کاربر')+' · '+esc(p.phone||'')+' · '+esc(t.status)+' · '+new Date(t.updated_at).toLocaleString('fa-IR')+'</small></div><button data-thread="'+t.id+'">باز کردن گفت‌وگو</button></div>'}).join('')||'<p class="asrar-muted">گفت‌وگویی ثبت نشده است.</p>';
}
else if(tab==='notifications'){
const r=fail(await client.from('asrar_notifications').select('*').eq('recipient_role','admin').order('created_at',{ascending:false}).limit(150),'دریافت اعلان‌ها');
body=(r.data||[]).map(n=>'<article class="asrar-row"><div><b>'+esc(n.title)+'</b><p>'+esc(n.body)+'</p><small>'+new Date(n.created_at).toLocaleString('fa-IR')+' · '+(n.read_at?'خوانده‌شده':'جدید')+'</small></div><button data-notification-thread="'+n.thread_id+'" data-notification-id="'+n.id+'">رفتن به گفتگو</button></article>').join('')||'<p class="asrar-muted">اعلان جدیدی وجود ندارد.</p>';
}
else if(tab==='payments'){
const r=fail(await client.from('asrar_payment_settings').select('*').eq('id',true).maybeSingle(),'دریافت تنظیمات پرداخت'),x=r.data||{};
body='<form id="asrar-payment-form" class="asrar-form"><label>عنوان پرداخت<input name="payment_title" required maxlength="100" value="'+esc(x.payment_title||'پرداخت کارت به کارت')+'"></label><label>صاحب حساب<input name="account_holder" maxlength="100" value="'+esc(x.account_holder||'')+'"></label><label>شماره کارت<input name="card_number" inputmode="numeric" maxlength="19" value="'+esc(x.card_number||'')+'"></label><label>شبا<input name="iban" maxlength="26" value="'+esc(x.iban||'')+'"></label><label>راهنمای پرداخت<textarea name="instructions" maxlength="2000">'+esc(x.instructions||'')+'</textarea></label><label>تلفن پشتیبانی<input name="support_phone" inputmode="tel" maxlength="20" value="'+esc(x.support_phone||'')+'"></label><button type="submit" class="asrar-primary">ذخیره تنظیمات پرداخت</button></form>';
}
else if(tab==='content')body=await contentEditorMarkup();
else throw new Error('بخش مدیریت شناخته نشد.');
frame('کنترل پنل مدیریت','<nav class="asrar-admin-tabs">'+tabs.map(x=>'<button type="button" class="'+(tab===x[0]?'active':'')+'" data-admin-tab="'+x[0]+'">'+x[1]+'</button>').join('')+'</nav><section class="asrar-admin-body">'+body+'</section>');
}catch(err){
frame('کنترل پنل مدیریت','<nav class="asrar-admin-tabs">'+tabs.map(x=>'<button type="button" class="'+(tab===x[0]?'active':'')+'" data-admin-tab="'+x[0]+'">'+x[1]+'</button>').join('')+'</nav><section class="asrar-admin-body"><div class="asrar-card"><b>بارگذاری این بخش انجام نشد</b><p>'+esc(err?.message||'خطای نامشخص')+'</p><button type="button" data-admin-tab="'+tab+'">تلاش دوباره</button></div></section>');
toast('خطا در دریافت اطلاعات پنل مدیریت: '+(err?.message||'خطای نامشخص'),true);
}
}
async function adminThread(id){
const mark=await client.from('asrar_notifications').update({read_at:new Date().toISOString()}).eq('thread_id',id).eq('recipient_role','admin').is('read_at',null);if(mark.error)toast('گفت‌وگو باز شد اما وضعیت اعلان به‌روز نشد.',true);
const t=await client.from('asrar_support_threads').select('*').eq('id',id).maybeSingle();
if(t.error||!t.data){toast('گفت‌وگو پیدا نشد: '+(t.error?.message||''),true);return adminPage('support')}
const [r,p]=await Promise.all([
client.from('asrar_support_messages').select('*').eq('thread_id',id).order('created_at'),
client.from('profiles').select('name,phone').eq('id',t.data.user_id).maybeSingle()
]);
if(r.error){toast('دریافت پیام‌ها ناموفق بود: '+r.error.message,true);return adminPage('support')}
const h=(r.data||[]).map(x=>'<div class="asrar-chat '+(x.is_admin?'admin':'')+'"><p>'+esc(x.body)+'</p><small>'+(x.is_admin?'مدیریت':'کاربر')+' · '+new Date(x.created_at).toLocaleString('fa-IR')+'</small></div>').join('')||'<p class="asrar-muted">هنوز پیامی در این گفت‌وگو نیست.</p>';
const statusAction=t.data.status==='closed'?'<button class="asrar-secondary" data-reopen-thread="'+id+'">بازگشایی درخواست</button>':'<button class="asrar-secondary" data-close-thread="'+id+'">بستن گفت‌وگو</button>';
frame('گفت‌وگوی پشتیبانی','<div class="asrar-row"><div><b>'+esc(t.data.subject)+'</b><small>'+esc(p.data?.name||'کاربر')+' · '+esc(p.data?.phone||'')+'</small></div><span class="asrar-status">'+esc(t.data.status)+'</span></div>'+h+(t.data.status==='closed'?'<p class="asrar-muted">این درخواست بسته شده است.</p>':'<form id="asrar-admin-reply" class="asrar-form"><label>پاسخ مدیریت<textarea name="body" maxlength="5000" required></textarea></label><button class="asrar-primary">ارسال پاسخ</button></form>')+statusAction);
const replyForm=$('#asrar-admin-reply');if(replyForm)replyForm.onsubmit=async e=>{e.preventDefault();const f=e.currentTarget;if(f.dataset.busy==='1')return;const body=f.elements.body.value.trim();if(!body)return;f.dataset.busy='1';const btn=f.querySelector('button[type="submit"]');if(btn)btn.disabled=true;try{const z=await client.from('asrar_support_messages').insert({thread_id:id,sender_id:S.user.id,is_admin:true,body});if(z.error)throw z.error;toast('پاسخ ارسال شد.');await adminThread(id)}catch(err){toast('ارسال پاسخ ناموفق بود: '+(err.message||'خطای نامشخص'),true)}finally{f.dataset.busy='0';if(btn)btn.disabled=false}}
}
layer.addEventListener('click',async e=>{let b=e.target.closest('button');if(!b)return;
if(b.hasAttribute('data-system-save')){await saveSystemImages();return}
if(b.dataset.systemImageClear){stageSystemImageClear(b.dataset.systemImageClear);return}
if(b.dataset.contentImageClear){try{await clearContentImage(b.dataset.contentImageClear,Number(b.dataset.contentImageIndex||0));toast('تصویر از بخش محتوا جدا شد؛ فایل در کتابخانه باقی ماند.');adminPage('content')}catch(err){toast('حذف اتصال تصویر ناموفق بود: '+(err.message||'خطای نامشخص'),true)}return}
 if(b.hasAttribute('data-modal-edit-index')){const index=Number(b.dataset.modalEditIndex);if(Number.isInteger(index)&&index>=0){selectedModalEditorIndex=index;adminPage('modal-content')}return}
if(b.dataset.modalImageClear){const index=b.dataset.modalImageIndex;if(!confirm('تصویر این مودال از کارت جدا شود؟ فایل اصلی در فضای ذخیره‌سازی باقی می‌ماند.'))return;try{await updateModalImage(index,'');modalEditorDataCache=null;toast('تصویر از همین مودال جدا شد.');adminPage('modal-content')}catch(err){toast('حذف اتصال تصویر مودال ناموفق بود: '+(err.message||'خطای نامشخص'),true)}return}
if(b.dataset.mediaClear){const kind=b.dataset.mediaClear,index=b.dataset.mediaIndex||'0',id=b.dataset.mediaId||'';if(!confirm('تصویر از این جایگاه جدا شود؟ فایل اصلی فقط در صورت بدون‌استفاده بودن جداگانه قابل حذف است.'))return;try{await updateMediaSlot(kind,index,id,'');toast('تصویر از جایگاه جدا شد.');adminPage(kind==='dalil'?'dalil-images':'media')}catch(err){toast('حذف اتصال تصویر ناموفق بود: '+(err.message||'خطای نامشخص'),true)}return}
if(b.dataset.mediaUse){const slot=b.closest('.asrar-media-slot'),select=slot?.querySelector('[data-media-existing]'),path=select?.value;if(!path)return toast('ابتدا یک تصویر از کتابخانه انتخاب کنید.',true);const url=client.storage.from('asrar-assets').getPublicUrl(path).data?.publicUrl;if(!url)return toast('آدرس تصویر انتخاب‌شده معتبر نیست.',true);try{await updateMediaSlot(b.dataset.mediaUseKind,b.dataset.mediaUseIndex||'0',b.dataset.mediaUseId||'',url);toast('تصویر موجود به جایگاه متصل شد.');adminPage(b.dataset.mediaUseKind==='dalil'?'dalil-images':'media')}catch(err){toast('اتصال تصویر موجود ناموفق بود: '+(err.message||'خطای نامشخص'),true)}return}
if(b.dataset.mediaDelete){const path=b.dataset.mediaDelete;try{const refs=await mediaReferences(path);if(refs.length)return toast('حذف مجاز نیست؛ فایل هنوز استفاده می‌شود: '+refs.join('، '),true);if(!confirm('فایل بدون استفاده از فضای تصویری حذف شود؟ این عملیات قابل بازگشت نیست.'))return;const verify=await mediaReferences(path);if(verify.length)return toast('فایل پس از بررسی دوباره به جایگاه متصل شده است؛ حذف متوقف شد: '+verify.join('، '),true);const removed=await client.storage.from('asrar-assets').remove([path]);if(removed.error)throw removed.error;if(Array.isArray(removed.data)&&!removed.data.length)throw new Error('فایل حذف نشد یا در کتابخانه پیدا نشد.');toast('فایل تصویری حذف شد.');adminPage('media')}catch(err){toast('حذف فایل ناموفق بود: '+(err.message||'خطای نامشخص'),true)}return}
if(b.hasAttribute('data-product-clear-image')){const form=layer.querySelector('#asrar-product-add');if(form){form.elements.image_url.value='';form.elements.image_file.value='';const preview=layer.querySelector('#asrar-product-image-preview');preview.removeAttribute('src');preview.style.display='none';toast('تصویر از محصول جدا شد؛ برای اعمال تغییرات، محصول را ذخیره کنید.')}return}
if(b.hasAttribute('data-product-reset')){const form=layer.querySelector('#asrar-product-add');if(form){form.reset();form.elements.product_id.value='';form.elements.image_url.value='';const preview=layer.querySelector('#asrar-product-image-preview');preview.removeAttribute('src');preview.style.display='none';layer.querySelector('#asrar-product-form-title').textContent='افزودن محصول'}return}
if(b.hasAttribute('data-shop-retry')){shop();return}
if(b.hasAttribute('data-contact-info')){const details=layer.querySelector('[data-contact-details]');if(details){details.hidden=!details.hidden;b.setAttribute('aria-expanded',String(!details.hidden));b.textContent=details.hidden?'نمایش شماره تماس و ساعت تماس':'پنهان کردن اطلاعات تماس'}return}
if(b.hasAttribute('data-close')){layer.style.display='none';return}
 if(b.hasAttribute('data-logout-admin')){b.disabled=true;try{if(S.notifyPoll){clearInterval(S.notifyPoll);S.notifyPoll=null}if(S.notifyChannel){try{await client.removeChannel(S.notifyChannel)}catch(e){}}const signedOut=await client.auth.signOut({scope:'local'});if(signedOut.error)throw signedOut.error;S={user:null,profile:null,admin:false,mode:'login',modal:0,thread:null,notifyChannel:null};document.body.classList.add('asrar-needs-auth');document.body.classList.remove('asrar-is-admin');layer.style.display='none';gateView('login','از حساب مدیریت خارج شدید؛ برای ورود کاربر، شماره و PIN را وارد کنید.')}catch(err){b.disabled=false;toast('خروج مدیریت انجام نشد: '+(err.message||'خطای نامشخص'),true)}return}
if(b.dataset.productDetails){const card=b.closest('.asrar-product-card'),panel=card?.querySelector('[data-product-description]');if(panel){const opening=!panel.classList.contains('is-open');panel.classList.toggle('is-open',opening);b.setAttribute('aria-expanded',String(opening));b.textContent=opening?'بستن جزئیات':'مشاهده جزئیات'}return}
if(b.dataset.orderProduct){if(!S.user){gateView('login');return}b.disabled=true;try{await productDetail(b.dataset.orderProduct)}catch(err){toast('باز کردن روش‌های سفارش ناموفق بود: '+(err.message||'خطای نامشخص'),true)}finally{if(b.isConnected)b.disabled=false}return}
if(b.dataset.onlineOrder){if(!S.user){gateView('login');return}b.disabled=true;try{await orderProduct(b.dataset.onlineOrder)}catch(err){toast('باز کردن فرم سفارش ناموفق بود: '+(err.message||'خطای نامشخص'),true)}finally{if(b.isConnected)b.disabled=false}return}
if(b.dataset.orderBack){b.disabled=true;try{await productDetail(b.dataset.orderBack)}catch(err){toast('بازگشت به روش‌های سفارش ناموفق بود: '+(err.message||'خطای نامشخص'),true)}finally{if(b.isConnected)b.disabled=false}return}
if(b.dataset.view){open(b.dataset.view);return}
if(b.hasAttribute('data-logout')){if(S.notifyPoll){clearInterval(S.notifyPoll);S.notifyPoll=null}if(S.notifyChannel){try{await client.removeChannel(S.notifyChannel)}catch(e){}}await client.auth.signOut();S={user:null,profile:null,admin:false,mode:'login',modal:0,thread:null,notifyChannel:null};document.body.classList.add('asrar-needs-auth');document.body.classList.remove('asrar-is-admin');layer.style.display='none';gateView('login');return}
if(b.dataset.buy){if(b.disabled)return;b.disabled=true;await buyPackage(b.dataset.buy);if(b.isConnected)b.disabled=false;return}
if(b.dataset.buyPlan){if(b.disabled)return;b.disabled=true;try{await buyPlan(b.dataset.buyPlan)}finally{if(b.isConnected)b.disabled=false}return}
if(b.dataset.approveSub||b.dataset.rejectSub){
  const requestId=b.dataset.approveSub||b.dataset.rejectSub,decision=b.dataset.approveSub?'approved':'rejected';
  if(decision==='approved'){const q=await client.from('asrar_subscription_requests').select('receipt_url').eq('id',requestId).maybeSingle();if(q.error||!q.data?.receipt_url)return toast('برای تأیید اشتراک، ابتدا باید فیش ثبت شده باشد.',true);const file=await client.storage.from('asrar-receipts').createSignedUrl(q.data.receipt_url,300);if(file.error||!file.data?.signedUrl)return toast('فایل فیش در فضای خصوصی پیدا نشد؛ تأیید متوقف شد.',true)}
  const note=prompt('یادداشت مدیریت (اختیاری)')||'',r=await client.rpc('asrar_review_subscription',{p_request_id:requestId,p_decision:decision,p_admin_note:note});
  if(r.error||!r.data?.ok)toast((decision==='approved'?'تأیید':'رد')+' درخواست انجام نشد: '+(r.error?.message||r.data?.error||'تأیید نهایی دریافت نشد.'),true);else{toast(decision==='approved'?'اشتراک فعال شد.':'درخواست رد شد.');adminPage('subreqs')}return
 }
 if(b.dataset.orderProduct){productDetail(b.dataset.orderProduct);return}
 if(b.dataset.onlineOrder){orderProduct(b.dataset.onlineOrder);return}
 if(b.dataset.orderBack){productDetail(b.dataset.orderBack);return}
if(b.dataset.adminTab){adminPage(b.dataset.adminTab);return}
if(b.dataset.review){if(b.dataset.decision==='approved'){let q=await client.from('asrar_coin_purchase_requests').select('receipt_path').eq('id',b.dataset.review).maybeSingle();if(q.error||!q.data?.receipt_path)return toast('رسید خرید ثبت نشده است.',true);let file=await client.storage.from('asrar-receipts').createSignedUrl(q.data.receipt_path,300);if(file.error||!file.data?.signedUrl)return toast('فایل رسید در فضای خصوصی پیدا نشد؛ تأیید ممکن نیست.',true)}let note=prompt('یادداشت مدیریت (اختیاری)')||'',r=await client.rpc('asrar_admin_review_coin_purchase',{p_request_id:b.dataset.review,p_decision:b.dataset.decision,p_note:note});if(r.error||!r.data?.ok)toast('بررسی درخواست انجام نشد: '+(r.error?.message||r.data?.message||'تأیید نهایی دریافت نشد.'),true);else{toast('درخواست بررسی شد.');adminPage('requests')}return}
if(b.dataset.orderStatus){const allowed=['reviewing','completed'];if(!allowed.includes(b.dataset.status))return;let r=await client.from('asrar_orders').update({status:b.dataset.status,updated_at:new Date().toISOString()}).eq('id',b.dataset.orderStatus).select('id').maybeSingle();if(r.error||!r.data)toast('به‌روزرسانی وضعیت سفارش تأیید نشد: '+(r.error?.message||'سفارش پیدا نشد.'),true);else{toast(b.dataset.status==='completed'?'سفارش تکمیل شد.':'سفارش وارد مرحله بررسی شد.');adminPage('orders')}return}
if(b.dataset.order){let status=b.dataset.decision==='approved'?'approved':'rejected';if(status==='approved'){let check=await client.from('asrar_orders').select('receipt_url').eq('id',b.dataset.order).maybeSingle();if(check.error||!check.data?.receipt_url)return toast('برای تأیید سفارش، ابتدا رسید پرداخت لازم است.',true);let file=await client.storage.from('asrar-receipts').createSignedUrl(check.data.receipt_url,300);if(file.error||!file.data?.signedUrl)return toast('فایل رسید در فضای خصوصی پیدا نشد؛ تأیید سفارش ممکن نیست.',true)}let note=prompt('یادداشت مدیریت برای این سفارش (اختیاری)')||'';let r=await client.from('asrar_orders').update({status:status,payment_status:status==='approved'?'paid':'rejected',admin_note:note.trim().slice(0,1000),updated_at:new Date().toISOString()}).eq('id',b.dataset.order).select('id').maybeSingle();if(r.error||!r.data)toast('ثبت تصمیم سفارش تأیید نشد: '+(r.error?.message||'سفارش پیدا نشد.'),true);else{toast(status==='approved'?'سفارش تأیید شد.':'سفارش رد شد.');adminPage('orders')}return}
if(b.hasAttribute('data-package-reset')){const f=layer.querySelector('#asrar-package-add');if(f){f.reset();f.elements.package_id.value='';f.querySelector('h3').textContent='ساخت بسته سکه';f.querySelector('button[type="submit"]').textContent='ثبت بسته'}return}
if(b.hasAttribute('data-discount-reset')){const f=layer.querySelector('#asrar-discount-add');if(f){f.reset();f.elements.discount_id.value='';f.elements.used_count.value='0';f.elements.original_code.value='';f.elements.code.readOnly=false;f.querySelector('h3').textContent='ساخت کد تخفیف';f.querySelector('button[type="submit"]').textContent='ثبت کد';layer.querySelector('#asrar-discount-code-lock-note').textContent='کد تخفیف پس از ثبت سفارش، برای حفظ سابقه سفارش‌ها قابل تغییر نیست.'}return}
if(b.dataset.togglePackage){const next=b.dataset.active!=='true';const r=await client.from('asrar_coin_packages').update({is_active:next,updated_at:new Date().toISOString()}).eq('id',b.dataset.togglePackage).select('id').maybeSingle();if(r.error||!r.data)toast('تغییر وضعیت بسته انجام نشد: '+(r.error?.message||'بسته پیدا نشد.'),true);else{toast(next?'بسته فعال شد.':'بسته بایگانی شد؛ سوابق درخواست حفظ شدند.');adminPage('packages')}return}
if(b.dataset.deletePackage){const id=b.dataset.deletePackage;const check=await client.from('asrar_coin_purchase_requests').select('id',{count:'exact',head:true}).eq('package_id',id);if(check.error)return toast('بررسی سابقه بسته ناموفق بود: '+check.error.message,true);if((check.count||0)>0)return toast('این بسته سابقه درخواست خرید دارد؛ حذف مجاز نیست و باید بایگانی شود.',true);if(!confirm('بسته بدون سابقه درخواست برای همیشه حذف شود؟'))return;const removed=await client.from('asrar_coin_packages').delete().eq('id',id).select('id').maybeSingle();if(removed.error)toast(removed.error.code==='23503'?'برای این بسته سابقه خرید ثبت شده است؛ فقط آن را بایگانی کنید.':'حذف بسته ناموفق بود: '+removed.error.message,true);else if(!removed.data)toast('بسته پیدا نشد یا حذف آن تأیید نشد.',true);else{toast('بسته بدون سابقه حذف شد.');adminPage('packages')}return}
if(b.dataset.editPackage){try{const q=await client.from('asrar_coin_packages').select('*').eq('id',b.dataset.editPackage).maybeSingle();if(q.error||!q.data)throw q.error||new Error('بسته پیدا نشد.');const p=q.data,f=layer.querySelector('#asrar-package-add');f.elements.package_id.value=p.id;f.elements.title.value=p.title;f.elements.description.value=p.description||'';f.elements.coins.value=p.coins;f.elements.bonus_coins.value=p.bonus_coins;f.elements.price.value=p.price;f.elements.currency.value=p.currency||'IRT';f.elements.sort_order.value=p.sort_order||0;f.querySelector('h3').textContent='ویرایش بسته سکه';f.querySelector('button[type="submit"]').textContent='ذخیره تغییرات';f.scrollIntoView?.({behavior:'smooth',block:'start'})}catch(err){toast('بارگذاری بسته برای ویرایش ناموفق بود: '+(err.message||'خطای نامشخص'),true)}return}
if(b.dataset.toggleDiscount){const next=b.dataset.active!=='true';const r=await client.from('asrar_discount_codes').update({is_active:next}).eq('id',b.dataset.toggleDiscount).select('id').maybeSingle();if(r.error||!r.data)toast('تغییر وضعیت کد تخفیف انجام نشد: '+(r.error?.message||'کد پیدا نشد.'),true);else{toast(next?'کد تخفیف فعال شد.':'کد تخفیف بایگانی شد؛ سوابق سفارش حفظ شدند.');adminPage('discounts')}return}
if(b.dataset.editDiscount){try{const q=await client.from('asrar_discount_codes').select('*').eq('id',b.dataset.editDiscount).maybeSingle();if(q.error||!q.data)throw q.error||new Error('کد تخفیف پیدا نشد.');const x=q.data,pattern=String(x.code).replace(/[\\%_]/g,'\\$&'),orders=await client.from('asrar_orders').select('id',{count:'exact',head:true}).ilike('discount_code',pattern);if(orders.error)throw orders.error;const locked=Number(x.used_count)>0||(orders.count||0)>0,f=layer.querySelector('#asrar-discount-add'),toLocal=v=>{if(!v)return '';const d=new Date(v);return Number.isNaN(d.getTime())?'':new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)};f.elements.discount_id.value=x.id;f.elements.used_count.value=x.used_count;f.elements.original_code.value=x.code;f.elements.code.value=x.code;f.elements.code.readOnly=locked;f.elements.type.value=x.discount_type;f.elements.value.value=x.discount_value;f.elements.max_uses.value=x.max_uses??'';f.elements.starts_at.value=toLocal(x.starts_at);f.elements.expires_at.value=toLocal(x.expires_at);f.querySelector('h3').textContent='ویرایش کد تخفیف';f.querySelector('button[type="submit"]').textContent='ذخیره تغییرات';layer.querySelector('#asrar-discount-code-lock-note').textContent=locked?'این کد در سفارش‌ها استفاده شده است؛ متن کد قفل شده و فقط تنظیمات آینده قابل ویرایش است.':'این کد هنوز در سفارش‌ها استفاده نشده است؛ کد و تنظیمات آن قابل ویرایش‌اند.';f.scrollIntoView?.({behavior:'smooth',block:'start'})}catch(err){toast('بارگذاری کد تخفیف برای ویرایش ناموفق بود: '+(err.message||'خطای نامشخص'),true)}return}
if(b.dataset.productImage){
 let input=document.createElement('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';
 input.onchange=async()=>{const file=input.files?.[0];if(!file)return;b.disabled=true;let uploaded=null;try{uploaded=await uploadAsrarImage(file,'products');const saved=await client.from('asrar_products').update({image_url:uploaded.url,updated_at:new Date().toISOString()}).eq('id',b.dataset.productImage).select('id').maybeSingle();if(saved.error||!saved.data){const cleanup=await cleanupAsrarImage(uploaded.path);throw new Error((saved.error?.message||'محصول برای ثبت تصویر پیدا نشد.')+(cleanup?' فایل موقت پاک نشد: '+cleanup:' فایل موقت پاک شد.'))}toast('تصویر محصول ذخیره شد.');adminPage('products')}catch(err){toast('ثبت تصویر محصول ناموفق بود: '+(err.message||'خطای نامشخص'),true)}finally{if(b.isConnected)b.disabled=false}};
 input.click();return
}
if(b.dataset.deleteProduct){const id=b.dataset.deleteProduct,check=await client.from('asrar_orders').select('id',{count:'exact',head:true}).eq('product_id',id);if(check.error)return toast('بررسی سابقه سفارش انجام نشد؛ حذف متوقف شد: '+check.error.message,true);if((check.count||0)>0)return toast('این محصول سابقه سفارش دارد و برای حفظ تاریخچه قابل حذف نیست؛ آن را بایگانی کنید.',true);if(!confirm('محصول بدون سابقه سفارش به‌طور دائمی حذف شود؟ تصویر آن خودکار حذف نمی‌شود و فایل در فضای ذخیره‌سازی باقی می‌ماند.'))return;const removed=await client.from('asrar_products').delete().eq('id',id).select('id').maybeSingle();if(removed.error){const msg=removed.error.code==='23503'?'وابستگی سفارش مانع حذف شد؛ محصول را بایگانی کنید.':removed.error.message;return toast('حذف محصول انجام نشد: '+msg,true)}if(!removed.data)return toast('محصول پیدا نشد یا قبلاً حذف شده است.',true);toast('محصول حذف شد؛ فایل تصویر آن در فضای ذخیره‌سازی باقی ماند.');adminPage('products');return}
if(b.dataset.toggleProduct){const next=b.dataset.active!=='true';if(!confirm(next?'محصول دوباره در فروشگاه فعال شود؟':'محصول بایگانی و از فروشگاه عمومی پنهان شود؟ سفارش‌های قبلی حفظ می‌شوند.'))return;let r=await client.from('asrar_products').update({is_active:next,updated_at:new Date().toISOString()}).eq('id',b.dataset.toggleProduct).select('id').maybeSingle();if(r.error||!r.data)toast('تغییر وضعیت محصول تأیید نشد: '+(r.error?.message||'محصول پیدا نشد.'),true);else{toast(next?'محصول دوباره فعال شد.':'محصول بایگانی شد؛ سفارش‌های قبلی محفوظ‌اند.');adminPage('products')}return}
if(b.dataset.editProduct){let q=await client.from('asrar_products').select('*').eq('id',b.dataset.editProduct).maybeSingle();if(q.error||!q.data)return toast('دریافت اطلاعات محصول ناموفق بود.',true);const p=q.data,form=layer.querySelector('#asrar-product-add');if(!form)return toast('فرم ویرایش محصول پیدا نشد.',true);form.elements.product_id.value=p.id;form.elements.title.value=p.title||'';form.elements.description.value=p.description||'';form.elements.price.value=p.price??'';form.elements.sale_price.value=Number(p.sale_price)>0&&Number(p.sale_price)<Number(p.price)?p.sale_price:'';form.elements.stock.value=p.stock??0;form.elements.sort_order.value=p.sort_order??0;form.elements.image_url.value=p.image_url||'';const preview=layer.querySelector('#asrar-product-image-preview');if(p.image_url){preview.src=p.image_url;preview.style.display='block'}else{preview.removeAttribute('src');preview.style.display='none'}layer.querySelector('#asrar-product-form-title').textContent='ویرایش محصول';form.scrollIntoView({behavior:'smooth',block:'start'});return}
if(b.dataset.orderReceipt){let input=document.createElement('input');input.type='file';input.accept='image/jpeg,image/png,image/webp,application/pdf';input.onchange=async()=>{let file=input.files[0];if(!file)return;let ext=receiptExtension(file);if(!ext||file.size>5242880)return toast('فقط JPG، PNG، WEBP یا PDF تا ۵ مگابایت پذیرفته می‌شود.',true);let path=S.user.id+'/'+b.dataset.orderReceipt+'/'+Date.now()+'.'+ext;let up=await client.storage.from('asrar-receipts').upload(path,file,{upsert:false,contentType:file.type});if(up.error)return toast('بارگذاری رسید ناموفق بود: '+up.error.message,true);let saved=await client.from('asrar_orders').update({receipt_url:up.data.path}).eq('id',b.dataset.orderReceipt).eq('user_id',S.user.id).select('id').maybeSingle();if(saved.error||!saved.data){await client.storage.from('asrar-receipts').remove([up.data.path]);return toast('ثبت رسید انجام نشد: '+(saved.error?.message||'سفارش در وضعیت قابل ثبت رسید نیست.'),true)}toast('رسید پرداخت ارسال شد.');orders()};input.click();return}if(b.dataset.receipt){let r=await client.storage.from('asrar-receipts').createSignedUrl(b.dataset.receipt,300);if(r.error)toast('نمایش رسید ممکن نیست.',true);else window.open(r.data.signedUrl,'_blank','noopener');return}
if(b.dataset.userPhone){const input=layer.querySelector('#asrar-user-search [name="phone"]'),form=layer.querySelector('#asrar-user-search');if(input&&form){input.value=b.dataset.userPhone;form.requestSubmit()}return}
if(b.dataset.thread){adminThread(b.dataset.thread);return}
if(b.dataset.userThread){support(b.dataset.userThread);return}
if(b.dataset.notificationThread){if(b.dataset.notificationId){let nr=await client.from('asrar_notifications').update({read_at:new Date().toISOString()}).eq('id',b.dataset.notificationId);if(nr.error)toast('وضعیت اعلان به‌روز نشد.',true)}if(S.admin)adminThread(b.dataset.notificationThread);else support(b.dataset.notificationThread);return}
if(b.dataset.closeThread){let r=await client.from('asrar_support_threads').update({status:'closed',updated_at:new Date().toISOString()}).eq('id',b.dataset.closeThread).select('id').maybeSingle();if(r.error||!r.data)toast('بستن گفت‌وگو تأیید نشد: '+(r.error?.message||'گفت‌وگو پیدا نشد.'),true);else adminPage('support');return}
if(b.dataset.reopenThread){let r=await client.from('asrar_support_threads').update({status:'open',updated_at:new Date().toISOString()}).eq('id',b.dataset.reopenThread).select('id').maybeSingle();if(r.error||!r.data)toast('بازگشایی گفت‌وگو تأیید نشد: '+(r.error?.message||'گفت‌وگو پیدا نشد.'),true);else adminThread(b.dataset.reopenThread);return}
if(b.hasAttribute('data-save-costs')){if(b.dataset.busy==='1')return;b.dataset.busy='1';b.disabled=true;try{const vals=[...layer.querySelectorAll('[data-cost]')],act=[...layer.querySelectorAll('[data-cost-active]')],keys=new Set(vals.map(x=>x.dataset.cost)),required=[...Array.from({length:25},(_,i)=>'modal_'+i),'request_display'];const activeKeys=new Set(act.map(a=>a.dataset.costActive));if(vals.length!==26||keys.size!==26||required.some(k=>!keys.has(k))||act.length!==26||activeKeys.size!==26||required.some(k=>!activeKeys.has(k)))throw new Error('فهرست ۲۶ تعرفه یا وضعیت فعال‌بودن آن‌ها کامل نیست؛ ذخیره متوقف شد.');const rows=vals.map(x=>{const cost=Number(x.value);if(!Number.isSafeInteger(cost)||cost<0||cost>1000000000)throw new Error('هزینه هر عملیات باید عدد صحیح بین صفر و یک میلیارد باشد.');return {modal_key:x.dataset.cost,title:x.dataset.costTitle||(x.dataset.cost==='request_display'?'نمایش درخواست':x.dataset.cost),coin_cost:cost,is_active:act.find(a=>a.dataset.costActive===x.dataset.cost)?.checked??true,updated_by:S.user.id}});const r=await client.from('asrar_modal_costs').upsert(rows,{onConflict:'modal_key'}).select('modal_key');if(r.error||!r.data||r.data.length!==26)throw r.error||new Error('ذخیره همه ۲۶ تعرفه تأیید نشد.');toast('۲۶ تعرفه با موفقیت ذخیره شد.');adminPage('costs')}catch(err){toast('ذخیره تعرفه‌ها ناموفق بود: '+(err.message||'خطای نامشخص'),true)}finally{b.dataset.busy='0';b.disabled=false}return}

});
layer.addEventListener('change',async e=>{const input=e.target;if(input?.matches?.('input[data-modal-vip-lock]')){const index=Number(input.dataset.modalVipIndex),checked=input.checked;try{const content=await window.ASRAR_MEDIA_CONTENT.load();content.modalOverrides=content.modalOverrides||{};content.modalOverrides.vipLocks=content.modalOverrides.vipLocks||{};content.modalOverrides.vipLocks[String(index)]=checked;await window.ASRAR_MEDIA_CONTENT.save(content);if(modalEditorDataCache?.modals?.[index])modalEditorDataCache.modals[index].vipLocked=checked;const status=layer.querySelector('[data-modal-vip-status-index="'+index+'"]');if(status)status.textContent=checked?'VIP 🔒':'آزاد 🔓';toast(checked?'قفل VIP این مودال فعال و ذخیره شد.':'قفل VIP این مودال برداشته و ذخیره شد.')}catch(err){input.checked=!checked;toast('ذخیره وضعیت VIP ناموفق بود: '+(err.message||'خطای نامشخص'),true)}return}if(input?.id==='asrar-modal-content-select'){selectedModalEditorIndex=Number(input.value)||0;adminPage('modal-content');return}if(input?.id==='asrar-raml-question-select'){selectedRamlQuestionId=Number(input.value)||1;adminPage('modal-content');return}if(input?.id==='asrar-mokashefe-house-select'){selectedMokashefeHouseId=Number(input.value)||1;adminPage('modal-content');return}if(input?.id==='asrar-asma-key-select'){selectedAsmaKey=Number(input.value)||1;adminPage('modal-content');return}if(input?.id==='asrar-result-type-select'){selectedResultType=input.value==='marriageSeparation'?'marriageSeparation':'hamzad';selectedResultNumber=1;adminPage('modal-content');return}if(input?.id==='asrar-result-number-select'){selectedResultNumber=Number(input.value)||1;adminPage('modal-content');return}if(input?.matches?.('input[data-system-image-file]')){stageSystemImageFile(input);return}if(input?.matches?.('input[data-modal-image-upload]')){await handleModalImageUpload(input);return}if(input?.matches?.('input[data-media-upload]')){await handleMediaUpload(input);return}if(input?.id!=='asrar-product-image-file')return;const file=input.files?.[0],preview=layer.querySelector('#asrar-product-image-preview');if(!preview)return;if(!file){preview.removeAttribute('src');preview.style.display='none';return}if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5242880){input.value='';preview.removeAttribute('src');preview.style.display='none';toast('تصویر باید JPG، PNG یا WEBP و حداکثر ۵ مگابایت باشد.',true);return}const url=URL.createObjectURL(file);preview.src=url;preview.style.display='block'});
layer.addEventListener('submit',async e=>{let f=e.target;if(!(f instanceof HTMLFormElement))return;
if(f.id==='asrar-product-add'){
 e.preventDefault();if(f.dataset.busy==='1')return;f.dataset.busy='1';const submitButton=f.querySelector('button[type="submit"]');if(submitButton)submitButton.disabled=true;
 try{
  const d=new FormData(f),title=String(d.get('title')||'').trim(),description=String(d.get('description')||''),price=Number(d.get('price')),saleRaw=String(d.get('sale_price')??'').trim(),sale=saleRaw===''?null:Number(saleRaw),stock=Number(d.get('stock')),sort=Number(d.get('sort_order')||0),productId=String(d.get('product_id')||'').trim(),file=f.elements.image_file.files?.[0];
  if(!title)return toast('نام محصول الزامی است.',true);
  if(!Number.isSafeInteger(price)||price<0||price>999999999999||!Number.isSafeInteger(stock)||stock<0||stock>2147483647||!Number.isSafeInteger(sort)||sort<-2147483648||sort>2147483647||(sale!==null&&(!Number.isSafeInteger(sale)||sale<=0||sale>=price||sale>999999999999)))return toast('قیمت، تخفیف، موجودی یا ترتیب محصول معتبر نیست؛ اعداد باید صحیح و در محدوده مجاز باشند.',true);
  let imageUrl=String(d.get('image_url')||''),uploadedPath='';
  if(file){const uploaded=await uploadAsrarImage(file,'products');imageUrl=uploaded.url;uploadedPath=uploaded.path}
  const payload={title,description,price,sale_price:sale,stock,sort_order:sort,image_url:imageUrl,updated_at:new Date().toISOString()};
  const r=productId?await client.from('asrar_products').update(payload).eq('id',productId).select('id').maybeSingle():await client.from('asrar_products').insert({...payload,is_active:true}).select('id').maybeSingle();
  if(r.error||!r.data){const cleanup=uploadedPath?await cleanupAsrarImage(uploadedPath):'';toast((productId?'ویرایش':'ثبت')+' محصول ناموفق بود: '+(r.error?.message||'رکورد ذخیره نشد.')+(cleanup?' فایل تصویر موقت پاک نشد: '+cleanup:uploadedPath?' فایل تصویر موقت پاک شد.':''),true);return}
  toast(productId?'محصول و تصویر آن به‌روزرسانی شد.':'محصول ثبت شد.');adminPage('products')
 }catch(err){toast('ذخیره محصول ناموفق بود: '+(err.message||'خطای نامشخص'),true)}
 finally{f.dataset.busy='0';if(submitButton)submitButton.disabled=false}
 return
}
if(f.id==='asrar-site-content-form'){
 e.preventDefault();if(f.dataset.busy==='1')return;f.dataset.busy='1';const submitButton=f.querySelector('button[type="submit"]');if(submitButton)submitButton.disabled=true;
 try{
  const current=await window.ASRAR_MEDIA_CONTENT.load(),next=structuredClone(current||{});
  for(const [path,raw] of new FormData(f).entries()){
   const control=f.elements.namedItem(path),type=control?.dataset?.contentType;let value=raw;
   if(type==='number'){value=Number(raw);if(!Number.isFinite(value))throw new Error('مقدار عددی معتبر نیست: '+path)}
   setNestedContentValue(next,path,value);
  }
  const pages=new Set(['shop','cafe','istk','comm']);
  if(!String(next.brand?.name||'').trim()||!String(next.secT||'').trim())throw new Error('نام برند و عنوان فروشگاه نمی‌توانند خالی باشند.');
  for(const [i,x] of (next.banners||[]).entries())if(!String(x.t||'').trim()||!pages.has(x.go))throw new Error('عنوان یا مقصد بنر '+(i+1)+' معتبر نیست.');
  for(const [i,x] of (next.quick||[]).entries())if(!String(x.t||'').trim()||!pages.has(x.pg))throw new Error('عنوان یا مقصد کارت سریع '+(i+1)+' معتبر نیست.');
    for(const [i,x] of (next.notes||[]).entries())if(!String(x.t||'').trim())throw new Error('عنوان کارت معرفی '+(i+1)+' نمی‌تواند خالی باشد.');
  for(const [i,x] of (next.duas||[]).entries())if(!String(x.t||'').trim())throw new Error('عنوان دعا یا ذکر '+(i+1)+' نمی‌تواند خالی باشد.');
  for(const [key,x] of Object.entries(next.pages||{}))if(!String(x.t||'').trim())throw new Error('عنوان صفحه '+key+' نمی‌تواند خالی باشد.');
  if(!Number.isInteger(next.acts?.hOff)||next.acts.hOff<-24||next.acts.hOff>24)throw new Error('اختلاف ساعت باید عدد صحیح بین ۲۴- و ۲۴ باشد.');
  if(!Number.isInteger(next.set?.slide)||next.set.slide<1||next.set.slide>20||!Number.isInteger(next.set?.cards)||next.set.cards<1||next.set.cards>20||!Number.isInteger(next.set?.logoSize)||next.set.logoSize<16||next.set.logoSize>96||!['l','r'].includes(next.set?.logoPos))throw new Error('تنظیمات نمایش لوگو، اسلاید یا کارت‌ها معتبر نیست.');
  if(!['0','1'].includes(String(next.welcome?.on))||!['0','1'].includes(String(next.ann?.on)))throw new Error('وضعیت نمایش خوش‌آمدگویی یا اعلان معتبر نیست.');
  const saved=await window.ASRAR_MEDIA_CONTENT.save(next);if(saved===false)throw new Error('ذخیره محتوای سایت تأیید نشد.');
  toast('تمام محتوای سایت ذخیره شد.');adminPage('content');
 }catch(err){toast('ذخیره محتوای سایت ناموفق بود: '+(err.message||'خطای نامشخص'),true)}
 finally{f.dataset.busy='0';if(submitButton)submitButton.disabled=false}
 return
}
if(f.id==='asrar-discount-add'){
 e.preventDefault();if(f.dataset.busy==='1')return;f.dataset.busy='1';const submitButton=f.querySelector('button[type="submit"]');if(submitButton)submitButton.disabled=true;
 try{
  const d=new FormData(f),id=String(d.get('discount_id')||'').trim(),code=String(d.get('code')||'').trim().toUpperCase(),type=String(d.get('type')||''),value=Number(d.get('value')),maxRaw=String(d.get('max_uses')??'').trim(),maxUses=maxRaw===''?null:Number(maxRaw),start=String(d.get('starts_at')||'').trim(),expires=String(d.get('expires_at')||'').trim(),startDate=start?new Date(start):null,expiresDate=expires?new Date(expires):null;
  if(!/^[A-Z0-9_-]{3,60}$/.test(code)||!['percent','fixed'].includes(type)||!Number.isFinite(value)||value<=0||value>999999999999.99||(type==='percent'&&value>100))return toast('کد یا مقدار تخفیف معتبر نیست.',true);
  if(maxUses!==null&&(!Number.isSafeInteger(maxUses)||maxUses<1))return toast('حداکثر استفاده باید عدد صحیح مثبت باشد.',true);
  if((startDate&&Number.isNaN(startDate.getTime()))||(expiresDate&&Number.isNaN(expiresDate.getTime()))||(startDate&&expiresDate&&startDate>=expiresDate))return toast('بازه اعتبار کد تخفیف معتبر نیست.',true);
  const payload={code,discount_type:type,discount_value:value,max_uses:maxUses,starts_at:startDate?startDate.toISOString():null,expires_at:expiresDate?expiresDate.toISOString():null};
  let r;
  if(id){
   const current=await client.from('asrar_discount_codes').select('id,code,used_count').eq('id',id).maybeSingle();if(current.error||!current.data)throw current.error||new Error('کد تخفیف پیدا نشد.');
   const pattern=String(current.data.code).replace(/[\\%_]/g,'\\$&'),orders=await client.from('asrar_orders').select('id',{count:'exact',head:true}).ilike('discount_code',pattern);if(orders.error)throw orders.error;
   const uses=Math.max(Number(current.data.used_count)||0,Number(orders.count)||0);
   if(code!==String(current.data.code).toUpperCase()&&uses>0)return toast('این کد در سفارش‌ها سابقه دارد و متن آن قابل تغییر نیست.',true);
   if(maxUses!==null&&maxUses<Number(current.data.used_count||0))return toast('حداکثر استفاده نمی‌تواند کمتر از تعداد استفاده‌شده باشد.',true);
   r=await client.from('asrar_discount_codes').update(payload).eq('id',id).select('id').maybeSingle();
  }else{
   r=await client.from('asrar_discount_codes').insert({...payload,is_active:true}).select('id').maybeSingle();
  }
  if(r.error||!r.data)toast('ذخیره کد تخفیف ناموفق بود: '+(r.error?.message||'رکورد ذخیره نشد.'),true);else{toast(id?'کد تخفیف ویرایش شد.':'کد تخفیف ثبت شد.');adminPage('discounts')}
 }catch(err){toast('ذخیره کد تخفیف ناموفق بود: '+(err.message||'خطای نامشخص'),true)}
 finally{f.dataset.busy='0';if(submitButton)submitButton.disabled=false}
 return
}
if(f.classList.contains('asrar-plan-price')){e.preventDefault();const d=new FormData(f),price=Number(d.get('price'));if(!Number.isSafeInteger(price)||price<0||price>99999999999999)return toast('قیمت باید عدد صحیح نامنفی و در محدوده مجاز باشد.',true);const r=await client.from('asrar_subscription_plans').update({price,updated_at:new Date().toISOString()}).eq('id',d.get('id')).select('id').maybeSingle();if(r.error||!r.data)toast('ذخیره قیمت ناموفق بود: '+(r.error?.message||'طرح پیدا نشد.'),true);else{toast('قیمت اشتراک ذخیره شد.');adminPage('plans')}return}
if(f.id==='asrar-package-add'){
 e.preventDefault();if(f.dataset.busy==='1')return;f.dataset.busy='1';const submitButton=f.querySelector('button[type="submit"]');if(submitButton)submitButton.disabled=true;
 try{
  const d=new FormData(f),id=String(d.get('package_id')||'').trim(),title=String(d.get('title')||'').trim(),description=String(d.get('description')||''),coins=Number(d.get('coins')),bonus=Number(d.get('bonus_coins')||0),price=Number(d.get('price')),currency=String(d.get('currency')||'IRT'),sort=Number(d.get('sort_order')||0);
  if(title.length<2||title.length>120||description.length>500||!Number.isSafeInteger(coins)||coins<1||!Number.isSafeInteger(bonus)||bonus<0||!Number.isFinite(price)||price<0||price>9999999999.99||Math.abs(price*100-Math.round(price*100))>1e-8||!Number.isSafeInteger(sort)||sort<-2147483648||sort>2147483647||!['IRT','IRR'].includes(currency))return toast('عنوان، تعداد سکه، هدیه، قیمت، واحد پول یا ترتیب بسته معتبر نیست.',true);
  const payload={title,description,coins,bonus_coins:bonus,price,currency,sort_order:sort,updated_at:new Date().toISOString()};
  const r=id?await client.from('asrar_coin_packages').update(payload).eq('id',id).select('id').maybeSingle():await client.from('asrar_coin_packages').insert({...payload,is_active:true}).select('id').maybeSingle();
  if(r.error||!r.data)toast('ذخیره بسته سکه ناموفق بود: '+(r.error?.message||'رکورد ذخیره نشد.'),true);else{toast(id?'بسته سکه ویرایش شد.':'بسته سکه ثبت شد.');adminPage('packages')}
 }catch(err){toast('ذخیره بسته سکه ناموفق بود: '+(err.message||'خطای نامشخص'),true)}
 finally{f.dataset.busy='0';if(submitButton)submitButton.disabled=false}
 return
}
if(f.id==='asrar-user-search'){e.preventDefault();let phone=digits(new FormData(f).get('phone')).replace(/\s/g,''),out=$('#asrar-user-result');if(!/^09\d{9}$/.test(phone)){out.innerHTML='<p class="asrar-error">شماره تلفن باید ۱۱ رقم و با 09 شروع شود.</p>';return}let r=await client.from('profiles').select('id,name,phone,role,registered_at,last_login_at').eq('phone',phone).maybeSingle();if(r.error){out.innerHTML='<p class="asrar-error">جست‌وجوی کاربر ناموفق بود: '+esc(r.error.message)+'</p>';return}if(!r.data){out.innerHTML='<p class="asrar-muted">کاربری با این شماره پیدا نشد.</p>';return}let w=await client.from('asrar_coin_wallets').select('balance').eq('user_id',r.data.id).maybeSingle();if(w.error){out.innerHTML='<p class="asrar-error">دریافت اشتراک این حساب ناموفق بود: '+esc(w.error.message)+'</p>';return}if(!w.data){out.innerHTML='<div class="asrar-card"><b>'+esc(r.data.name)+'</b><p>'+esc(r.data.phone)+' · نقش: '+esc(r.data.role)+'</p><small>ثبت‌نام: '+dateText(r.data.registered_at)+' · آخرین ورود: '+dateText(r.data.last_login_at)+'</small><p class="asrar-error">اشتراک این حساب جداگانه در بخش فیش اشتراک دیده می‌شود.</p></div>';return}const balance=Number(w.data.balance);if(!Number.isSafeInteger(balance)||balance<0){out.innerHTML='<p class="asrar-error"></p>';return}out.innerHTML='<div class="asrar-card"><b>'+esc(r.data.name)+'</b><p>'+esc(r.data.phone)+' · نقش: '+esc(r.data.role)+'</p><small>ثبت‌نام: '+dateText(r.data.registered_at)+' · آخرین ورود: '+dateText(r.data.last_login_at)+'</small><form id="asrar-role-form" class="asrar-form"><input type="hidden" name="user_id" value="'+r.data.id+'"><label>سطح دسترسی<select name="role"><option value="user" '+(r.data.role==='user'?'selected':'')+'>کاربر</option><option value="admin" '+(r.data.role==='admin'?'selected':'')+'>مدیر</option></select></label><button class="asrar-primary">ذخیره نقش</button><small>برای اعمال نقش جدید، کاربر باید یک‌بار خارج و دوباره وارد شود.</small></form></div>'}
if(f.id==='asrar-role-form'){
 e.preventDefault();if(f.dataset.busy==='1')return;f.dataset.busy='1';const submitButton=f.querySelector('button[type="submit"]');if(submitButton)submitButton.disabled=true;
 try{const d=new FormData(f),role=String(d.get('role')||'');if(!['user','admin'].includes(role)){toast('سطح دسترسی انتخاب‌شده معتبر نیست.',true);return}if(!confirm('سطح دسترسی این حساب به «'+(role==='admin'?'مدیر':'کاربر')+'» تغییر کند؟'))return;const r=await client.rpc('asrar_admin_set_user_role',{p_user_id:d.get('user_id'),p_role:role});if(r.error)toast('تغییر نقش انجام نشد: '+r.error.message,true);else{toast('نقش کاربر ذخیره شد؛ برای اعمال کامل باید دوباره وارد شود.');layer.querySelector('#asrar-user-search')?.requestSubmit()}}
 catch(err){toast('تغییر نقش انجام نشد: '+(err.message||'خطای نامشخص'),true)}
 finally{f.dataset.busy='0';if(submitButton)submitButton.disabled=false}
 return
}
if(f.id==='asrar-coin-adjust'){
 e.preventDefault();if(f.dataset.busy==='1')return;f.dataset.busy='1';const submitButton=f.querySelector('button[type="submit"]');if(submitButton)submitButton.disabled=true;
 try{const d=new FormData(f),delta=Number(d.get('delta')),reason=String(d.get('reason')||'').trim(),balance=Number(f.dataset.balance);if(!Number.isSafeInteger(balance)||balance<0){toast('موجودی مبنا معتبر نیست؛ دوباره کاربر را جست‌وجو کنید.',true);return}if(!Number.isSafeInteger(delta)||delta===0||reason.length<2){toast('تغییر سکه باید عدد صحیح امن و غیرصفر باشد و دلیل آن حداقل دو نویسه داشته باشد.',true);return}if(delta<0&&Math.abs(delta)>balance){toast('مقدار کسر از موجودی فعلی بیشتر است.',true);return}if(!confirm('تغییر موجودی این کاربر ثبت شود؟\nموجودی فعلی: '+money(balance)+' سکه\nتغییر: '+(delta>0?'+':'')+money(delta)+' سکه\nدلیل: '+reason+'\n\nاین عملیات در دفتر گردش ثبت می‌شود.'))return;const r=await client.rpc('asrar_admin_adjust_coins',{p_user_id:d.get('user_id'),p_delta:delta,p_reason:reason});if(r.error)toast('تغییر موجودی انجام نشد: '+r.error.message,true);else{toast('موجودی تغییر کرد.');layer.querySelector('#asrar-user-search')?.requestSubmit()}}
 catch(err){toast('تغییر موجودی انجام نشد: '+(err.message||'خطای نامشخص'),true)}
 finally{f.dataset.busy='0';if(submitButton)submitButton.disabled=false}
 return
}
if(f.id==='asrar-modal-content-form'){e.preventDefault();try{const d=new FormData(f),index=Number(f.dataset.index),api=window.ASRAR_MODAL_EDITOR_API,structure=api.getModal(index,{ramlQuestionId:f.dataset.ramlQuestionId,houseId:f.dataset.houseId,asmaKey:f.dataset.asmaKey}),answers={};(structure.answers||[]).forEach(group=>{answers[group.id]={};group.options.forEach(option=>{answers[group.id][String(option.key)]=String(d.get('answer_'+group.id+'_'+option.key)??option.text)})});await api.saveModal(index,{title:d.get('title'),guide:d.get('guide'),answers,answerContext:{ramlQuestionId:f.dataset.ramlQuestionId,houseId:f.dataset.houseId,asmaKey:f.dataset.asmaKey},vipLocked:d.get('vip_locked')==='on'});modalEditorDataCache=null;toast('نام، راهنما و پاسخ‌های این مودال ذخیره شد.');adminPage('modal-content')}catch(err){toast('ذخیره مودال ناموفق بود: '+(err.message||'خطای نامشخص'),true)}return}
if(f.id==='asrar-raml-question-form'){e.preventDefault();try{const d=new FormData(f),id=Number(d.get('raml_id')),opts=String(d.get('raml_opts')||'').split(/\r?\n/).map(x=>x.trim());await window.ASRAR_MODAL_EDITOR_API.saveRamlQuestion(id,{title:d.get('raml_title'),opts});selectedRamlQuestionId=id;modalEditorDataCache=null;toast('پرسش و ۱۶ پاسخ رمل ذخیره شد.');adminPage('modal-content')}catch(err){toast('ذخیره پرسش رمل ناموفق بود: '+(err.message||'خطای نامشخص'),true)}return}
if(f.id==='asrar-mokashefe-house-form'){e.preventDefault();try{const d=new FormData(f),id=Number(d.get('house_id')),payload={};['name','persianName','arabicName','houseArabicName','arabicText','persianText','summary','shortResult','conclusion'].forEach(k=>payload[k]=d.get(k));await window.ASRAR_MODAL_EDITOR_API.saveMokashefeHouse(id,payload);selectedMokashefeHouseId=id;modalEditorDataCache=null;toast('متن خانه مکاشفه ذخیره شد.');adminPage('modal-content')}catch(err){toast('ذخیره خانه مکاشفه ناموفق بود: '+(err.message||'خطای نامشخص'),true)}return}
if(f.id==='asrar-asma-entry-form'){e.preventDefault();try{const d=new FormData(f),key=Number(d.get('asma_key'));await window.ASRAR_MODAL_EDITOR_API.saveAsmaEntry(key,d.get('asma_value'));selectedAsmaKey=key;modalEditorDataCache=null;toast('نام اسماء ذخیره شد.');adminPage('modal-content')}catch(err){toast('ذخیره اسماء ناموفق بود: '+(err.message||'خطای نامشخص'),true)}return}
if(f.id==='asrar-result-text-form'){e.preventDefault();try{const d=new FormData(f),type=d.get('result_type'),id=Number(d.get('result_number'));await window.ASRAR_MODAL_EDITOR_API.saveResultText(type,id,d.get('result_value'));selectedResultType=type;selectedResultNumber=id;modalEditorDataCache=null;toast('متن پاسخ ذخیره شد.');adminPage('modal-content')}catch(err){toast('ذخیره متن پاسخ ناموفق بود: '+(err.message||'خطای نامشخص'),true)}return}
if(f.id==='asrar-payment-form'){e.preventDefault();if(f.dataset.busy==='1')return;f.dataset.busy='1';const submitButton=f.querySelector('button[type="submit"]');if(submitButton)submitButton.disabled=true;try{const d=new FormData(f),paymentTitle=String(d.get('payment_title')||'').trim(),holder=String(d.get('account_holder')||'').trim(),card=digits(d.get('card_number')).replace(/\D/g,''),iban=String(d.get('iban')||'').toUpperCase().replace(/\s/g,''),instructions=String(d.get('instructions')||''),phone=digits(d.get('support_phone')).replace(/\D/g,'');if(!paymentTitle||paymentTitle.length>100||instructions.length>2000)throw new Error('عنوان پرداخت یا راهنمای پرداخت معتبر نیست.');if(card&&!/^\d{16}$/.test(card))throw new Error('شماره کارت باید دقیقاً ۱۶ رقم باشد.');if(iban&&!/^IR\d{24}$/.test(iban))throw new Error('شماره شبا باید با IR و ۲۴ رقم ادامه یابد.');if(phone&&!/^\d{10,15}$/.test(phone))throw new Error('تلفن پشتیبانی باید بین ۱۰ تا ۱۵ رقم باشد.');if((card||iban)&&!holder)throw new Error('نام صاحب حساب برای اطلاعات پرداخت الزامی است.');if(!card&&!iban)throw new Error('حداقل شماره کارت یا شماره شبا باید ثبت شود.');const r=await client.from('asrar_payment_settings').upsert({id:true,payment_title:paymentTitle,account_holder:holder,card_number:card,iban,instructions,support_phone:phone,updated_at:new Date().toISOString()},{onConflict:'id'}).select('id').maybeSingle();if(r.error||!r.data)throw r.error||new Error('ذخیره تنظیمات پرداخت تأیید نشد.');toast('تنظیمات پرداخت ذخیره شد.')}catch(err){toast('ذخیره تنظیمات پرداخت ناموفق بود: '+(err.message||'خطای نامشخص'),true)}finally{f.dataset.busy='0';if(submitButton)submitButton.disabled=false}}
});
document.addEventListener('click',e=>{let rules=e.target.closest('[data-go="rules"]');if(rules){e.preventDefault();e.stopImmediatePropagation();if(S.user)showRules();else gateView('rules');return}let r=e.target.closest('[data-go="cafe"],[data-go="prof"],[data-go="shop"]');if(r){e.preventDefault();e.stopImmediatePropagation();open(r.dataset.go==='prof'?'profile':r.dataset.go==='shop'?'shop':'wallet');return}let m=e.target.closest('[data-md]');if(m)S.modal=Number(m.dataset.md)||0},true);
document.addEventListener('click',async e=>{
 let b=e.target.closest('.toolform .calculate-btn');if(!b)return;
 if(!S.user){e.preventDefault();e.stopImmediatePropagation();gateView('login');return}
 if(S.admin)return;
 e.preventDefault();e.stopImmediatePropagation();if(b.dataset.busy==='1')return;
 b.dataset.busy='1';b.disabled=true;const form=b.closest('.toolform'),key=b.dataset.coinAction||'modal_'+S.modal;const signature=key+'|'+[...form.querySelectorAll('input,select,textarea')].map(x=>x.type==='file'?'':String(x.value||'')).join('\\u001f');if(b.dataset.spendSignature!==signature){b.dataset.spendSignature=signature;b.dataset.spendRequestId=uid()}const requestId=b.dataset.spendRequestId||uid();let outputs=[];
 try{
  let vipLocks=window.ASRAR_MODAL_VIP_LOCKS;
  if(window.__ASRAR_MODAL_VIP_LOCKS_READY!==true){
   if(typeof window.ASRAR_MEDIA_CONTENT?.load!=='function')throw new Error('تنظیمات دسترسی مودال‌ها بارگذاری نشده است.');
   const content=await window.ASRAR_MEDIA_CONTENT.load();vipLocks=content?.modalOverrides?.vipLocks||{};
   window.ASRAR_MODAL_VIP_LOCKS=vipLocks;window.__ASRAR_MODAL_VIP_LOCKS_READY=true;
  }
  const modalIndex=Number(window.__ASRAR_ACTIVE_MODAL_INDEX),vipLocked=Number.isInteger(modalIndex)&&modalIndex>=0&&vipLocks?.[String(modalIndex)]===true;
  if(vipLocked){
   const sub=await client.from('asrar_user_subscriptions').select('expires_at').eq('user_id',S.user.id).eq('status','active').gt('expires_at',new Date().toISOString()).order('expires_at',{ascending:false}).limit(1).maybeSingle();
   if(sub.error)throw sub.error;
   const until=sub.data?.expires_at?new Date(sub.data.expires_at):null;
   if(!until||until.getTime()<=Date.now()){toast('این مودال VIP است و برای اجرای محاسبه به اشتراک فعال نیاز دارد.',true);open('wallet');return}
  }
  outputs=[...form.querySelectorAll('.result-box,.resultBox,[id$="Result"],[id$="result"]')];
  const prev=outputs.map(el=>({el,display:el.style.display,hidden:el.hidden}));outputs.forEach(el=>{el.style.display='none';el.hidden=false});
  if(typeof b.onclick!=='function')throw new Error('تابع محاسبه تعریف نشده است.');b.onclick.call(b);
  const ok=outputs.some(el=>getComputedStyle(el).display!=='none'&&(el.innerText||el.textContent||'').trim());
  if(!ok){prev.forEach(x=>{x.el.style.display=x.display;x.el.hidden=x.hidden});toast('نتیجه‌ای تولید نشد؛ انجام نشد.',true);return}
  delete b.dataset.spendRequestId;delete b.dataset.spendSignature;
  toast('محاسبه با اشتراک فعال انجام شد.');
 }catch(x){outputs.forEach(el=>{el.style.display='none';el.hidden=true});toast('محاسبه انجام نشد: '+(x.message||'خطای نامشخص'),true)}
 finally{b.dataset.busy='0';b.disabled=false}
},true);
let adminLogoTapCount=0,adminLogoTapStart=0,adminLogoTapTimer=null,adminLogoTapInvalid=false;
function resetAdminLogoSequence(){if(adminLogoTapTimer!==null)clearTimeout(adminLogoTapTimer);adminLogoTapTimer=null;adminLogoTapCount=0;adminLogoTapStart=0;adminLogoTapInvalid=false}
function completeAdminLogoSequence(){const accepted=adminLogoTapCount===5&&!adminLogoTapInvalid;resetAdminLogoSequence();if(!accepted)return;if(S.admin)adminPage('dashboard');else{gateView('admin');adminRequestOtp()}}
function handleAdminLogoTap(e){
 if(e){e.preventDefault();e.stopPropagation()}
 const now=Date.now();
 if(adminLogoTapStart&&now-adminLogoTapStart>=3000){completeAdminLogoSequence()}
 if(!adminLogoTapStart){adminLogoTapStart=now;adminLogoTapCount=0;adminLogoTapInvalid=false;adminLogoTapTimer=setTimeout(completeAdminLogoSequence,3000)}
 if(adminLogoTapInvalid)return;
 adminLogoTapCount++;
 if(adminLogoTapCount>5){adminLogoTapInvalid=true}
}
const logoHost=$('#lw')||$('#lg');
if(logoHost){logoHost.style.cursor='pointer';logoHost.setAttribute('role','button');logoHost.setAttribute('aria-label','ورود مدیریت');logoHost.title='برای ورود مدیریت دقیقاً پنج بار در سه ثانیه ضربه بزنید';logoHost.onclick=null;}
document.addEventListener('click',function(e){const target=e.target&&e.target.closest?e.target.closest('#lw,#lg,.asrar-auth-mark'):null;if(!target)return;handleAdminLogoTap(e)},true);
const fab=$('#fab');if(fab)fab.onclick=()=>open('support');
window.ASRARPlatform={open,openProduct:productDetail,openAdmin:adminPage,showGate:gateView,get state(){return S}};
init();
})();