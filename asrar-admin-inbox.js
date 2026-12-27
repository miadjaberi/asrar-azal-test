(function(root){
 'use strict';
 function groupUnread(rows){
  const groups=new Map();
  (Array.isArray(rows)?rows:[]).filter(row=>row&&!row.read_at).forEach(row=>{
   const type=String(row.notification_type||'message');
   const relatedId=String(row.related_id||row.thread_id||row.id||'');
   const threadId=String(row.thread_id||'');
   const kind=type.startsWith('product_')?'product':type.startsWith('subscription_')?'subscription':type==='message'?'message':type;
   const key=kind+':'+(kind==='message'?(threadId||relatedId):relatedId);
   if(!groups.has(key))groups.set(key,{kind,relatedId,threadId,rows:[]});
   groups.get(key).rows.push(row);
  });
  return [...groups.values()].map(group=>{
   const rows=group.rows.slice().sort((a,b)=>Date.parse(b.created_at||0)-Date.parse(a.created_at||0));
   const types=new Set(rows.map(row=>String(row.notification_type||'')));
   let type=rows[0]?.notification_type||'message',title=rows[0]?.title||'اعلان جدید';
   if(group.kind==='product'){
    type=types.has('product_order')?'product_order':'product_receipt';
    title=types.has('product_receipt')?'سفارش محصول · رسید پرداخت دریافت شد':'سفارش جدید محصول';
   }else if(group.kind==='subscription'){
    type=types.has('subscription_request')?'subscription_request':'subscription_receipt';
    title=types.has('subscription_receipt')?'اشتراک · فیش پرداخت دریافت شد':'درخواست خرید اشتراک';
   }else if(group.kind==='message'){
    type='message';title=rows.length>1?'پیام‌های جدید کاربر ('+rows.length+')':'پیام جدید کاربر';
   }
   return {kind:group.kind,relatedId:group.relatedId,threadId:group.threadId,type,title,ids:rows.map(row=>String(row.id)),createdAt:rows[0]?.created_at||new Date(0).toISOString()};
  }).sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
 }
 root.ASRARAdminInbox={groupUnread};
})(typeof window!=='undefined'?window:globalThis);
