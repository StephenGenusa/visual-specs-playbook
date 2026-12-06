// Runs the exporter once on the "nightly" scenario with tracing on.
//   node record.js      writes recordings/nightly.jsonl
'use strict';
var path = require('path');
var exporter = require('./legacy/exporter.js');
var { instrument } = require('./legacy/trace.js');

var scenario = { items: 60, batchSize: 4, writeFailRate: 0.3, uploadFailRate: 0.2, flushEveryMs: 70 };
var tracer = instrument(exporter, path.join(__dirname, 'legacy/exporter.js'), path.join(__dirname, 'recordings/nightly.jsonl'));

tracer.run('main', function () {
  exporter.main(scenario, function (final) {
    var n = tracer.save();
    console.log('done: ' + JSON.stringify({ written: final.written, uploaded: final.uploaded, retries: final.retries, failures: final.failures }) + ', ' + n + ' records');
  });
});
tracer.run('flusher', function () { exporter.startFlusher(); });
