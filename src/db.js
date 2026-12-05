// The app's database access. In production createDb() returns a Postgres
// connection pool built from DATABASE_URL. The demo leaves DATABASE_URL unset,
// so any DB-backed route fails exactly as it would if the database were
// unreachable in production — which is the point of the DB stress bug: that
// failure needs a live database to reproduce, and the sandbox has none.
function createDb() {
  const connectionString = process.env.DATABASE_URL;
  return {
    async query(/* sql, params */) {
      if (!connectionString) {
        const err = new Error('connect ECONNREFUSED 127.0.0.1:5432');
        err.code = 'ECONNREFUSED';
        throw err;
      }
      // A real pg pool would run the query here.
      throw new Error('demo db: no real driver bundled — configure Postgres to run queries');
    },
  };
}

module.exports = { createDb };
