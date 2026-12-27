'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const notifications = require('../asrar-notifications.js');

class FakeQuery {
  constructor(client, table) {
    this.client = client;
    this.table = table;
    this.ops = [];
    client.queries.push(this);
  }
  select(...args) { this.ops.push(['select', ...args]); return this; }
  update(value) { this.ops.push(['update', value]); return this; }
  eq(...args) { this.ops.push(['eq', ...args]); return this; }
  is(...args) { this.ops.push(['is', ...args]); return this; }
  order(...args) { this.ops.push(['order', ...args]); return this; }
  limit(...args) { this.ops.push(['limit', ...args]); return this; }
  then(resolve, reject) {
    return Promise.resolve({ data: [], count: 0, error: null }).then(resolve, reject);
  }
  async maybeSingle() { return { data: { id: 'notice-1' }, error: null }; }
}
function fakeClient() {
  return {
    queries: [],
    from(table) { return new FakeQuery(this, table); },
    channel() {
      return { on() { return this; }, subscribe() { return this; } };
    },
    async removeChannel() {}
  };
}
function lastQuery(client) { return client.queries[client.queries.length - 1]; }

test('user reads are scoped to one notification and that user', async () => {
  const client = fakeClient();
  await notifications.start({ client, user: { id: 'user-17' }, role: 'user' });
  await notifications.markOne('notice-1');
  const q = client.queries.findLast(x => x.ops.some(op => op[0] === 'update'));
  assert.equal(q.table, 'asrar_notifications');
  const update = q.ops.find(x => x[0] === 'update');
  assert.equal(update[0], 'update');
  assert.equal(typeof update[1].read_at, 'string');
  assert.ok(q.ops.some(x => x[0] === 'eq' && x[1] === 'id' && x[2] === 'notice-1'));
  assert.ok(q.ops.some(x => x[0] === 'eq' && x[1] === 'recipient_role' && x[2] === 'user'));
  assert.ok(q.ops.some(x => x[0] === 'eq' && x[1] === 'recipient_id' && x[2] === 'user-17'));
  assert.ok(q.ops.some(x => x[0] === 'is' && x[1] === 'read_at' && x[2] === null));
  await notifications.stop();
});

test('notification history does not request or expose message body', async () => {
  const client = fakeClient();
  await notifications.start({ client, user: { id: 'user-22' }, role: 'user' });
  await notifications.list(100);
  const q = lastQuery(client);
  const selection = q.ops.find(x => x[0] === 'select')[1];
  assert.match(selection, /read_at/);
  assert.doesNotMatch(selection, /body/);
  assert.ok(q.ops.some(x => x[0] === 'eq' && x[1] === 'recipient_id' && x[2] === 'user-22'));
  assert.equal(client.queries.some(query => query.ops.some(op => op[0] === 'update')), false, 'opening history must never mark rows read');
  await notifications.stop();
});

test('mark all is restricted to admin notifications', async () => {
  const client = fakeClient();
  await notifications.start({ client, user: { id: 'admin-1' }, role: 'admin' });
  await notifications.markAllAdmin();
  const q = client.queries.findLast(x => x.ops.some(op => op[0] === 'update'));
  assert.ok(q.ops.some(x => x[0] === 'eq' && x[1] === 'recipient_role' && x[2] === 'admin'));
  assert.ok(q.ops.some(x => x[0] === 'is' && x[1] === 'read_at' && x[2] === null));
  await notifications.stop();
});

test('users cannot invoke the admin mark-all action', async () => {
  const client = fakeClient();
  await notifications.start({ client, user: { id: 'user-9' }, role: 'user' });
  await assert.rejects(() => notifications.markAllAdmin(), /فقط برای حساب مدیر/);
  await notifications.stop();
});
