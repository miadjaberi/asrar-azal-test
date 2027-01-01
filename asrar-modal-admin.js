/* اسرار ازل — ویرایشگر مدیریتی مودال‌ها، متصل به داده‌ها و API موجود */
(function(){
'use strict';
const API=function(){return window.ASRAR_MODAL_EDITOR_API;};
const $=function(root,selector){return root.querySelector(selector);};
const esc=function(value){return String(value==null?'':value).replace(/[&<>"']/g,function(char){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]});};
let catalog=null,index=0,context={ramlQuestionId:1,houseId:1,asmaKey:''},busy=false;
const styles='<style>'+
'#asrarModalAdminRoot{color:var(--ink,#f3e8cf);direction:rtl}'+
'#asrarModalAdminRoot .ma-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:0 0 12px}'+
'#asrarModalAdminRoot .ma-head h3{margin:0;color:var(--gold,#d7b76b)}'+
'#asrarModalAdminRoot .ma-layout{display:grid;grid-template-columns:minmax(180px,.75fr) minmax(0,2fr);gap:12px;align-items:start}'+
'#asrarModalAdminRoot .ma-list,#asrarModalAdminRoot .ma-editor{border:1px solid #55457e;border-radius:14px;padding:10px;background:rgba(17,12,39,.72);min-width:0}'+
'#asrarModalAdminRoot .ma-list{max-height:68vh;overflow:auto}'+
'#asrarModalAdminRoot .ma-item{display:flex;align-items:center;gap:8px;width:100%;text-align:right;margin:0 0 7px;padding:9px;border:1px solid #51456d;border-radius:10px;background:#17112b;color:#f5eddb;cursor:pointer}'+
'#asrarModalAdminRoot .ma-item.on{border-color:var(--gold,#d7b76b);background:#292044}'+
'#asrarModalAdminRoot .ma-num{font-size:11px;color:#c5b5e9;min-width:24px}'+
'#asrarModalAdminRoot .ma-small{display:block;color:#b9aecb;font-size:11px;margin-top:3px}'+
'#asrarModalAdminRoot .ma-editor h4{margin:4px 0 10px;color:var(--gold,#d7b76b)}'+
'#asrarModalAdminRoot .ma-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}'+
'#asrarModalAdminRoot .ma-field{display:flex;flex-direction:column;gap:5px;min-width:0;margin-bottom:9px}'+
'#asrarModalAdminRoot .ma-field.full{grid-column:1/-1}'+
'#asrarModalAdminRoot label{font-size:12px;color:#e5d7b8}'+
'#asrarModalAdminRoot input:not([type=checkbox]),#asrarModalAdminRoot textarea,#asrarModalAdminRoot select{width:100%;box-sizing:border-box;border:1px solid #655987;border-radius:9px;background:#100d20;color:#fff;padding:9px;font:inherit;font-size:13px;min-width:0}'+
'#asrarModalAdminRoot textarea{min-height:74px;resize:vertical;line-height:1.8}'+
'#asrarModalAdminRoot .ma-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}'+
'#asrarModalAdminRoot .ma-btn{border:1px solid #7d68ad;border-radius:9px;background:#322653;color:#fff;padding:9px 13px;font:inherit;font-size:12px;cursor:pointer}'+
'#asrarModalAdminRoot .ma-btn.primary{background:#80622d;border-color:#cba85b;color:#fff8e6}'+
'#asrarModalAdminRoot .ma-btn.danger{background:#482333;border-color:#8d5367}'+
'#asrarModalAdminRoot .ma-note{font-size:11px;line-height:1.8;color:#c3b9d5;margin:6px 0 10px}'+
'#asrarModalAdminRoot .ma-preview{width:100%;max-height:150px;object-fit:cover;border-radius:10px;border:1px solid #75649a;background:#17112b}'+
'#asrarModalAdminRoot .ma-answer{border:1px solid #554875;border-radius:10px;margin:9px 0;padding:9px}'+
'#asrarModalAdminRoot .ma-answer summary{cursor:pointer;color:#e5ca8d;font-size:13px}'+
'#asrarModalAdminRoot .ma-answer .ma-field{margin-top:8px}'+
'#asrarModalAdminRoot .ma-status{font-size:12px;min-height:22px;color:#d9c99f;margin-top:8px}'+
'#asrarModalAdminRoot .ma-check{display:flex;align-items:center;gap:8px;padding:10px;border:1px solid #554875;border-radius:10px}'+
'#asrarModalAdminRoot .ma-check input{width:18px;height:18px}'+
'@media(max-width:680px){#asrarModalAdminRoot .ma-layout{grid-template-columns:1fr}#asrarModalAdminRoot .ma-list{max-height:240px}#asrarModalAdminRoot .ma-grid{grid-template-columns:1fr}}'+
'</style>';
function getModal(){return API().getModal(index,context);}
function status(root,message){const el=$(root,'[data-ma-status]');if(el)el.textContent=message||'';}
function render(root){
 if(!catalog){root.innerHTML=styles+'<div class="box">در حال دریافت فهرست مودال‌ها…</div>';return;}
 const modal=catalog.modals[index],data=getModal();
 const ramlQuestion=index===15?(catalog.ramlQuestions||[]).find(function(q){return Number(q.id)===Number(context.ramlQuestionId);})||catalog.ramlQuestions[0]:null;
 const house=index===17?(catalog.mokashefeHouses||[]).find(function(h){return Number(h.id)===Number(context.houseId);})||catalog.mokashefeHouses[0]:null;
 const asma=index===19?(catalog.asmaEntries||[]).find(function(x){return String(x.key)===String(context.asmaKey);})||catalog.asmaEntries[0]:null;
 if(index===15&&ramlQuestion)context.ramlQuestionId=ramlQuestion.id;
 if(index===17&&house)context.houseId=house.id;
 if(index===19&&asma)context.asmaKey=String(asma.key);
 let contextControls='';
 if(index===15)contextControls='<div class="ma-field"><label>انتخاب سؤال قرعه موکلین</label><select aria-label="انتخاب سؤال قرعه موکلین" data-ma-context="ramlQuestionId">'+(catalog.ramlQuestions||[]).map(function(q){return '<option value="'+q.id+'" '+(Number(q.id)===Number(context.ramlQuestionId)?'selected':'')+'>سؤال '+q.id+' — '+esc(q.title)+'</option>';}).join('')+'</select></div>';
 else if(index===17)contextControls='<div class="ma-field"><label>انتخاب خانه مکاشفه</label><select aria-label="انتخاب خانه مکاشفه" data-ma-context="houseId">'+(catalog.mokashefeHouses||[]).map(function(h){return '<option value="'+h.id+'" '+(Number(h.id)===Number(context.houseId)?'selected':'')+'>خانه '+h.id+' — '+esc(h.name||h.persianName||'')+'</option>';}).join('')+'</select></div>';
 else if(index===19)contextControls='<div class="ma-field"><label>انتخاب شماره اسماء</label><select aria-label="انتخاب شماره اسماء" data-ma-context="asmaKey">'+(catalog.asmaEntries||[]).map(function(x){return '<option value="'+esc(x.key)+'" '+(String(x.key)===String(context.asmaKey)?'selected':'')+'>'+x.key+' — '+esc(x.value)+'</option>';}).join('')+'</select></div>';
 const fieldHtml=(data.fields||[]).map(function(field){
  let html='<div class="ma-field"><label>'+esc(field.label||field.id)+' <span class="ma-small">'+esc(field.id)+' · '+esc(field.type)+'</span></label>';
  if(field.label)html+='<input aria-label="برچسب فیلد '+esc(field.label||field.id)+'" data-ma-field="'+esc(field.id)+'" data-ma-prop="label" value="'+esc(field.label)+'" placeholder="برچسب ورودی">';
  html+='<input aria-label="راهنمای فیلد '+esc(field.label||field.id)+'" data-ma-field="'+esc(field.id)+'" data-ma-prop="placeholder" value="'+esc(field.placeholder)+'" placeholder="راهنمای داخل ورودی">';
  if(field.type==='select')html+='<textarea aria-label="گزینه‌های فیلد '+esc(field.label||field.id)+'" data-ma-field="'+esc(field.id)+'" data-ma-prop="options" placeholder="هر گزینه در یک خط">'+esc(field.options.map(function(x){return x.text;}).join('\n'))+'</textarea>';
  return html+'</div>';
 }).join('');
 const buttonHtml=(data.buttons||[]).map(function(button){return '<div class="ma-field"><label>متن دکمه '+(button.index+1)+' <span class="ma-small">'+esc(button.handler)+'</span></label><input aria-label="متن دکمه '+(button.index+1)+'" data-ma-button="'+button.index+'" value="'+esc(button.text)+'"></div>';}).join('');
 const choiceHtml=(data.choices||[]).map(function(choice){return '<div class="ma-field"><label>گزینه '+esc(choice.key)+'</label><input aria-label="متن گزینه '+esc(choice.key)+'" data-ma-choice="'+esc(choice.key)+'" value="'+esc(choice.text)+'"></div>';}).join('');
 const answerHtml=(data.answers||[]).map(function(group){
  return '<details class="ma-answer" open><summary>'+esc(group.title)+' ('+group.options.length+')</summary>'+group.options.map(function(option){return '<div class="ma-field"><label>'+esc(option.key)+'</label><textarea data-ma-answer-group="'+esc(group.id)+'" data-ma-answer-key="'+esc(option.key)+'">'+esc(option.text)+'</textarea></div>';}).join('')+'</details>';
 }).join('');
 const imageHtml=data.imageUrl?'<img class="ma-preview" src="'+esc(data.imageUrl)+'" alt="تصویر مودال">':'<div class="ma-preview" style="height:84px;display:grid;place-items:center;color:#c8b7e5">تصویری برای این مودال ثبت نشده است</div>';
 let html=styles;
 html+='<div class="ma-head"><h3>مدیریت و ویرایش مودال‌ها</h3><span class="ma-small">'+catalog.modals.length+' مودال ثبت‌شده · ذخیره آنلاین</span></div>';
 html+='<div class="ma-layout"><aside class="ma-list" aria-label="فهرست مودال‌ها">';
 html+=catalog.modals.map(function(m){return '<button type="button" class="ma-item '+(Number(m.index)===Number(index)?'on':'')+'" data-ma-select="'+m.index+'"><span class="ma-num">'+String(m.index+1).padStart(2,'0')+'</span><span><b>'+esc(m.title)+'</b><span class="ma-small">'+(m.vipLocked?'قفل VIP':'آزاد')+(m.imageUrl?' · تصویر دارد':'')+'</span></span></button>';}).join('');
 html+='</aside><section class="ma-editor"><h4>✏️ ویرایش: '+esc(modal.title)+'</h4>';
 html+='<p class="ma-note">شناسه و منطق محاسباتی این مودال ثابت می‌ماند. تغییرات فقط روی عنوان، راهنما، فیلدهای قابل ویرایش، پاسخ‌های نمایشی، تصویر و وضعیت VIP اعمال می‌شود.</p>';
 html+='<div class="ma-grid">';
 html+='<div class="ma-field"><label>عنوان مودال</label><input aria-label="عنوان مودال" data-ma-meta="title" maxlength="100" value="'+esc(data.title)+'"></div>';
 html+='<div class="ma-field"><label>زیرعنوان</label><input aria-label="زیرعنوان مودال" data-ma-meta="subtitle" maxlength="160" value="'+esc(data.subtitle)+'"></div>';
 html+='<div class="ma-field full"><label>متن راهنمای مودال</label><textarea aria-label="متن راهنمای مودال" data-ma-meta="guide" maxlength="6000">'+esc(data.guide)+'</textarea></div>';
 html+='<div class="ma-field full"><label>تصویر مودال · انتخاب از گالری گوشی</label>'+imageHtml+'<input type="file" aria-label="تصویر مودال" accept="image/jpeg,image/png,image/webp" data-ma-image style="margin-top:7px"><span class="ma-small">JPG / PNG / WEBP · حداکثر ۵ مگابایت</span><div class="ma-actions"><button class="ma-btn danger" type="button" data-ma-remove-image>حذف تصویر از مودال</button></div></div>';
 html+=contextControls+'<label class="ma-check"><input type="checkbox" data-ma-vip '+(data.vipLocked?'checked':'')+'> قفل VIP برای این مودال</label></div>';
 html+='<h4>فیلدهای فرم</h4><div class="ma-grid">'+(fieldHtml||'<p class="ma-note">این مودال فیلد قابل ویرایش عمومی ندارد.</p>')+'</div>';
 html+='<h4>دکمه‌ها و گزینه‌های انتخاب</h4><div class="ma-grid">'+buttonHtml+choiceHtml+'</div>';
 html+='<h4>متن پاسخ‌ها و نتایج</h4><p class="ma-note">برای بانک‌های چندبخشی، انتخاب سؤال یا خانه در بالای فرم، بخش مربوط را عوض می‌کند. پاسخ‌های بخش‌های دیگر حفظ می‌شوند.</p>'+(answerHtml||'<p class="ma-note">برای این مودال بانک پاسخ مستقلی ثبت نشده است.</p>');
 if(index===15&&ramlQuestion)html+='<input type="hidden" data-ma-raml-title value="'+esc(ramlQuestion.title)+'">';
 html+='<div class="ma-actions"><button type="button" class="ma-btn primary" data-ma-save>💾 ذخیره همه تغییرات این مودال</button><button type="button" class="ma-btn" data-ma-refresh>بازخوانی از سرور</button></div><div class="ma-status" data-ma-status></div></section></div>';
 root.innerHTML=html;
}
function collect(root){
 const fields={},buttons={},choices={},answers={};
 root.querySelectorAll('[data-ma-field]').forEach(function(el){const id=el.dataset.maField,prop=el.dataset.maProp;fields[id]=fields[id]||{};if(prop==='options')fields[id].options=el.value.split(/\r?\n/);else fields[id][prop]=el.value;});
 root.querySelectorAll('[data-ma-button]').forEach(function(el){buttons[el.dataset.maButton]=el.value;});
 root.querySelectorAll('[data-ma-choice]').forEach(function(el){choices[el.dataset.maChoice]=el.value;});
 root.querySelectorAll('[data-ma-answer-group]').forEach(function(el){const group=el.dataset.maAnswerGroup;answers[group]=answers[group]||{};answers[group][el.dataset.maAnswerKey]=el.value;});
 return {title:$(root,'[data-ma-meta="title"]').value,subtitle:$(root,'[data-ma-meta="subtitle"]').value,guide:$(root,'[data-ma-meta="guide"]').value,vipLocked:!!$(root,'[data-ma-vip]').checked,fields:fields,buttons:buttons,choices:choices,answers:answers,answerContext:Object.assign({},context)};
}
async function uploadImage(root,file){
 if(!file)return;
 const types={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
 if(!types[file.type]||file.size<1||file.size>5242880)throw new Error('تصویر باید JPG، PNG یا WEBP و حداکثر ۵ مگابایت باشد.');
 const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
 const valid=(file.type==='image/jpeg'&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)||(file.type==='image/png'&&bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71)||(file.type==='image/webp'&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP');
 if(!valid)throw new Error('محتوای فایل با نوع تصویر اعلام‌شده سازگار نیست.');
 const cfg=window.ASRAR_SUPABASE_CONFIG||{};
 if(typeof sbClient==='undefined'||!sbClient)throw new Error('اتصال ذخیره‌سازی در دسترس نیست.');
 const ext=types[file.type],name=String(file.name||'modal-image').replace(/\.[^.]+$/,'').toLowerCase().replace(/[^a-z0-9._-]+/g,'-').slice(-48)||'modal-image';
 const path='modal-covers/'+(index+1)+'-'+Date.now()+'-'+name+'.'+ext,bucket=cfg.storageBucket||'asrar-assets';
 const result=await sbClient.storage.from(bucket).upload(path,file,{upsert:false,contentType:file.type});
 if(result.error)throw result.error;
 const pub=sbClient.storage.from(bucket).getPublicUrl(result.data.path),url=pub&&pub.data&&pub.data.publicUrl;
 if(!url)throw new Error('آدرس عمومی تصویر ساخته نشد؛ فایل در فضای ذخیره‌سازی باقی مانده است.');
 await API().saveModalImage(index,url);catalog=await API().load();render(root);status(root,'تصویر آپلود و به مودال متصل شد.');
}
async function mount(){
 const root=document.getElementById('asrarModalAdminRoot');if(!root)return;
 if(root.dataset.bound!=='1'){
  root.dataset.bound='1';
  root.addEventListener('click',async function(event){
   const button=event.target.closest('button');if(!button)return;
   if(button.dataset.maSelect!==undefined){index=Number(button.dataset.maSelect);render(root);return;}
   if(button.hasAttribute('data-ma-refresh')){try{catalog=await API().load();render(root);status(root,'اطلاعات از سرور بازخوانی شد.');}catch(e){status(root,'خطا: '+e.message);}return;}
   if(button.hasAttribute('data-ma-remove-image')){try{await API().saveModalImage(index,'');catalog=await API().load();render(root);status(root,'تصویر از مودال جدا شد.');}catch(e){status(root,'خطا: '+e.message);}return;}
   if(button.hasAttribute('data-ma-save')){
    if(busy)return;busy=true;status(root,'در حال ذخیره روی سرور…');
    try{
     const payload=collect(root);await API().saveModal(index,payload);
     if(index===15){const q=(catalog.ramlQuestions||[]).find(function(x){return Number(x.id)===Number(context.ramlQuestionId);}),group=payload.answers['raml_question_'+context.ramlQuestionId];if(q&&group){const opts=Array.from({length:16},function(_,i){return String(group[String(i+1)]||'');});await API().saveRamlQuestion(q.id,{title:$(root,'[data-ma-raml-title]')?.value||q.title,opts:opts});}}
     catalog=await API().load();render(root);status(root,'ذخیره شد؛ داده مودال از Supabase دوباره خوانده شد.');
    }catch(e){status(root,'ذخیره ناموفق: '+(e.message||'خطای نامشخص'));}finally{busy=false;}
   }
  });
  root.addEventListener('change',async function(event){
   const el=event.target;
   if(el.matches('[data-ma-context]')){context[el.dataset.maContext]=el.value;render(root);return;}
   if(el.matches('[data-ma-image]')){try{status(root,'در حال بررسی و آپلود تصویر…');await uploadImage(root,el.files&&el.files[0]);}catch(e){status(root,'خطا در آپلود: '+(e.message||'خطای نامشخص'));}}
  });
 }
 try{catalog=await API().load();if(!catalog.modals||!catalog.modals.length)throw new Error('فهرست مودال‌ها خالی است.');if(!context.asmaKey&&catalog.asmaEntries&&catalog.asmaEntries.length)context.asmaKey=String(catalog.asmaEntries[0].key);render(root);}
 catch(error){root.innerHTML=styles+'<div class="box">ویرایشگر مودال‌ها بارگذاری نشد: '+esc(error.message)+' <button type="button" class="ma-btn" data-ma-retry>تلاش دوباره</button></div>';const retry=root.querySelector('[data-ma-retry]');if(retry)retry.addEventListener('click',mount);}
}
window.ASRAR_MODAL_ADMIN_RENDER=mount;
})();