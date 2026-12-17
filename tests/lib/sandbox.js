'use strict';
// Loads Shinka's classic-script AI engine into an isolated VM exactly the way index.html loads it:
// same files, same order, `window` is the global. The clock is frozen so results are reproducible.
// loadEngine()                   -> the engine from the working tree
// loadEngine({ baseline: <sha> }) -> the engine as it was at that commit (read with `git show`)
// loadEngine({ transform })       -> same, but each file's source passes through transform(file, source) (mutation tests)
process.env.TZ = process.env.TZ || 'UTC';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const cp = require('node:child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const ENGINE_DIR = 'assets/js/shinka-ai/';
const PLANNER_FILE = 'assets/js/daily-planner.js';
const FROZEN_ISO = '2026-12-09T12:00:00.000Z';

const git = (...args) => cp.execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

function engineFiles(indexHtml) {
  return [...indexHtml.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]).filter((src) => src.startsWith(ENGINE_DIR));
}

function loadEngine({ baseline, transform } = {}) {
  const raw = baseline ? (p) => git('show', baseline + ':' + p) : (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
  const read = transform ? (p) => transform(p, raw(p)) : raw;   // transform(file, source) lets tests mutate source in memory only
  const files = engineFiles(read('index.html'));
  const frozen = new Date(FROZEN_ISO).getTime();
  class FrozenDate extends Date {
    constructor(...args) { if (args.length === 0) super(frozen); else super(...args); }
    static now() { return frozen; }
  }
  const sandbox = { Date: FrozenDate, console };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const file of files) vm.runInContext(read(file), sandbox, { filename: file });
  vm.runInContext(read(PLANNER_FILE), sandbox, { filename: PLANNER_FILE });   // loaded after the engine in index.html
  return sandbox;
}

module.exports = { loadEngine, engineFiles, ENGINE_DIR, FROZEN_ISO, ROOT };
