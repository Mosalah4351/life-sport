/**
 * Run the CS442 LifeSport Postman collection with Newman and write a compact
 * evidence JSON. The built-in Newman JSON reporter serialises full response
 * bodies and crashes with RangeError on this data set, so only per-item
 * assertions/status are exported here.
 */
const fs = require('fs');
const path = require('path');
const newman = require('newman');

const OUT = path.join(__dirname, '..', 'evidence', 'postman', 'newman.json');

newman.run(
  {
    collection: require('./LifeSport_CS442.postman_collection.json'),
    reporters: ['cli'],
  },
  (err, summary) => {
    if (err) {
      console.error(err);
      process.exit(1);
    }
    const run = summary.run;
    const executions = (run.executions || []).map((ex) => ({
      item: { name: ex.item && ex.item.name },
      response: ex.response ? { code: ex.response.code, status: ex.response.status } : null,
      assertions: (ex.assertions || []).map((a) => ({
        assertion: a.assertion,
        error: a.error ? { message: a.error.message } : null,
      })),
    }));
    const failures = (run.failures || []).map((f) => ({
      source: f.source ? f.source.name : '',
      error: f.error ? f.error.message : String(f),
    }));
    const payload = {
      run: {
        stats: run.stats,
        executions,
        failures,
      },
    };
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(payload, null, 1));
    const a = (run.stats && run.stats.assertions) || {};
    console.log(
      `newman: executions=${executions.length} failures=${failures.length} ` +
      `assertions=${a.total || 0} failed=${a.failed || 0} -> ${OUT}`
    );
    process.exit(failures.length ? 1 : 0);
  }
);
