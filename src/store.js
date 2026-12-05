// In-memory data for the task manager. Resets on restart — this is a demo
// datastore, not a database. A real deployment would swap these arrays for
// Postgres, but the service logic (and its bugs) would be identical.

const projects = [
  { id: 'proj_website', name: 'Website relaunch' },
  { id: 'proj_mobile', name: 'Mobile app v2' },
  { id: 'proj_empty', name: 'Q2 planning' }, // no tasks yet — a real, common state
];

const tasks = [
  { id: 'task_1', projectId: 'proj_website', title: 'Design hero section', status: 'todo', priority: 3, estimateHours: 8, dueDate: '2026-01-20T00:00:00.000Z' },
  { id: 'task_2', projectId: 'proj_website', title: 'Wire up checkout', status: 'done', priority: 5, estimateHours: 13, dueDate: '2026-01-12T00:00:00.000Z' },
  { id: 'task_3', projectId: 'proj_website', title: 'SEO metadata pass', status: 'todo', priority: 2, estimateHours: 3, dueDate: '2026-02-02T00:00:00.000Z' },
  { id: 'task_4', projectId: 'proj_mobile', title: 'Push notifications', status: 'todo', priority: 4, estimateHours: 21, dueDate: '2026-01-28T00:00:00.000Z' },
];

const users = [
  { id: 'user_priya', name: 'Priya', assignedTaskIds: ['task_2'] },
  { id: 'user_sam', name: 'Sam', assignedTaskIds: [] },
];

const tasksForProject = (projectId) => tasks.filter((t) => t.projectId === projectId);
const findTask = (id) => tasks.find((t) => t.id === id);

module.exports = { projects, tasks, users, tasksForProject, findTask };
