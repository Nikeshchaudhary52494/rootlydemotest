require('dotenv/config');
const express = require('express');
const { RootlyAI } = require('@rootly.ai/node');
const { projects, tasks, tasksForProject, findTask, users } = require('./src/store');
const {
  renameTask,
  nextDueTask,
  topPriorityTask,
  scheduleTask,
  assignTask,
} = require('./src/tasks.service');
const { notifyAssignee, getUserWorkload } = require('./src/integrations.service');
const { createDb } = require('./src/db');

const db = createDb();

const rootlyAI = new RootlyAI({
  apiKey: process.env.ROOTLY_AI_API_KEY,
  serverUrl: process.env.ROOTLY_AI_SERVER_URL || 'http://localhost:3001',
  serviceName: 'task-manager',
  environment: 'production',
  release: '1.0.0',
  debug: true,
});

rootlyAI.init();

const app = express();
app.use(express.json());
const port = process.env.PORT || 4000;

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// --- Task manager REST API ---------------------------------------------------
// Handlers are async + unwrapped on purpose: Express 4 does not catch a throw
// inside an async handler, so a bug becomes a genuine unhandledRejection that
// the SDK's process-level listener reports, with a stack trace pointing at
// src/tasks.service.js. The happy path responds normally. See BUGS.md.

app.get('/projects', (_req, res) => res.json(projects));

app.get('/projects/:projectId/tasks', (req, res) => {
  res.json(tasksForProject(req.params.projectId));
});

// Soonest-due task in a project. Crashes for a project with no tasks
// (e.g. proj_empty) — nextDueTask reads [0].title of an empty list.
app.get('/projects/:projectId/next-due', async (req, res) => {
  const tasks = tasksForProject(req.params.projectId);
  res.json({ nextDue: nextDueTask(tasks) });
});

// Highest-priority task in a project. Crashes for an empty project —
// reduce() has no initial value.
app.get('/projects/:projectId/top-priority', async (req, res) => {
  const tasks = tasksForProject(req.params.projectId);
  res.json({ topPriority: topPriorityTask(tasks) });
});

// Rename a task. Crashes for an unknown id — no existence check.
app.post('/tasks/:id/rename', async (req, res) => {
  const task = renameTask(tasks, req.params.id, req.body.title);
  res.json(task);
});

// Set a task's due date. Crashes for an unparseable date string — no input
// validation (try: { "dueDate": "next tuesday" }).
app.post('/tasks/:id/schedule', async (req, res) => {
  const task = findTask(req.params.id);
  res.json(scheduleTask(task, req.body.dueDate));
});

// Assign a task to a user. Crashes for an unknown userId — no user check.
app.post('/tasks/:id/assign', async (req, res) => {
  const user = assignTask(users, req.body.userId, req.params.id);
  res.json({ assignedTo: user.id, assignedTaskIds: user.assignedTaskIds });
});

// --- Stress bugs: external API + database ------------------------------------
// These crash on a real dependency outside this process, so the sandbox
// (--network none, no database) can't reproduce them — the pipeline should
// STOP rather than open a PR. See BUGS.md.

// External API: notify the assignee's chat webhook. Crashes when the webhook
// is unreachable or returns a non-JSON body.
app.post('/tasks/:id/notify', async (req, res) => {
  const task = findTask(req.params.id);
  const user = users.find((u) => u.id === req.body.userId);
  const webhookUrl = process.env.WEBHOOK_URL || 'https://hooks.example.invalid/task-events';
  const messageId = await notifyAssignee(webhookUrl, user, task);
  res.json({ notified: true, messageId });
});

// Database: a user's open-task count. Crashes when the database is unreachable
// (infra) or returns no rows (code).
app.get('/users/:id/workload', async (req, res) => {
  res.json({ userId: req.params.id, openTasks: await getUserWorkload(db, req.params.id) });
});

app.listen(port, () => {
  console.log(`Task manager listening on http://localhost:${port}`);
});
