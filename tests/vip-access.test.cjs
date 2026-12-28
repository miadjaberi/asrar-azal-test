'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const platform=fs.readFileSync('asrar-platform.js','utf8');
const edge=fs.readFileSync('supabase/functions/vip-access-check/index.ts','utf8');
const config=fs.readFileSync('supabase/config.toml','utf8');
test('VIP calculation calls the server entitlement function and fails closed',()=>{
 assert.match(platform,/client\.functions\.invoke\('vip-access-check'/);
 assert.match(platform,/access\.data\?\.allowed!==true/);
 assert.match(platform,/vip-access-check/);
 assert.match(platform,/بررسی دسترسی از سرور ناموفق/);
});
test('VIP edge function authenticates the user and checks only their active unexpired subscription',()=>{
 assert.match(edge,/auth\.getUser\(token\)/);
 assert.match(edge,/\.from\("site_content"\)/);
 assert.match(edge,/siteRow\.content\.modalOverrides/);
 assert.match(edge,/\.eq\("user_id", user\.id\)/);
 assert.match(edge,/\.eq\("status", "active"\)/);
 assert.match(edge,/\.gt\("expires_at", now\)/);
 assert.match(edge,/SUPABASE_SERVICE_ROLE_KEY/);
 assert.match(config,/\[functions\.vip-access-check\][\s\S]*?verify_jwt = true/);
});
