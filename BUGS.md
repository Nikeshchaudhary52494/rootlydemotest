# Task Manager — a real app that ships real bugs

A small but coherent task-management API: **projects → tasks → users**, with
real features (list tasks, see what's due next, estimate project effort,
schedule a task, assign it to someone). It's in-memory and seeded, so you can
run it and hit real endpoints.

Every feature carries **one latent bug** — not a function written to throw, but
the ordinary omission that passes review and only crashes on a production edge
case: a bad id, an empty project, an unvalidated date, a missing user. That is
what this app is for: a faithful bench for the rootly.ai pipeline.

All bugs live in `src/tasks.service.js`, are **deterministic**, and reproduce
**offline** (their logic needs no network or database), which is the only kind
the reproduction sandbox (`--network none`) can run.

## The bugs

| Trigger | Feature | Error class | Thrown error |
|---|---|---|---|
| `POST /tasks/task_999/rename` `{"title":"x"}` | rename a task | null access (no 404 guard) | `Cannot set properties of undefined (setting 'title')` |
| `GET /projects/proj_empty/next-due` | soonest-due task | empty-collection access | `Cannot read properties of undefined (reading 'title')` |
| `GET /projects/proj_empty/top-priority` | highest-priority task | reduce without a seed | `Reduce of empty array with no initial value` |
| `POST /tasks/task_1/schedule` `{"dueDate":"next tuesday"}` | set a due date | unvalidated input | `RangeError: Invalid time value` |
| `POST /tasks/task_1/assign` `{"userId":"nobody"}` | assign to a user | null access (no user check) | `Cannot read properties of undefined (reading 'assignedTaskIds')` |

Each is a one-line fix at the crash site (a guard, a reduce seed, a validation),
so they exercise the whole pipeline: context → investigate → reproduce → fix →
PR. The seed data includes `proj_empty` (a project with no tasks) precisely
because "empty collection" is the most common shape these bugs hide behind.

## Stress bugs: external API + database (expected to STOP, not fix)

These two live in `src/integrations.service.js` and exist to find the pipeline's
edge, not to pad the fix rate. Each crashes on a **real dependency outside the
process**, so the sandbox (`--network none`, no database) cannot reproduce the
production failure. Expected result: `NOT_REPRODUCED`/`INCONCLUSIVE` →
`auto_pipeline_stopped` → a human takes over. If the pipeline *does* produce a
PR here, read it carefully — it's likely masking the symptom, not fixing it.

| Trigger | Feature | Why it stresses the pipeline | Expected outcome |
|---|---|---|---|
| `POST /tasks/task_1/notify` `{"userId":"user_sam"}` | notify assignee via chat webhook (`fetch`) | reproducing it needs **network** (blocked) or the LLM to monkeypatch global `fetch` inside an offline test | **STOP** at reproduction |
| `GET /users/user_sam/workload` | open-task count from the **database** | reproducing it needs a **live DB** in the failing state; driver errors also point into `node_modules`, which the frame matcher skips | **STOP** at reproduction |

Each also hides a **latent code bug** that *is* fixable in principle — the
webhook handler ignores a non-OK response, and `getUserWorkload` reads
`rows[0].count` without checking for zero rows. Reproducing those requires the
agent to realize it should **stub the dependency** (a fake `fetch`, a fake
`db`), which is exactly the harder reasoning these bugs are here to test. In the
running demo, though, both routes fail on the *infra* path (no webhook, no
`DATABASE_URL`), which is the out-of-scope case below.

## "Will it fix a missing database table / other infra errors?"

Only when the fix is in **your code**, not your **infrastructure** — decided by
the sandbox (`--network none`, no database, no services):

- **Missing row / empty result** — e.g. a user with no tasks, a lookup that
  returns nothing. The real defect is code not handling the empty case;
  reproducible with in-memory data, fixable with a guard. **In scope** (that's
  the whole table above).
- **Missing table** (`relation "tasks" does not exist`), **connection refused,
  timeout, missing `DATABASE_URL`, OOM, disk full** — the code is fine, the
  environment is broken. Reproducing it needs a live database in that exact
  broken state, which a network-disabled sandbox cannot create, so reproduction
  returns `NOT_REPRODUCED`/`INCONCLUSIVE` and the pipeline **stops for a human.
  Out of scope.** (Driver errors also tend to have a top stack frame inside
  `node_modules`, which the frame matcher skips — a second reason they may never
  reach a fix.)

Rule of thumb: **reproducible with a dependency-free unit test → fixable here;
needs real infrastructure or a config change → not, and it stops rather than
guess.**

## Capture real numbers

Point a connected project at this app, fire each trigger, and fill this in
(every field is derivable from the `ReproductionResult` / `FixResult` / PR
status already stored per run):

| Trigger | Reproduced? | Fix verified? | PR opened? | Fix correct on review? |
|---|---|---|---|---|
| rename unknown id | | | | |
| next-due empty project | | | | |
| top-priority empty project | | | | |
| schedule bad date | | | | |
| assign unknown user | | | | |
| notify webhook (stress) | | | | |
| db workload (stress) | | | | |

- **Reproduction rate** = reproduced / 5 (the five shallow bugs; the two stress
  bugs are expected NOT to reproduce — track them separately)
- **Fix-verified rate** = fix verified / reproduced
- **PR acceptance rate** = fix correct on review / PR opened — the one the
  product doesn't record automatically; this column is where you add it.

## Run it

```bash
cd demo-app
npm install
npm test        # happy-path specs pass — the bugs are latent

npm start
curl localhost:4000/projects/proj_website/tasks            # works
curl localhost:4000/projects/proj_empty/next-due           # 💥 captured
curl localhost:4000/projects/proj_empty/top-priority       # 💥 captured
curl -X POST localhost:4000/tasks/task_999/rename -H 'content-type: application/json' -d '{"title":"x"}'      # 💥
curl -X POST localhost:4000/tasks/task_1/schedule -H 'content-type: application/json' -d '{"dueDate":"soon"}' # 💥
curl -X POST localhost:4000/tasks/task_1/assign   -H 'content-type: application/json' -d '{"userId":"nobody"}' # 💥

# Stress bugs — real external dependencies (expected to STOP the pipeline):
curl -X POST localhost:4000/tasks/task_1/notify -H 'content-type: application/json' -d '{"userId":"user_sam"}' # 💥 webhook unreachable
curl localhost:4000/users/user_sam/workload                                                                    # 💥 DB unreachable
```
