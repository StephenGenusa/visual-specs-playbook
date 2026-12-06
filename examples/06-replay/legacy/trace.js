// Instruments exporter.js without editing it: wraps every function on the
// exporter object and logs each call and each return or throw, with
// arguments, return value, thread, source line, and a snapshot of the
// program's main variables. "Thread" is the loop the call belongs to, carried
// through timers by AsyncLocalStorage.

'use strict';
var fs = require('fs');
var path = require('path');
var { AsyncLocalStorage } = require('async_hooks');

var threads = new AsyncLocalStorage();

function instrument(target, sourceFile, logFile) {
  var src = fs.readFileSync(sourceFile, 'utf8').split('\n');
  var lineOf = {};
  src.forEach(function (text, i) {
    var m = text.match(/^  (\w+): function/);
    if (m) lineOf[m[1]] = i + 1;
  });
  var records = [];
  var depth = {};
  var t0 = process.hrtime.bigint();
  var seq = 0;
  var short = function (v) {
    var s = v === undefined ? 'undefined' : typeof v === 'function' ? 'fn' : JSON.stringify(v);
    return s.length > 48 ? s.slice(0, 45) + '...' : s;
  };
  var vars = function () {
    var s = target.state;
    return { batchNo: s.batchNo, pending: s.pending.length, buffered: s.buffered, written: s.written, uploaded: s.uploaded, retries: s.retries, failures: s.failures, done: s.done };
  };
  var log = function (rec) {
    rec.seq = ++seq;
    rec.t = Number(process.hrtime.bigint() - t0) / 1e6;
    rec.vars = vars();
    records.push(rec);
  };

  Object.keys(target).forEach(function (name) {
    var fn = target[name];
    if (typeof fn !== 'function') return;
    target[name] = function () {
      var thread = (threads.getStore() || { name: 'main' }).name;
      var args = Array.prototype.slice.call(arguments).map(short);
      depth[thread] = (depth[thread] || 0) + 1;
      log({ phase: 'call', thread: thread, fn: name, args: args, line: lineOf[name], depth: depth[thread] });
      try {
        var ret = fn.apply(this, arguments);
        log({ phase: 'return', thread: thread, fn: name, ret: short(ret), line: lineOf[name], depth: depth[thread] });
        return ret;
      } catch (err) {
        log({ phase: 'throw', thread: thread, fn: name, error: err.message, line: lineOf[name], depth: depth[thread] });
        throw err;
      } finally {
        depth[thread]--;
      }
    };
  });

  return {
    run: function (thread, fn) { return threads.run({ name: thread }, fn); },
    save: function () {
      fs.writeFileSync(logFile, records.map(function (r) { return JSON.stringify(r); }).join('\n') + '\n');
      return records.length;
    },
  };
}

module.exports = { instrument: instrument };
