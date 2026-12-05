// Integrations with systems outside this process: a chat webhook (an external
// HTTP API) and the database. Both bugs below pass every local demo and only
// fail in production — and, unlike the bugs in tasks.service.js, they are hard
// for the reproduction sandbox (--network none, no database) to reproduce at
// all. See BUGS.md: these are meant to STRESS the pipeline, not sail through.

// Notify a user's chat webhook that a task was assigned to them (a Slack-style
// incoming webhook in production).
// BUG: assumes the call succeeds and returns JSON carrying a message id. A
// down endpoint or a timeout makes fetch() reject; an HTML error page makes
// res.json() throw; a 4xx/5xx with an empty body leaves body.ts undefined.
// None of it is handled, so a flaky webhook 500s the whole assignment request.
async function notifyAssignee(webhookUrl, user, task) {
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text: `${task.title} assigned to ${user.name}` }),
  });
  const body = await res.json();
  return body.ts;
}

// Count a user's open tasks from the database.
// BUG: assumes the query returns a row. A user with no tasks (zero rows) makes
// result.rows[0] undefined, so reading .count throws. And if the database is
// unreachable, db.query() itself rejects — an infra failure no code change can
// fix. Both are described in BUGS.md.
async function getUserWorkload(db, userId) {
  const result = await db.query(
    'SELECT COUNT(*)::int AS count FROM tasks WHERE assignee_id = $1 AND status = $2',
    [userId, 'todo'],
  );
  return result.rows[0].count;
}

module.exports = { notifyAssignee, getUserWorkload };
