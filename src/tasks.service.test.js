const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
  renameTask,
  nextDueTask,
  topPriorityTask,
  scheduleTask,
  assignTask,
} = require('./tasks.service');

const sampleTasks = () => [
  { id: 'task_1', title: 'Design hero section', priority: 3, dueDate: '2026-01-20T00:00:00.000Z' },
  { id: 'task_2', title: 'Wire up checkout', priority: 5, dueDate: '2026-01-12T00:00:00.000Z' },
];

test('renameTask updates the matching task title', () => {
  const tasks = sampleTasks();
  renameTask(tasks, 'task_1', 'Design landing hero');
  assert.equal(tasks[0].title, 'Design landing hero');
});

test('nextDueTask returns the soonest-due task title', () => {
  assert.equal(nextDueTask(sampleTasks()), 'Wire up checkout');
});

test('topPriorityTask returns the highest-priority task', () => {
  assert.equal(topPriorityTask(sampleTasks()).id, 'task_2');
});

test('scheduleTask sets an ISO due date from valid input', () => {
  const task = { id: 'task_1' };
  scheduleTask(task, '2026-03-01');
  assert.equal(task.dueDate, '2026-03-01T00:00:00.000Z');
});

test('assignTask appends the task to the user', () => {
  const users = [{ id: 'user_sam', assignedTaskIds: [] }];
  assignTask(users, 'user_sam', 'task_1');
  assert.deepEqual(users[0].assignedTaskIds, ['task_1']);
});
