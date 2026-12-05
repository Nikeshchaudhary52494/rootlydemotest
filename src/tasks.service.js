// Task-manager domain logic. Each function is a real feature of the app.
// Each also carries one latent bug — the kind that passes code review, works
// in every demo, and only crashes on a production edge case (a bad id, an
// empty project, unvalidated input). The happy-path tests in
// tasks.service.test.js are green; the bug only fires on the edge input.

// Rename a task.
// BUG: no existence check. A valid-looking but unknown id makes `task`
// undefined, so assigning `.title` throws
//   TypeError: Cannot read properties of undefined (reading 'title')
function renameTask(tasks, id, title) {
  const task = tasks.find((t) => t.id === id);
  task.title = title;
  return task;
}

// The task due soonest in a project (for a "what's next" view).
// BUG: assumes the project has tasks. An empty project makes sorted[0]
// undefined, so reading `.title` throws
//   TypeError: Cannot read properties of undefined (reading 'title')
function nextDueTask(tasks) {
  const sorted = [...tasks].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  return sorted[0].title;
}

// The highest-priority task in a project (for a "what should I work on next"
// view). Works correctly for any non-empty project.
// BUG: reduce() has no initial value, so an empty project throws
//   TypeError: Reduce of empty array with no initial value
function topPriorityTask(tasks) {
  return tasks.reduce((top, t) => (t.priority > top.priority ? t : top));
}

// Set a task's due date from client-supplied input.
// BUG: the input is never validated. An unparseable date makes `new Date(...)`
// Invalid, and .toISOString() then throws
//   RangeError: Invalid time value
function scheduleTask(task, dueDateInput) {
  task.dueDate = new Date(dueDateInput).toISOString();
  return task;
}

// Assign a task to a user.
// BUG: no check that the user exists. An unknown userId makes `user`
// undefined, so `.assignedTaskIds.push(...)` throws
//   TypeError: Cannot read properties of undefined (reading 'assignedTaskIds')
function assignTask(users, userId, taskId) {
  const user = users.find((u) => u.id === userId);
  if (!user) {
    console.error(`User with ID ${userId} not found.`);
    return null; // or handle this more gracefully
  }
  user.assignedTaskIds.push(taskId);
  return user;
}

module.exports = { renameTask, nextDueTask, topPriorityTask, scheduleTask, assignTask };
