// A "legacy" nightly report exporter, written the way old code often is:
// shared mutable state, callbacks, two loops interleaving on one event loop.
// The main loop renders reports into a buffer; the flusher loop compresses
// the buffer and uploads it. This is the program section 6 replays. It is not
// restructured; it is only instrumented from outside (see trace.js).

'use strict';

var exporter = {
  state: { config: null, batchNo: 0, pending: [], buffered: 0, written: 0, uploaded: 0, retries: 0, failures: 0, done: false },

  main: function (scenario, callback) {
    exporter.loadConfig(scenario);
    exporter.openSpool(scenario.items);
    exporter.waitForWork(callback);
  },

  loadConfig: function (scenario) {
    exporter.state.config = { batchSize: scenario.batchSize, writeFailRate: scenario.writeFailRate, uploadFailRate: scenario.uploadFailRate, flushEveryMs: scenario.flushEveryMs };
    return exporter.state.config;
  },

  openSpool: function (items) {
    for (var i = 0; i < items; i++) exporter.state.pending.push('report-' + (i + 1));
    return exporter.state.pending.length;
  },

  waitForWork: function (callback) {
    if (exporter.state.pending.length === 0) return exporter.shutdown(callback);
    setTimeout(function () { exporter.processBatch(callback); }, 15 + Math.random() * 30);
  },

  processBatch: function (callback) {
    var batch = exporter.fetchBatch();
    for (var i = 0; i < batch.length; i++) {
      var text = exporter.renderReport(batch[i]);
      exporter.writeWithRetry(batch[i], text, 0);
    }
    exporter.waitForWork(callback);
  },

  fetchBatch: function () {
    exporter.state.batchNo++;
    return exporter.state.pending.splice(0, exporter.state.config.batchSize);
  },

  renderReport: function (name) {
    var rows = 3 + Math.floor(Math.random() * 6);
    var out = '';
    for (var r = 0; r < rows; r++) out += exporter.formatRow(name, r);
    return out;
  },

  formatRow: function (name, r) {
    return name + ',' + r + ',' + (Math.random() * 1000).toFixed(2) + '\n';
  },

  writeWithRetry: function (name, text, attempt) {
    try {
      return exporter.writeOutput(name, text);
    } catch (err) {
      exporter.state.retries++;
      if (attempt >= 2) return exporter.handleError(name, err);
      exporter.retryWait(attempt);
      return exporter.writeWithRetry(name, text, attempt + 1);
    }
  },

  writeOutput: function (name, text) {
    if (Math.random() < exporter.state.config.writeFailRate) throw new Error('EAGAIN writing ' + name);
    exporter.state.buffered += text.length;
    exporter.state.written++;
    return text.length;
  },

  // Busy-waits, as the original did; this blocks the flusher too.
  retryWait: function (attempt) {
    var until = Date.now() + 2 * (attempt + 1);
    while (Date.now() < until) { /* spin */ }
    return attempt + 1;
  },

  handleError: function (name, err) {
    exporter.state.failures++;
    return 'skipped ' + name + ': ' + err.message;
  },

  // Second loop: runs on its own timer until the main loop is done.
  startFlusher: function () {
    setTimeout(function tick() {
      exporter.flush();
      if (!exporter.state.done || exporter.state.buffered > 0) setTimeout(tick, exporter.state.config.flushEveryMs);
    }, exporter.state.config.flushEveryMs);
  },

  flush: function () {
    if (exporter.state.buffered === 0) return 0;
    var size = exporter.compress(exporter.state.buffered);
    if (!exporter.upload(size)) return -1;
    exporter.state.uploaded += exporter.state.buffered;
    exporter.state.buffered = 0;
    return size;
  },

  compress: function (bytes) {
    return Math.ceil(bytes * 0.37);
  },

  upload: function (size) {
    return Math.random() >= exporter.state.config.uploadFailRate;
  },

  shutdown: function (callback) {
    exporter.state.done = true;
    var wait = setInterval(function () {
      if (exporter.state.buffered === 0) { clearInterval(wait); callback(exporter.state); }
    }, 20);
    return exporter.state.batchNo;
  },
};

module.exports = exporter;
