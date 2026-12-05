const assert = require('node:assert/strict');
const { test } = require('node:test');
const { notifyAssignee, getUserWorkload } = require('./integrations.service');

// Note how much setup the happy path needs: notifyAssignee only runs if you
// monkeypatch global.fetch, and getUserWorkload only runs if you inject a db
// stub. That is exactly the extra work the reproduction sandbox has to invent
// on its own — and why these two bugs stress the pipeline.

test('notifyAssignee returns the message id from the webhook', async () => {
  const original = global.fetch;
  global.fetch = async () => ({ json: async () => ({ ts: '1699999999.0042' }) });
  try {
    const ts = await notifyAssignee('https://hooks.example/abc', { name: 'Sam' }, { title: 'Ship it' });
    assert.equal(ts, '1699999999.0042');
  } finally {
    global.fetch = original;
  }
});

test('getUserWorkload returns the open-task count', async () => {
  const db = { query: async () => ({ rows: [{ count: 3 }] }) };
  assert.equal(await getUserWorkload(db, 'user_sam'), 3);
});
