(function(root){
 'use strict';
 function groupAll(rows){
  const groups=new Map();
  (Array.isArray(rows)?rows:[]).filter(Boolean).forEach(row=>{
   const type=String(row.notification_type||'message');
   const relatedId=String(row.related_id||row.thread_id||row.id||'');
   const threadId=String(row.thread_id||'');
   const kind=type.startsWith('product_')?'product':type.startsWith('subscription_')?'subscription':type==='message'?'message':type;
   const key=kind+':'+(kind==='message'?(threadId||relatedId):relatedId);
   if(!groups.has(key))groups.set(key,{kind,relatedId,threadId,rows:[]});
   groups.get(key).rows.push(row);
  });
  return [...groups.values()].map(group=>{
   const allRows=group.rows.slice().sort((a,b)=>Date.parse(b.created_at||0)-Date.parse(a.created_at||0));
   const unreadRows=allRows.filter(row=>!row.read_at);
   const types=new Set(allRows.map(row=>String(row.notification_type||'')));
   let type=allRows[0]?.notification_type||'message',title=allRows[0]?.title||'اعلان جدید';
   if(group.kind==='product'){
    type=types.has('product_order')?'product_order':'product_receipt';
    title=types.has('product_receipt')?'سفارش محصول · رسید پرداخت دریافت شد':'سفارش جدید محصول';
   }else if(group.kind==='subscription'){
    type=types.has('subscription_request')?'subscription_request':'subscription_receipt';
    title=types.has('subscription_receipt')?'اشتراک · فیش پرداخت دریافت شد':'درخواست خرید اشتراک';
   }else if(group.kind==='message'){
    type='message';title=unreadRows.length>1?'پیام‌های جدید کاربر ('+unreadRows.length+')':unreadRows.length===1?'پیام جدید کاربر':'گفت‌وگوی کاربر';
   }
   return {kind:group.kind,relatedId:group.relatedId,threadId:group.threadId,type,title,ids:allRows.map(row=>String(row.id)),unreadIds:unreadRows.map(row=>String(row.id)),createdAt:allRows[0]?.created_at||new Date(0).toISOString()};
  }).sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
 }
 function groupUnread(rows){return groupAll(rows).filter(group=>group.unreadIds.length>0)}
 root.ASRARAdminInbox={groupAll,groupUnread};
 if(typeof module!=='undefined'&&module.exports)module.exports=root.ASRARAdminInbox;
})(typeof window!=='undefined'?window:globalThis);
