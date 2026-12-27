'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const inbox=require('../asrar-admin-inbox.js');
test('only unread notifications enter the active inbox',()=>{
 const groups=inbox.groupUnread([{id:'read',notification_type:'message',thread_id:'t1',read_at:'2026-01-01'},{id:'new',notification_type:'message',thread_id:'t2',read_at:null}]);
 assert.equal(groups.length,1);assert.deepEqual(groups[0].ids,['new']);
});
test('order and receipt notifications for one order form one inbox item',()=>{
 const groups=inbox.groupUnread([{id:'n1',notification_type:'product_order',related_id:'o1',created_at:'2026-12-27T01:00:00Z'},{id:'n2',notification_type:'product_receipt',related_id:'o1',created_at:'2026-12-27T01:01:00Z'}]);
 assert.equal(groups.length,1);assert.equal(groups[0].kind,'product');assert.equal(groups[0].type,'product_order');assert.equal(groups[0].title,'سفارش محصول · رسید پرداخت دریافت شد');assert.deepEqual(groups[0].ids,['n2','n1']);
});
test('subscription request and receipt for one request are grouped',()=>{
 const groups=inbox.groupUnread([{id:'s1',notification_type:'subscription_request',related_id:'r1'},{id:'s2',notification_type:'subscription_receipt',related_id:'r1'}]);
 assert.equal(groups.length,1);assert.equal(groups[0].kind,'subscription');assert.equal(groups[0].ids.length,2);
});
test('unread support messages are grouped by their thread',()=>{
 const groups=inbox.groupUnread([{id:'m1',notification_type:'message',thread_id:'t1',created_at:'2026-12-27T01:00:00Z'},{id:'m2',notification_type:'message',thread_id:'t1',created_at:'2026-12-27T02:00:00Z'},{id:'m3',notification_type:'message',thread_id:'t2'}]);
 assert.equal(groups.length,2);const t1=groups.find(group=>group.threadId==='t1');assert.equal(t1.ids.length,2);assert.equal(t1.title,'پیام‌های جدید کاربر (2)');
});
test('different order IDs remain separate inbox items',()=>{
 const groups=inbox.groupUnread([{id:'a',notification_type:'product_order',related_id:'o1'},{id:'b',notification_type:'product_order',related_id:'o2'}]);
 assert.equal(groups.length,2);
});

test('a later receipt stays grouped with an already-read order alert',()=>{
 const groups=inbox.groupUnread([{id:'order-read',notification_type:'product_order',related_id:'o3',read_at:'2026-12-27T01:00:00Z'},{id:'receipt-new',notification_type:'product_receipt',related_id:'o3',read_at:null,created_at:'2026-12-27T01:01:00Z'}]);
 assert.equal(groups.length,1);assert.equal(groups[0].title,'سفارش محصول · رسید پرداخت دریافت شد');assert.deepEqual(groups[0].unreadIds,['receipt-new']);assert.deepEqual(groups[0].ids,['receipt-new','order-read']);
});

test('active inbox groups read and unread events until specialist handling',()=>{
 const groups=inbox.groupAll([{id:'order-read',notification_type:'product_order',related_id:'o4',read_at:'2026-12-27T01:00:00Z'},{id:'receipt-new',notification_type:'product_receipt',related_id:'o4',read_at:null,created_at:'2026-12-27T01:01:00Z'}]);
 assert.equal(groups.length,1);assert.deepEqual(groups[0].ids,['receipt-new','order-read']);assert.deepEqual(groups[0].unreadIds,['receipt-new']);
});
test('resolved notifications remain in grouping history but have no unread IDs',()=>{
 const groups=inbox.groupAll([{id:'done',notification_type:'product_order',related_id:'o5',read_at:'2026-12-27T01:00:00Z'}]);
 assert.equal(groups.length,1);assert.deepEqual(groups[0].unreadIds,[]);
});
